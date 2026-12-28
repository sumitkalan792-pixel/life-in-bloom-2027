package app.lifeinbloom.wallpaper

import android.content.Context

/** The few settings and status values the app remembers (stored privately on the phone only). */
class Prefs(context: Context) {
    private val sp = context.applicationContext.getSharedPreferences("life_in_bloom", Context.MODE_PRIVATE)

    var baseUrl: String
        get() = sp.getString("baseUrl", DEFAULT_URL) ?: DEFAULT_URL
        set(value) { sp.edit().putString("baseUrl", value.trim().trimEnd('/')).apply() }

    /** "system", "light" or "dark" */
    var theme: String
        get() = sp.getString("theme", "system") ?: "system"
        set(value) { sp.edit().putString("theme", value).apply() }

    /** "both", "home" or "lock" */
    var target: String
        get() = sp.getString("target", "both") ?: "both"
        set(value) { sp.edit().putString("target", value).apply() }

    var lastKey: String
        get() = sp.getString("lastKey", "") ?: ""
        set(value) { sp.edit().putString("lastKey", value).apply() }

    var lastDate: String
        get() = sp.getString("lastDate", "") ?: ""
        set(value) { sp.edit().putString("lastDate", value).apply() }

    var lastSuccessMs: Long
        get() = sp.getLong("lastSuccessMs", 0L)
        set(value) { sp.edit().putLong("lastSuccessMs", value).apply() }

    var lastMessage: String
        get() = sp.getString("lastMessage", "") ?: ""
        set(value) { sp.edit().putString("lastMessage", value).apply() }

    companion object {
        const val DEFAULT_URL = "https://life-in-bloom-2027.vercel.app"
    }
}
