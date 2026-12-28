package app.lifeinbloom.wallpaper

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.time.Duration
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.concurrent.TimeUnit

/**
 * Two background jobs, both handled by Android's WorkManager (survives restarts, respects battery saving):
 *  - a "safety net" every 6 hours that catches up whenever the phone was asleep or offline, and
 *  - a one-time job aimed at just after midnight India time, re-armed after every run.
 * Each run first asks the website which day it is and does nothing if the wallpaper is already current.
 */
object Scheduler {
    private const val PERIODIC = "life_in_bloom_periodic"
    private const val MIDNIGHT = "life_in_bloom_midnight"

    private fun needsNetwork() = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    fun schedule(context: Context) {
        val app = context.applicationContext
        val periodic = PeriodicWorkRequestBuilder<UpdateWorker>(6, TimeUnit.HOURS, 1, TimeUnit.HOURS)
            .setConstraints(needsNetwork())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 15, TimeUnit.MINUTES)
            .build()
        WorkManager.getInstance(app).enqueueUniquePeriodicWork(PERIODIC, ExistingPeriodicWorkPolicy.UPDATE, periodic)
        scheduleMidnight(app)
    }

    fun scheduleMidnight(context: Context) {
        val app = context.applicationContext
        val zone = ZoneId.of("Asia/Kolkata")
        val now = ZonedDateTime.now(zone)
        val next = now.toLocalDate().plusDays(1).atTime(0, 5).atZone(zone)
        val delay = Duration.between(now, next).toMillis().coerceAtLeast(60_000L)
        val request = OneTimeWorkRequestBuilder<UpdateWorker>()
            .setInitialDelay(delay, TimeUnit.MILLISECONDS)
            .setConstraints(needsNetwork())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 15, TimeUnit.MINUTES)
            .build()
        WorkManager.getInstance(app).enqueueUniqueWork(MIDNIGHT, ExistingWorkPolicy.REPLACE, request)
    }

    fun cancel(context: Context) {
        val wm = WorkManager.getInstance(context.applicationContext)
        wm.cancelUniqueWork(PERIODIC)
        wm.cancelUniqueWork(MIDNIGHT)
    }
}
