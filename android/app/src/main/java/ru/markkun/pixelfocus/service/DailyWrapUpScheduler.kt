package ru.markkun.pixelfocus.service

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import java.io.File
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import ru.markkun.pixelfocus.MainActivity
import ru.markkun.pixelfocus.data.DailyWrapUpHelpers
import ru.markkun.pixelfocus.data.LocalJsonStore
import ru.markkun.pixelfocus.data.SyncedSettings

object DailyWrapUpScheduler {
    const val CHANNEL_ID = "pixel_focus_daily_wrapup"
    const val NOTIFICATION_ID = 4203
    const val ACTION_REMINDER = "ru.markkun.pixelfocus.ACTION_DAILY_WRAPUP_REMINDER"
    const val EXTRA_OPEN_WRAPUP = "open_daily_wrapup"
    const val EXTRA_DATE_KEY = "daily_wrapup_date"

    private const val PREFS_NAME = "pixel_focus_wrapup_prefs"
    private const val KEY_LAST_NOTIFIED_DATE = "last_notified_date"
    private const val REQUEST_CODE_ALARM = 42031
    private const val REQUEST_CODE_DEFER = 42032
    private const val REQUEST_CODE_OPEN = 42033

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Итоги дня",
                NotificationManager.IMPORTANCE_DEFAULT,
            ).apply {
                description = "Спокойное вечернее напоминание подвести итоги дня в PixelFocus"
            }
            nm.createNotificationChannel(channel)
        }
    }

    fun getLastNotifiedDateKey(context: Context): String? =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_LAST_NOTIFIED_DATE, null)

    fun setLastNotifiedDateKey(context: Context, dateKey: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_LAST_NOTIFIED_DATE, dateKey)
            .apply()
    }

    fun computeNextTriggerMillis(
        timeHHmm: String?,
        now: LocalDateTime = LocalDateTime.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): Long {
        val (h, m) = DailyWrapUpHelpers.parseTimeHourMinute(timeHHmm)
        var target = now.toLocalDate().atTime(h, m)
        if (!target.isAfter(now)) {
            target = target.plusDays(1)
        }
        return target.atZone(zoneId).toInstant().toEpochMilli()
    }

    fun scheduleNext(context: Context, settings: SyncedSettings) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val pi = buildAlarmPendingIntent(context, REQUEST_CODE_ALARM)
        cancelPendingIntent(am, pi)
        if (!settings.dailyWrapUpEnabled) return

        val triggerAtMillis = computeNextTriggerMillis(settings.dailyWrapUpTime)
        scheduleSafe(am, triggerAtMillis, pi)
    }

    fun scheduleDeferredCheck(context: Context, delayMinutes: Long = 15L) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val pi = buildAlarmPendingIntent(context, REQUEST_CODE_DEFER)
        val triggerAtMillis = System.currentTimeMillis() + maxOf(1L, delayMinutes) * 60_000L
        scheduleSafe(am, triggerAtMillis, pi)
    }

    private fun scheduleSafe(am: AlarmManager, triggerAtMillis: Long, pi: PendingIntent) {
        runCatching {
            val canExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                am.canScheduleExactAlarms()
            } else {
                true
            }
            if (canExact) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            }
        }.onFailure {
            runCatching {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
            }
        }
    }

    private fun cancelPendingIntent(am: AlarmManager, pi: PendingIntent) {
        runCatching { am.cancel(pi) }
    }

    private fun buildAlarmPendingIntent(context: Context, requestCode: Int): PendingIntent {
        val intent = Intent(context, DailyWrapUpReminderReceiver::class.java).apply {
            action = ACTION_REMINDER
        }
        return PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }

    fun postReminderNotification(context: Context, dateKey: String) {
        ensureChannel(context)
        if (!PermissionHelper.hasNotificationPermission(context)) return

        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_OPEN_WRAPUP, true)
            putExtra(EXTRA_DATE_KEY, dateKey)
        }
        val contentPi = PendingIntent.getActivity(
            context,
            REQUEST_CODE_OPEN,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_recent_history)
            .setContentTitle("PixelFocus — Итоги дня")
            .setContentText("Подведи итоги дня за 30 секунд (и зафиксируй подходы вне таймера, если были).")
            .setStyle(
                NotificationCompat.BigTextStyle().bigText(
                    "Подведи итоги дня за 30 секунд (и зафиксируй подходы вне таймера, если были).",
                ),
            )
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setContentIntent(contentPi)
            .build()

        runCatching {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.notify(NOTIFICATION_ID, notification)
        }
    }
}

class DailyWrapUpReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        val store = LocalJsonStore(File(context.filesDir, "pixelfocus"))
        val state = store.getState()

        if (action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED ||
            action == Intent.ACTION_TIME_CHANGED ||
            action == Intent.ACTION_TIMEZONE_CHANGED
        ) {
            DailyWrapUpScheduler.scheduleNext(context, state.settings)
            return
        }

        if (action == DailyWrapUpScheduler.ACTION_REMINDER) {
            DailyWrapUpScheduler.scheduleNext(context, state.settings)

            val now = LocalDateTime.now()
            val todayKey = LocalDate.now().toString()
            val lastNotified = DailyWrapUpScheduler.getLastNotifiedDateKey(context)

            val shouldFire = DailyWrapUpHelpers.shouldFireDailyWrapUpReminder(
                settings = state.settings,
                dailyWrapUps = state.dailyWrapUps,
                activeSession = state.activeSession,
                now = now,
                lastNotifiedDateKey = lastNotified,
            )

            if (shouldFire) {
                DailyWrapUpScheduler.setLastNotifiedDateKey(context, todayKey)
                DailyWrapUpScheduler.postReminderNotification(context, todayKey)
            } else if (
                state.settings.dailyWrapUpEnabled &&
                !state.dailyWrapUps.containsKey(todayKey) &&
                lastNotified != todayKey &&
                state.activeSession?.status == "running"
            ) {
                // Active focus session running at reminder time -> defer quietly
                DailyWrapUpScheduler.scheduleDeferredCheck(context, 15L)
            }
        }
    }
}
