package app.lifeinbloom.wallpaper

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

/** Runs in the background (started by Android's WorkManager). It is quick: usually one tiny request. */
class UpdateWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        val outcome = WallpaperUpdater.update(applicationContext, force = false)
        Scheduler.scheduleMidnight(applicationContext) // always arm the next after-midnight run
        return if (outcome.ok || runAttemptCount >= 3) Result.success() else Result.retry()
    }
}
