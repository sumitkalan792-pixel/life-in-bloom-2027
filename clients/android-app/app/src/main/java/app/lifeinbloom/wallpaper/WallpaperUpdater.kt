package app.lifeinbloom.wallpaper

import android.app.WallpaperManager
import android.content.Context
import android.content.res.Configuration
import android.graphics.BitmapFactory
import android.os.Build
import android.util.DisplayMetrics
import android.view.WindowManager
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/** Downloads today's wallpaper for this phone's screen and applies it. Call from a background thread. */
object WallpaperUpdater {

    data class Outcome(val ok: Boolean, val updated: Boolean, val message: String)

    /** Real screen size in pixels, always as portrait (width < height). */
    fun screenSize(context: Context): Pair<Int, Int> {
        val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val w: Int
        val h: Int
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val b = wm.maximumWindowMetrics.bounds
            w = b.width()
            h = b.height()
        } else {
            val m = DisplayMetrics()
            @Suppress("DEPRECATION")
            wm.defaultDisplay.getRealMetrics(m)
            w = m.widthPixels
            h = m.heightPixels
        }
        return Pair(minOf(w, h), maxOf(w, h))
    }

    fun resolveTheme(context: Context, prefs: Prefs): String {
        return when (prefs.theme) {
            "light" -> "light"
            "dark" -> "dark"
            else -> {
                val night = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
                if (night == Configuration.UI_MODE_NIGHT_YES) "dark" else "light"
            }
        }
    }

    private fun httpGet(address: String, timeoutMs: Int): ByteArray {
        val connection = URL(address).openConnection() as HttpURLConnection
        connection.connectTimeout = timeoutMs
        connection.readTimeout = timeoutMs
        connection.setRequestProperty("User-Agent", "LifeInBloomAndroid/1.0")
        try {
            val code = connection.responseCode
            if (code != 200) throw IOException("The website answered with error $code")
            return connection.inputStream.use { it.readBytes() }
        } finally {
            connection.disconnect()
        }
    }

    fun update(context: Context, force: Boolean): Outcome {
        val app = context.applicationContext
        val prefs = Prefs(app)
        try {
            val (width, height) = screenSize(app)
            val theme = resolveTheme(app, prefs)
            val base = prefs.baseUrl.trimEnd('/')

            // 1. tiny request: which calendar day is it (India time)?
            val status = JSONObject(String(httpGet("$base/api/status", 30_000), Charsets.UTF_8))
            val date = status.getString("date")
            val key = "$date|$width|$height|$theme|${prefs.target}"
            if (!force && key == prefs.lastKey) {
                return Outcome(true, false, "Already up to date for $date.")
            }

            // 2. download the picture made for exactly this screen
            val address = "$base/api/wallpaper?platform=android&width=$width&height=$height&theme=$theme&format=jpg"
            val bytes = httpGet(address, 90_000)
            val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                ?: throw IOException("The downloaded file was not a valid picture.")

            // 3. apply it
            val manager = WallpaperManager.getInstance(app)
            if (!manager.isWallpaperSupported) throw IOException("This phone does not allow wallpaper changes.")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && !manager.isSetWallpaperAllowed) {
                throw IOException("Wallpaper changes are blocked on this phone (work profile or parental control?).")
            }
            val flags = when (prefs.target) {
                "home" -> WallpaperManager.FLAG_SYSTEM
                "lock" -> WallpaperManager.FLAG_LOCK
                else -> WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK
            }
            manager.setBitmap(bitmap, null, true, flags)
            bitmap.recycle()

            // keep a copy for the preview inside the app
            File(app.filesDir, "last.jpg").writeBytes(bytes)

            prefs.lastKey = key
            prefs.lastDate = date
            prefs.lastSuccessMs = System.currentTimeMillis()
            prefs.lastMessage = "Wallpaper updated for $date."
            return Outcome(true, true, prefs.lastMessage)
        } catch (e: Exception) {
            val text = "Update failed: ${e.message ?: e.javaClass.simpleName}"
            prefs.lastMessage = text
            return Outcome(false, false, text)
        }
    }
}
