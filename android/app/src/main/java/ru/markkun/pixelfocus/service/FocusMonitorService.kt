package ru.markkun.pixelfocus.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import ru.markkun.pixelfocus.MainActivity
import ru.markkun.pixelfocus.PixelFocusApplication
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.MascotProgression
import ru.markkun.pixelfocus.data.StateReducer

class FocusMonitorService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var overlayController: DistractionOverlayController
    private val ambientPlayer = AmbientAudioPlayer()
    private val snoozedUntilByPackage = mutableMapOf<String, Long>()
    private var lastDetectedPackage: String? = null
    private var lastNotificationTickMs: Long = 0L

    private val pollRunnable = object : Runnable {
        override fun run() {
            tick()
            handler.postDelayed(this, POLL_INTERVAL_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        overlayController = DistractionOverlayController(this)
        ensureChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val repo = (application as PixelFocusApplication).repository
        val active = repo.state.value.activeSession
        if (active == null) {
            stopSelf()
            return START_NOT_STICKY
        }

        val notification = buildNotification(active)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        handler.removeCallbacks(pollRunnable)
        handler.post(pollRunnable)
        return START_STICKY
    }

    override fun onDestroy() {
        handler.removeCallbacks(pollRunnable)
        ambientPlayer.stop()
        overlayController.dismiss()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun tick() {
        val repo = (application as PixelFocusApplication).repository
        val state = repo.state.value
        val active = state.activeSession
        if (active == null) {
            ambientPlayer.stop()
            overlayController.dismiss()
            stopSelf()
            return
        }

        ambientPlayer.syncState(
            sound = state.settings.ambientSound,
            volume = state.settings.ambientVolume,
            shouldPlay = active.status == "running",
        )

        val nowMs = System.currentTimeMillis()
        if (active.status == "running" && active.timerKind == "timer") {
            val remaining = StateReducer.computeRemainingSec(active, nowMs)
            if (remaining != null && remaining <= 0) {
                repo.finishActiveSession("completed", nowMs)
                overlayController.dismiss()
                stopSelf()
                return
            }
        }

        if (nowMs - lastNotificationTickMs >= 1000L) {
            lastNotificationTickMs = nowMs
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.notify(NOTIFICATION_ID, buildNotification(active, nowMs))
            if (overlayController.isShowing()) {
                overlayController.updateTimer(active)
            }
        }

        if (active.status != "running" || !state.settings.antiDistractionEnabled) {
            overlayController.dismiss()
            return
        }

        val blocked = repo.localConfig.value.blockedPackages.toSet()
        if (blocked.isEmpty()) {
            overlayController.dismiss()
            return
        }

        if (!PermissionHelper.hasUsageStatsPermission(this) || !PermissionHelper.hasOverlayPermission(this)) {
            return
        }

        val foregroundPkg = queryForegroundPackage(nowMs) ?: lastDetectedPackage
        if (foregroundPkg != null) {
            lastDetectedPackage = foregroundPkg
        }

        if (foregroundPkg == null) return

        val launchers = PermissionHelper.getDefaultLauncherPackages(this)
        if (foregroundPkg == packageName || foregroundPkg == "com.android.systemui" || launchers.contains(foregroundPkg)) {
            overlayController.dismiss()
            return
        }

        if (!blocked.contains(foregroundPkg)) {
            overlayController.dismiss()
            return
        }

        val snoozedUntil = snoozedUntilByPackage[foregroundPkg] ?: 0L
        if (snoozedUntil > nowMs) {
            overlayController.dismiss()
            return
        }

        val appLabel = PermissionHelper.resolveAppLabel(this, foregroundPkg)
        val mascotProgress = MascotProgression.computeMascotProgress(state, nowMs)
        overlayController.show(
            packageName = foregroundPkg,
            appLabel = appLabel,
            session = active,
            settings = state.settings,
            mascot = state.mascot,
            stageId = mascotProgress.stage.id,
            heatTier = mascotProgress.heatTier.id,
        ) { action ->
            handleOverlayAction(foregroundPkg, appLabel, action, state.settings.snoozeMinutes)
        }
    }

    private fun handleOverlayAction(
        pkg: String,
        appLabel: String,
        action: String,
        snoozeMinutes: Int,
    ) {
        val repo = (application as PixelFocusApplication).repository
        val nowMs = System.currentTimeMillis()
        when (action) {
            "resisted" -> {
                snoozedUntilByPackage[pkg] = nowMs + 4000L
                overlayController.dismiss()
                repo.logDistractionResolution(pkg, appLabel, "resisted", nowMs)
                val homeIntent = Intent(Intent.ACTION_MAIN).apply {
                    addCategory(Intent.CATEGORY_HOME)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                runCatching { startActivity(homeIntent) }
            }

            "snoozed" -> {
                snoozedUntilByPackage[pkg] = nowMs + maxOf(1, snoozeMinutes) * 60_000L
                overlayController.dismiss()
                repo.logDistractionResolution(pkg, appLabel, "snoozed", nowMs)
            }

            "broken" -> {
                overlayController.dismiss()
                repo.logDistractionResolution(pkg, appLabel, "broken", nowMs)
                stopSelf()
            }
        }
    }

    private fun queryForegroundPackage(nowMs: Long): String? {
        val usm = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return null
        val events = usm.queryEvents(nowMs - 8000L, nowMs)
        val event = UsageEvents.Event()
        var latestPkg: String? = null
        var latestTs = 0L
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val isResumed = event.eventType == UsageEvents.Event.ACTIVITY_RESUMED ||
                (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && event.eventType == 1)
            if (isResumed && event.timeStamp >= latestTs) {
                latestTs = event.timeStamp
                latestPkg = event.packageName
            }
        }
        return latestPkg
    }

    private fun ensureChannel() {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Активный фокус PixelFocus",
            NotificationManager.IMPORTANCE_LOW,
        ).apply {
            description = "Показывает активную фокус-сессию и защищает от отвлечений."
            setShowBadge(false)
        }
        nm.createNotificationChannel(channel)
    }

    private fun buildNotification(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Notification {
        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val sec = if (session.timerKind == "timer") {
            StateReducer.computeRemainingSec(session, nowMs) ?: 0
        } else {
            StateReducer.computeActiveElapsedSec(session, nowMs)
        }
        val statusLabel = if (session.status == "running") "Идёт фокус" else "На паузе"
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("${session.modeName} · ${Formatters.formatClock(sec)}")
            .setContentText("$statusLabel — PixelFocus защищает ваше внимание")
            .setContentIntent(openIntent)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "pixelfocus_active_session"
        private const val NOTIFICATION_ID = 1002
        private const val POLL_INTERVAL_MS = 500L
    }
}
