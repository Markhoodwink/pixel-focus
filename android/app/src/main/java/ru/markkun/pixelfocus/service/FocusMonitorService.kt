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
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.StudyCycles

class FocusMonitorService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var overlayController: DistractionOverlayController
    private lateinit var ambientPlayer: AmbientAudioPlayer
    private lateinit var shieldTracker: DistractionShieldTracker
    private var lastNotificationTickMs: Long = 0L

    private val pollRunnable = object : Runnable {
        override fun run() {
            tick()
            handler.postDelayed(this, POLL_INTERVAL_MS)
        }
    }

    override fun onCreate() {
        super.onCreate()
        val repo = (application as PixelFocusApplication).repository
        ambientPlayer = AmbientAudioPlayer { soundId -> repo.resolveCustomSoundFile(soundId) }
        overlayController = DistractionOverlayController(this)
        shieldTracker = DistractionShieldTracker(packageName)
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
        shieldTracker.onForceDismiss()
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
            shieldTracker.onForceDismiss()
            overlayController.dismiss()
            stopSelf()
            return
        }

        val shieldActive = StudyCycles.isFocusShieldActive(active)
        ambientPlayer.syncState(
            sound = state.settings.ambientSound,
            volume = state.settings.ambientVolume,
            shouldPlay = shieldActive,
        )

        val nowMs = System.currentTimeMillis()
        val phase = StudyCycles.resolveSessionPhase(active)
        if (active.status == "running") {
            if (phase == "focus") {
                val remaining = StateReducer.computePhaseRemainingSec(active, nowMs)
                if (remaining != null && remaining <= 0) {
                    repo.completeFocusPhase(nowMs = nowMs, startBreakImmediately = false)
                    shieldTracker.onForceDismiss()
                    overlayController.dismiss()
                    ambientPlayer.playPhaseCompleteChime(isBreakEnd = false)
                    postPhaseNotification(
                        title = "${active.modeName} · Раунд фокуса завершён",
                        text = "Раунд фокуса завершён — время на перерыв",
                    )
                    val updated = repo.state.value.activeSession ?: active
                    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                    nm.notify(NOTIFICATION_ID, buildNotification(updated, nowMs))
                    lastNotificationTickMs = nowMs
                    return
                }
            } else if (phase == "break") {
                val remaining = StateReducer.computePhaseRemainingSec(active, nowMs)
                if (remaining != null && remaining <= 0) {
                    val wasStandalone = active.isStandaloneBreak == true
                    repo.completeBreakPhase(nowMs = nowMs)
                    shieldTracker.onForceDismiss()
                    overlayController.dismiss()
                    ambientPlayer.playPhaseCompleteChime(isBreakEnd = true)
                    if (wasStandalone) {
                        postPhaseNotification(
                            title = "Отдых завершён",
                            text = "Отдых завершён. Можно возвращаться к фокусу.",
                        )
                        stopSelf()
                        return
                    }
                    postPhaseNotification(
                        title = "${active.modeName} · Перерыв окончен",
                        text = "Перерыв окончен — можно начинать следующий раунд",
                    )
                    val updated = repo.state.value.activeSession ?: active
                    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                    nm.notify(NOTIFICATION_ID, buildNotification(updated, nowMs))
                    lastNotificationTickMs = nowMs
                    return
                }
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

        val blocked = repo.localConfig.value.blockedPackages.toSet()
        val shieldEnabled = shieldActive && state.settings.antiDistractionEnabled
        if (!shieldEnabled || blocked.isEmpty()) {
            shieldTracker.onForceDismiss()
            overlayController.dismiss()
            return
        }

        if (!PermissionHelper.hasUsageStatsPermission(this) || !PermissionHelper.hasOverlayPermission(this)) {
            return
        }

        val isSelfActivityResumed = MainActivity.isActivityResumed
        val polledPackage = queryForegroundPackage(nowMs, isSelfActivityResumed)
        val launchers = PermissionHelper.getDefaultLauncherPackages(this)
        val sessionElapsedSec = StateReducer.computeActiveElapsedSec(active, nowMs)
        val blockKey = "${active.id}:r${active.roundIndex ?: 1}"
        shieldTracker.syncBlockKey(blockKey)

        when (
            val decision = shieldTracker.evaluatePoll(
                polledPackage = polledPackage,
                nowMs = nowMs,
                shieldEnabled = true,
                blockedPackages = blocked,
                launcherPackages = launchers,
                isSelfActivityResumed = isSelfActivityResumed,
                sessionElapsedSec = sessionElapsedSec,
                shieldStartGraceSec = state.settings.shieldStartGraceSec,
                musicWhitelistPatterns = state.settings.musicWhitelistPatterns,
                appLabelResolver = { pkg -> PermissionHelper.resolveAppLabel(this, pkg) },
            )
        ) {
            is ShieldDecision.ShowOrUpdate -> {
                val targetPkg = decision.packageName
                val appLabel = PermissionHelper.resolveAppLabel(this, targetPkg)
                val isMessenger = DistractionShieldTracker.isMessengerPackage(targetPkg)
                val canSnooze = shieldTracker.canSnoozePackage(
                    packageName = targetPkg,
                    blockKey = blockKey,
                    messengerSnoozeLimitPerBlock = state.settings.messengerSnoozeLimitPerBlock,
                )
                val canMarkAsMusic = !isMessenger && DistractionShieldTracker.isYouTubeOrBrowserPackage(targetPkg)
                overlayController.show(
                    packageName = targetPkg,
                    appLabel = appLabel,
                    session = active,
                    settings = state.settings,
                    isMessenger = isMessenger,
                    canSnooze = canSnooze,
                    canMarkAsMusic = canMarkAsMusic,
                ) { action ->
                    handleOverlayAction(
                        pkg = targetPkg,
                        appLabel = appLabel,
                        action = action,
                        snoozeMinutes = state.settings.snoozeMinutes,
                        blockKey = blockKey,
                        messengerSnoozeLimitPerBlock = state.settings.messengerSnoozeLimitPerBlock,
                    )
                }
            }

            ShieldDecision.Dismiss -> {
                overlayController.dismiss()
            }

            ShieldDecision.KeepCurrent -> {
                // Keep existing overlay state untouched to avoid flicker.
            }
        }
    }

    private fun handleOverlayAction(
        pkg: String,
        appLabel: String,
        action: String,
        snoozeMinutes: Int,
        blockKey: String,
        messengerSnoozeLimitPerBlock: Int,
    ) {
        val repo = (application as PixelFocusApplication).repository
        val nowMs = System.currentTimeMillis()
        val accepted = shieldTracker.onExplicitAction(
            packageName = pkg,
            action = action,
            nowMs = nowMs,
            snoozeMinutes = snoozeMinutes,
            sessionBlockKey = blockKey,
            messengerSnoozeLimitPerBlock = messengerSnoozeLimitPerBlock,
        )
        overlayController.dismiss()
        if (!accepted) return

        when (action) {
            "resisted" -> {
                repo.logDistractionResolution(pkg, appLabel, "resisted", nowMs, classification = "real")
                val homeIntent = Intent(Intent.ACTION_MAIN).apply {
                    addCategory(Intent.CATEGORY_HOME)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                runCatching { startActivity(homeIntent) }
            }

            "snoozed" -> {
                repo.logDistractionResolution(pkg, appLabel, "snoozed", nowMs, classification = "real")
            }

            "false_positive_music" -> {
                repo.logDistractionResolution(
                    pkg,
                    appLabel,
                    "false_positive_music",
                    nowMs,
                    classification = "false_positive_music",
                )
                val currentList = repo.state.value.settings.musicWhitelistPatterns
                val candidate = appLabel.ifBlank { pkg }
                repo.updateSettings(musicWhitelistPatterns = (currentList + candidate).distinct())
            }

            "pause_session" -> {
                repo.pauseActiveSession(nowMs)
            }

            "broken" -> {
                repo.logDistractionResolution(pkg, appLabel, "broken", nowMs, classification = "real")
                stopSelf()
            }
        }
    }

    private fun queryForegroundPackage(nowMs: Long, isSelfActivityResumed: Boolean): String? {
        val usm = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return null
        val events = usm.queryEvents(nowMs - USAGE_LOOKBACK_MS, nowMs)
        val event = UsageEvents.Event()
        val parsed = mutableListOf<ForegroundUsageEvent>()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val isResumed = event.eventType == UsageEvents.Event.ACTIVITY_RESUMED ||
                (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && event.eventType == 1)
            if (isResumed && !event.packageName.isNullOrBlank()) {
                parsed.add(
                    ForegroundUsageEvent(
                        packageName = event.packageName,
                        timestampMs = event.timeStamp,
                        isResumed = true,
                        className = event.className,
                    ),
                )
            }
        }
        return shieldTracker.selectLatestForegroundPackage(
            events = parsed,
            isSelfActivityResumed = isSelfActivityResumed,
        )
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
        val phaseChannel = NotificationChannel(
            PHASE_CHANNEL_ID,
            "Этапы учебного цикла PixelFocus",
            NotificationManager.IMPORTANCE_DEFAULT,
        ).apply {
            description = "Уведомления о завершении раунда фокуса и перерыва."
        }
        nm.createNotificationChannel(channel)
        nm.createNotificationChannel(phaseChannel)
    }

    private fun postPhaseNotification(title: String, text: String) {
        val openIntent = PendingIntent.getActivity(
            this,
            1,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = NotificationCompat.Builder(this, PHASE_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(openIntent)
            .setAutoCancel(true)
            .build()
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(PHASE_NOTIFICATION_ID, notification)
    }

    private fun buildNotification(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Notification {
        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val phase = StudyCycles.resolveSessionPhase(session)
        val roundIdx = maxOf(1, session.roundIndex ?: 1)
        val roundTag = if (roundIdx > 1 || (session.totalRounds ?: 0) > 1) " · Раунд $roundIdx" else ""

        val (title, text) = when (phase) {
            "awaiting_break" -> {
                val breakMin = maxOf(1, (session.phaseTargetSec ?: 300) / 60)
                "${session.modeName}$roundTag · Раунд завершён" to
                    "Раунд завершён — можно начать перерыв ($breakMin мин)"
            }
            "break" -> {
                val rem = StateReducer.computePhaseRemainingSec(session, nowMs) ?: 0
                val clock = Formatters.formatClock(rem)
                if (session.isStandaloneBreak == true) {
                    "Свободный отдых · $clock" to
                        if (session.status == "running") "Отдых — щит отвлечений выключен" else "Отдых на паузе"
                } else {
                    "${session.modeName}$roundTag · Перерыв · $clock" to
                        if (session.status == "running") "Перерыв · $clock — щит отвлечений выключен" else "Перерыв на паузе"
                }
            }
            "awaiting_next_focus" -> {
                "${session.modeName} · Перерыв завершён" to
                    "Перерыв завершён — можно начинать раунд ${roundIdx + 1}"
            }
            else -> {
                val sec = StateReducer.computePhaseRemainingSec(session, nowMs)
                    ?: StateReducer.computePhaseElapsedSec(session, nowMs)
                val clock = Formatters.formatClock(sec)
                val overtimeTag = if ((session.overtimeAddedSec ?: 0) > 0) " · Доп. время" else ""
                if (session.status == "running") {
                    "${session.modeName}$roundTag$overtimeTag · $clock" to "Фокус — PixelFocus защищает ваше внимание"
                } else {
                    "${session.modeName}$roundTag$overtimeTag · $clock" to "Пауза — таймер приостановлен"
                }
            }
        }

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(openIntent)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "pixelfocus_active_session"
        private const val PHASE_CHANNEL_ID = "pixelfocus_phase_alerts"
        private const val NOTIFICATION_ID = 1002
        private const val PHASE_NOTIFICATION_ID = 1003
        private const val POLL_INTERVAL_MS = 500L
        private const val USAGE_LOOKBACK_MS = 30_000L
    }
}
