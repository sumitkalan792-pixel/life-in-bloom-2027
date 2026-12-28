package app.lifeinbloom.wallpaper

import android.app.Activity
import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.io.File
import java.text.DateFormat
import java.util.Date

/** One simple screen: preview, "Refresh now", theme, where to apply, and battery help. */
class MainActivity : Activity() {

    private lateinit var prefs: Prefs
    private lateinit var preview: ImageView
    private lateinit var statusText: TextView
    private lateinit var warningText: TextView
    private lateinit var refreshButton: Button

    private fun dp(value: Int): Int = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), resources.displayMetrics).toInt()

    private fun label(text: String, sizeSp: Float = 15f, bold: Boolean = false): TextView {
        val t = TextView(this)
        t.text = text
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
        t.setTextColor(0xFF4A4F2E.toInt())
        if (bold) t.setTypeface(t.typeface, android.graphics.Typeface.BOLD)
        t.setPadding(0, dp(6), 0, dp(6))
        return t
    }

    private fun radio(group: RadioGroup, text: String, value: String, selected: Boolean, onPick: (String) -> Unit) {
        val r = RadioButton(this)
        r.text = text
        r.id = View.generateViewId()
        r.isChecked = selected
        r.setOnClickListener { onPick(value) }
        group.addView(r)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)

        val scroll = ScrollView(this)
        scroll.setBackgroundColor(0xFFF6EDDD.toInt())
        val root = LinearLayout(this)
        root.orientation = LinearLayout.VERTICAL
        val pad = dp(20)
        root.setPadding(pad, pad, pad, pad)
        scroll.addView(root)
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }

        val title = label("Life in Bloom 2027", 24f, true)
        title.gravity = Gravity.CENTER_HORIZONTAL
        root.addView(title)

        preview = ImageView(this)
        preview.adjustViewBounds = true
        preview.scaleType = ImageView.ScaleType.FIT_CENTER
        root.addView(preview, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(360)))

        statusText = label("")
        root.addView(statusText)
        warningText = label("")
        warningText.setTextColor(0xFFB3261E.toInt())
        root.addView(warningText)

        refreshButton = Button(this)
        refreshButton.text = "Refresh now"
        refreshButton.setOnClickListener { runUpdate(true) }
        root.addView(refreshButton)

        root.addView(label("Theme", 16f, true))
        val themeGroup = RadioGroup(this)
        radio(themeGroup, "Follow my phone (light / dark)", "system", prefs.theme == "system") { prefs.theme = it; runUpdate(true) }
        radio(themeGroup, "Light (ivory paper)", "light", prefs.theme == "light") { prefs.theme = it; runUpdate(true) }
        radio(themeGroup, "Dark (night garden)", "dark", prefs.theme == "dark") { prefs.theme = it; runUpdate(true) }
        root.addView(themeGroup)

        root.addView(label("Apply to", 16f, true))
        val targetGroup = RadioGroup(this)
        radio(targetGroup, "Home screen and lock screen", "both", prefs.target == "both") { prefs.target = it; runUpdate(true) }
        radio(targetGroup, "Home screen only", "home", prefs.target == "home") { prefs.target = it; runUpdate(true) }
        radio(targetGroup, "Lock screen only", "lock", prefs.target == "lock") { prefs.target = it; runUpdate(true) }
        root.addView(targetGroup)
        root.addView(label("Some phones use one wallpaper for both screens; then the choice above has no visible effect.", 12f))

        root.addView(label("Keep it updating", 16f, true))
        root.addView(label(batteryAdvice(), 14f))
        val batteryButton = Button(this)
        batteryButton.text = "Open battery settings"
        batteryButton.setOnClickListener {
            try { startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)) }
            catch (e: Exception) { startActivity(Intent(Settings.ACTION_SETTINGS)) }
        }
        root.addView(batteryButton)
        val helpButton = Button(this)
        helpButton.text = "Phone-brand instructions (dontkillmyapp.com)"
        helpButton.setOnClickListener {
            val brand = Build.MANUFACTURER.lowercase().replace(" ", "-")
            try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://dontkillmyapp.com/$brand"))) } catch (e: Exception) { }
        }
        root.addView(helpButton)

        root.addView(label("Advanced: website address", 16f, true))
        val urlBox = EditText(this)
        urlBox.setText(prefs.baseUrl)
        urlBox.inputType = InputType.TYPE_TEXT_VARIATION_URI
        urlBox.setSingleLine(true)
        root.addView(urlBox)
        val saveUrl = Button(this)
        saveUrl.text = "Save address and refresh"
        saveUrl.setOnClickListener {
            val v = urlBox.text.toString().trim()
            if (v.startsWith("https://")) { prefs.baseUrl = v; runUpdate(true) } else statusText.text = "The address must start with https://"
        }
        root.addView(saveUrl)

        root.addView(label("This app has no ads and no tracking. It only talks to the website above, to download your wallpaper.", 12f))
        setContentView(scroll)
    }

    override fun onResume() {
        super.onResume()
        Scheduler.schedule(this)         // (re)arm the daily jobs every time the app is opened
        showPreview()
        refreshStatus()
        val stale = System.currentTimeMillis() - prefs.lastSuccessMs > 20L * 3600L * 1000L
        if (stale) runUpdate(false)      // catch up quietly if the phone missed an update
    }

    private fun batteryAdvice(): String {
        val brand = Build.MANUFACTURER.lowercase()
        val tip = when {
            brand.contains("xiaomi") || brand.contains("redmi") || brand.contains("poco") ->
                "Xiaomi / Redmi / POCO: Settings > Apps > Manage apps > Life in Bloom > turn on Autostart, and set Battery saver to No restrictions."
            brand.contains("samsung") ->
                "Samsung: Settings > Apps > Life in Bloom > Battery > Unrestricted. Also remove it from Settings > Battery > Background usage limits > Sleeping apps."
            brand.contains("oneplus") || brand.contains("oppo") || brand.contains("realme") ->
                "OnePlus / OPPO / realme: Settings > Battery > Life in Bloom > Allow background activity, and allow Auto-launch in app info."
            brand.contains("huawei") || brand.contains("honor") ->
                "Huawei / Honor: Settings > Battery > App launch > Life in Bloom > Manage manually, and switch on all three options."
            brand.contains("vivo") || brand.contains("iqoo") ->
                "vivo / iQOO: Settings > Battery > Background power consumption > Life in Bloom > Allow, and allow Autostart."
            else -> "Pixel / other phones: Settings > Apps > Life in Bloom > Battery > Unrestricted."
        }
        return "Your phone may stop background apps to save battery. Please allow Life in Bloom to run in the background.\n\n$tip"
    }

    private fun showPreview() {
        val f = File(filesDir, "last.jpg")
        if (!f.exists()) { preview.setImageDrawable(null); return }
        val opts = BitmapFactory.Options()
        opts.inSampleSize = 3
        preview.setImageBitmap(BitmapFactory.decodeFile(f.absolutePath, opts))
    }

    private fun refreshStatus() {
        val (w, h) = WallpaperUpdater.screenSize(this)
        val last = if (prefs.lastSuccessMs > 0) DateFormat.getDateTimeInstance().format(Date(prefs.lastSuccessMs)) else "never"
        statusText.text = "Screen: $w × $h\nLast successful update: $last\n${prefs.lastMessage}"
        val age = System.currentTimeMillis() - prefs.lastSuccessMs
        warningText.text = if (prefs.lastSuccessMs > 0 && age > 36L * 3600L * 1000L)
            "No update for more than a day. Background updates may be blocked: see \"Keep it updating\" below." else ""
    }

    private fun runUpdate(force: Boolean) {
        refreshButton.isEnabled = false
        statusText.text = "Updating..."
        Thread {
            val outcome = WallpaperUpdater.update(applicationContext, force)
            runOnUiThread {
                refreshButton.isEnabled = true
                showPreview()
                refreshStatus()
                if (!outcome.ok) warningText.text = outcome.message
            }
        }.start()
    }
}
