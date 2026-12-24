package ru.markkun.pixelfocus.ui

import android.app.Application
import android.net.Uri
import androidx.compose.runtime.Immutable
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import ru.markkun.pixelfocus.BuildConfig
import ru.markkun.pixelfocus.PixelFocusApplication
import java.time.LocalDate
import ru.markkun.pixelfocus.data.AchievementBadge
import ru.markkun.pixelfocus.data.Achievements
import ru.markkun.pixelfocus.data.AndroidUpdateStatus
import ru.markkun.pixelfocus.data.AppUpdateChecker
import ru.markkun.pixelfocus.data.CustomCycleConfig
import ru.markkun.pixelfocus.data.CustomSoundTrack
import ru.markkun.pixelfocus.data.DailyGoalProgress
import ru.markkun.pixelfocus.data.DailyWrapUpInput
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusStatsSummary
import ru.markkun.pixelfocus.data.HonestAnalytics
import ru.markkun.pixelfocus.data.HonestAnalyticsResult
import ru.markkun.pixelfocus.data.LocalAndroidConfig
import ru.markkun.pixelfocus.data.PublicSyncState
import ru.markkun.pixelfocus.data.RecentSessionItem
import ru.markkun.pixelfocus.data.ResolveQueueItem
import ru.markkun.pixelfocus.data.SessionReviewInput
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.StatsCalculator
import ru.markkun.pixelfocus.data.StudyCycles
import ru.markkun.pixelfocus.data.SyncStatusInfo
import ru.markkun.pixelfocus.domain.ScreenTimeReport
import ru.markkun.pixelfocus.domain.ScreenTimeTracker
import ru.markkun.pixelfocus.service.InstalledAppInfo
import ru.markkun.pixelfocus.service.PermissionHelper

@Immutable
data class MainUiState(
    val syncState: PublicSyncState = PublicSyncState(),
    val localConfig: LocalAndroidConfig = LocalAndroidConfig(clientId = ""),
    val syncStatus: SyncStatusInfo = SyncStatusInfo(),
    val pendingCount: Int = 0,
    val stats: FocusStatsSummary = StatsCalculator.computeFocusStats(emptyList(), emptyList(), emptyList()),
    val dailyGoal: DailyGoalProgress = StatsCalculator.computeDailyGoalProgress(0, 120),
    val recentSessions: List<RecentSessionItem> = emptyList(),
    val achievements: List<AchievementBadge> = emptyList(),
    val honestAnalytics: HonestAnalyticsResult = HonestAnalytics.compute(
        emptyList(),
        emptyList(),
        emptyList(),
        PublicSyncState().settings,
    ),
)

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as PixelFocusApplication).repository

    private val _installedApps = MutableStateFlow<List<InstalledAppInfo>>(emptyList())
    val installedApps: StateFlow<List<InstalledAppInfo>> = _installedApps.asStateFlow()

    private val _updateStatus = MutableStateFlow<AndroidUpdateStatus>(AndroidUpdateStatus.Idle)
    val updateStatus: StateFlow<AndroidUpdateStatus> = _updateStatus.asStateFlow()

    private val _screenTimeReport = MutableStateFlow<ScreenTimeReport?>(null)
    val screenTimeReport: StateFlow<ScreenTimeReport?> = _screenTimeReport.asStateFlow()

    val uiState: StateFlow<MainUiState> = combine(
        repository.state,
        repository.localConfig,
        repository.syncStatus,
        repository.pendingCount,
    ) { syncState, localConfig, syncStatus, pendingCount ->
        val stats = StatsCalculator.computeFocusStats(
            sessions = syncState.sessions,
            distractionEvents = syncState.distractionEvents,
            modes = syncState.modes,
        )
        val today = LocalDate.now()
        val todayGoalMin = HonestAnalytics.getGoalMinutesForDate(today, syncState.settings)
        MainUiState(
            syncState = syncState,
            localConfig = localConfig,
            syncStatus = syncStatus,
            pendingCount = pendingCount,
            stats = stats,
            dailyGoal = StatsCalculator.computeDailyGoalProgress(
                todaySec = stats.todaySec,
                dailyGoalMinutes = todayGoalMin,
            ),
            recentSessions = StatsCalculator.getRecentSessions(syncState.sessions, syncState.modes, 20),
            achievements = Achievements.computeAchievements(
                sessions = syncState.sessions,
                stats = stats,
                dailyGoalMinutes = todayGoalMin,
            ),
            honestAnalytics = HonestAnalytics.compute(
                sessions = syncState.sessions,
                distractionEvents = syncState.distractionEvents,
                modes = syncState.modes,
                settings = syncState.settings,
                fromDate = today.minusDays(6),
                toDate = today,
                today = today,
            ),
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = run {
            val s = repository.state.value
            val today = LocalDate.now()
            val todayGoalMin = HonestAnalytics.getGoalMinutesForDate(today, s.settings)
            val st = StatsCalculator.computeFocusStats(s.sessions, s.distractionEvents, s.modes)
            MainUiState(
                syncState = s,
                localConfig = repository.localConfig.value,
                syncStatus = repository.syncStatus.value,
                pendingCount = repository.pendingCount.value,
                stats = st,
                dailyGoal = StatsCalculator.computeDailyGoalProgress(st.todaySec, todayGoalMin),
                recentSessions = StatsCalculator.getRecentSessions(s.sessions, s.modes, 20),
                achievements = Achievements.computeAchievements(
                    sessions = s.sessions,
                    stats = st,
                    dailyGoalMinutes = todayGoalMin,
                ),
                honestAnalytics = HonestAnalytics.compute(
                    sessions = s.sessions,
                    distractionEvents = s.distractionEvents,
                    modes = s.modes,
                    settings = s.settings,
                    fromDate = today.minusDays(6),
                    toDate = today,
                    today = today,
                ),
            )
        },
    )

    init {
        viewModelScope.launch(Dispatchers.IO) {
            _installedApps.value = PermissionHelper.loadLaunchableApps(getApplication())
        }

        // Fallback phase countdown watcher when service isn't running; zero UI emission
        viewModelScope.launch {
            repository.state
                .map { it.activeSession }
                .distinctUntilChanged()
                .collectLatest { active ->
                    if (active == null || active.status != "running") {
                        return@collectLatest
                    }
                    val phase = StudyCycles.resolveSessionPhase(active)
                    if (phase != "focus" && phase != "break") {
                        return@collectLatest
                    }
                    while (isActive) {
                        val now = System.currentTimeMillis()
                        val remaining = StateReducer.computePhaseRemainingSec(active, now)
                        if (remaining != null && remaining <= 0) {
                            // Give FocusMonitorService a window to handle chime + notification first
                            delay(1200L)
                            val latest = repository.state.value.activeSession
                            if (latest != null &&
                                latest.id == active.id &&
                                latest.status == "running" &&
                                StudyCycles.resolveSessionPhase(latest) == phase
                            ) {
                                val checkNow = System.currentTimeMillis()
                                val latestRem = StateReducer.computePhaseRemainingSec(latest, checkNow)
                                if (latestRem != null && latestRem <= 0) {
                                    if (phase == "focus") {
                                        repository.completeFocusPhase(checkNow, startBreakImmediately = false)
                                    } else {
                                        repository.completeBreakPhase(checkNow)
                                    }
                                }
                            }
                            break
                        }
                        delay(500L)
                    }
                }
        }
    }

    fun createMode(
        name: String,
        icon: String,
        timerKind: String,
        durationMinutes: Int,
        defaultProtocol: String? = null,
        customCycle: CustomCycleConfig? = null,
        workType: String? = null,
        physicsSubkind: String? = null,
        perProblemEnabled: Boolean? = null,
    ): FocusMode = repository.createMode(
        name, icon, timerKind, durationMinutes, defaultProtocol, customCycle, workType, physicsSubkind, perProblemEnabled,
    )

    fun addMissingPhysicsTemplates(): Int = repository.addMissingPhysicsTemplates()

    fun updateMode(
        id: String,
        name: String,
        icon: String,
        timerKind: String,
        durationMinutes: Int,
        defaultProtocol: String? = null,
        customCycle: CustomCycleConfig? = null,
        workType: String? = null,
        physicsSubkind: String? = null,
        perProblemEnabled: Boolean? = null,
    ) = repository.updateMode(
        id, name, icon, timerKind, durationMinutes, defaultProtocol, customCycle, workType, physicsSubkind, perProblemEnabled,
    )

    fun deleteMode(id: String) = repository.deleteMode(id)

    fun startSession(
        mode: FocusMode,
        timerKind: String,
        durationMinutes: Int,
        protocol: String? = null,
        customCycle: CustomCycleConfig? = null,
        cycleGoal: String? = null,
    ) = repository.startSession(mode, timerKind, durationMinutes, protocol, customCycle, cycleGoal)

    fun pauseSession() = repository.pauseActiveSession(System.currentTimeMillis())

    fun resumeSession() = repository.resumeActiveSession()

    fun completeFocusPhase(startBreakImmediately: Boolean = false) =
        repository.completeFocusPhase(System.currentTimeMillis(), startBreakImmediately)

    fun extendFocus(extraSec: Int = 300) = repository.extendFocus(extraSec)

    fun finishFocusToBreak(note: String? = null, focusQuality: Int? = null) =
        repository.finishFocusToBreak(System.currentTimeMillis(), note, focusQuality)

    fun startBreak(breakDurationSec: Int? = null) = repository.startBreak(breakDurationSec)

    fun startStandaloneBreak(durationSec: Int, modeId: String? = null) =
        repository.startStandaloneBreak(durationSec, modeId)

    fun finishStandaloneBreak() = repository.finishActiveSession("completed", System.currentTimeMillis())

    fun extendBreak(extraSec: Int = 300) = repository.extendBreak(extraSec)

    fun startNextRound(cycleGoal: String? = null) = repository.startNextRound(cycleGoal)

    fun finishSessionEarly(note: String? = null, focusQuality: Int? = null) =
        repository.finishActiveSession("completed_early", System.currentTimeMillis(), note, focusQuality)

    fun finishSessionWithReview(review: SessionReviewInput) =
        repository.finishActiveSessionWithReview(review, System.currentTimeMillis())

    fun updateSessionReview(sessionId: String, review: SessionReviewInput) =
        repository.updateSessionReview(sessionId, review)

    fun addResolveQueueItem(item: ResolveQueueItem) = repository.addResolveQueueItem(item)

    fun attemptResolveQueueItem(itemId: String, result: String, nextDelayDays: Int = 7, note: String? = null) =
        repository.attemptResolveQueueItem(itemId, result, nextDelayDays, note)

    fun deleteResolveQueueItem(itemId: String) = repository.deleteResolveQueueItem(itemId)

    fun cancelSession() = repository.cancelActiveSession(System.currentTimeMillis())

    fun toggleColorScheme() = repository.toggleColorScheme()

    fun setTheme(themeId: String) = repository.updateSettings(themeId = themeId)

    fun setDailyGoalMinutes(minutes: Int) =
        repository.updateSettings(dailyGoalMinutes = minutes, weekdayGoalMin = minutes)

    fun setWeekendGoalMin(minutes: Int) =
        repository.updateSettings(weekendGoalMin = minutes)

    fun setShieldStartGraceSec(seconds: Int) =
        repository.updateSettings(shieldStartGraceSec = seconds)

    fun setMessengerSnoozeLimitPerBlock(limit: Int) =
        repository.updateSettings(messengerSnoozeLimitPerBlock = limit)

    fun setMusicWhitelistPatterns(patterns: List<String>) =
        repository.updateSettings(musicWhitelistPatterns = patterns)

    fun markExportTimestamp(kind: String) = repository.markExportTimestamp(kind)

    fun upsertDailyWrapUp(input: DailyWrapUpInput) = repository.upsertDailyWrapUp(input)

    fun setDailyWrapUpEnabled(enabled: Boolean) =
        repository.updateSettings(dailyWrapUpEnabled = enabled)

    fun setDailyWrapUpTime(timeHHmm: String) =
        repository.updateSettings(dailyWrapUpTime = timeHHmm)

    fun setDailyFatigueMinutes(minutes: Int) = repository.updateSettings(dailyFatigueMinutes = minutes)

    fun setCustomBreakIdeas(ideas: List<String>) = repository.updateSettings(customBreakIdeas = ideas)

    fun setAmbientSound(sound: String) = repository.updateSettings(ambientSound = sound)

    fun setAmbientVolume(volume: Double) = repository.updateSettings(ambientVolume = volume)

    fun importCustomSound(uri: Uri, onDone: (Result<CustomSoundTrack>) -> Unit) {
        viewModelScope.launch {
            val res = repository.importCustomSound(uri)
            res.onSuccess { track ->
                repository.updateSettings(ambientSound = "custom:${track.id}")
            }
            onDone(res)
        }
    }

    fun renameCustomSound(soundId: String, name: String) =
        repository.renameCustomSound(soundId, name)

    fun deleteCustomSound(soundId: String) =
        repository.deleteCustomSound(soundId)

    fun setAntiDistractionEnabled(enabled: Boolean) =
        repository.updateSettings(antiDistractionEnabled = enabled)

    fun setSnoozeMinutes(minutes: Int) =
        repository.updateSettings(snoozeMinutes = minutes.coerceIn(1, 60))

    fun addBlockedPackage(packageName: String) {
        repository.addBlockedPackage(packageName)
        refreshScreenTime(forceSync = true)
    }

    fun refreshScreenTime(forceSync: Boolean = false) {
        viewModelScope.launch(Dispatchers.IO) {
            val blocked = repository.localConfig.value.blockedPackages.toSet()
            val todayFocusSec = uiState.value.stats.todaySec
            val report = ScreenTimeTracker.collectReport(
                context = getApplication(),
                blockedPackages = blocked,
                todayFocusSec = todayFocusSec,
            )
            _screenTimeReport.value = report
            if (report.hasPermission) {
                repository.syncMobileScreenTime(report.toSyncSnapshot(), force = forceSync)
            }
        }
    }

    fun toggleBlockedPackage(packageName: String) = repository.toggleBlockedPackage(packageName)

    fun saveSyncCredentials(serverUrl: String, syncToken: String) =
        repository.updateSyncCredentials(serverUrl, syncToken)

    fun verifyAndSync(onDone: (Result<String>) -> Unit) {
        viewModelScope.launch {
            val res = repository.verifyAndSync()
            onDone(res.map { h -> "Сервер v${h.version.ifBlank { "?" }} отвечает (клиентов: ${h.connectedClients})" })
        }
    }

    fun checkForAppUpdates() {
        if (_updateStatus.value is AndroidUpdateStatus.Checking) return
        viewModelScope.launch {
            _updateStatus.value = AndroidUpdateStatus.Checking
            _updateStatus.value = AppUpdateChecker.checkLatestRelease(BuildConfig.VERSION_NAME)
        }
    }
}
