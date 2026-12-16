package ru.markkun.pixelfocus.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import ru.markkun.pixelfocus.PixelFocusApplication
import ru.markkun.pixelfocus.data.AchievementBadge
import ru.markkun.pixelfocus.data.Achievements
import ru.markkun.pixelfocus.data.DailyGoalProgress
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusStatsSummary
import ru.markkun.pixelfocus.data.LocalAndroidConfig
import ru.markkun.pixelfocus.data.MascotProgressSummary
import ru.markkun.pixelfocus.data.MascotProgression
import ru.markkun.pixelfocus.data.PublicSyncState
import ru.markkun.pixelfocus.data.RecentSessionItem
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.StatsCalculator
import ru.markkun.pixelfocus.data.SyncStatusInfo

data class MainUiState(
    val syncState: PublicSyncState = PublicSyncState(),
    val localConfig: LocalAndroidConfig = LocalAndroidConfig(clientId = ""),
    val syncStatus: SyncStatusInfo = SyncStatusInfo(),
    val pendingCount: Int = 0,
    val nowMs: Long = System.currentTimeMillis(),
    val stats: FocusStatsSummary = StatsCalculator.computeFocusStats(emptyList(), emptyList(), emptyList()),
    val dailyGoal: DailyGoalProgress = StatsCalculator.computeDailyGoalProgress(0, 120),
    val recentSessions: List<RecentSessionItem> = emptyList(),
    val achievements: List<AchievementBadge> = emptyList(),
    val mascotProgress: MascotProgressSummary = MascotProgression.computeMascotProgress(PublicSyncState()),
)

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as PixelFocusApplication).repository
    private val nowMsFlow = MutableStateFlow(System.currentTimeMillis())

    val uiState: StateFlow<MainUiState> = combine(
        repository.state,
        repository.localConfig,
        repository.syncStatus,
        repository.pendingCount,
        nowMsFlow,
    ) { syncState, localConfig, syncStatus, pendingCount, nowMs ->
        val stats = StatsCalculator.computeFocusStats(
            sessions = syncState.sessions,
            distractionEvents = syncState.distractionEvents,
            modes = syncState.modes,
        )
        MainUiState(
            syncState = syncState,
            localConfig = localConfig,
            syncStatus = syncStatus,
            pendingCount = pendingCount,
            nowMs = nowMs,
            stats = stats,
            dailyGoal = StatsCalculator.computeDailyGoalProgress(
                todaySec = stats.todaySec,
                dailyGoalMinutes = syncState.settings.dailyGoalMinutes,
            ),
            recentSessions = StatsCalculator.getRecentSessions(syncState.sessions, syncState.modes, 20),
            achievements = Achievements.computeAchievements(
                sessions = syncState.sessions,
                stats = stats,
                mascot = syncState.mascot,
                dailyGoalMinutes = syncState.settings.dailyGoalMinutes,
            ),
            mascotProgress = MascotProgression.computeMascotProgress(syncState, nowMs),
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = run {
            val s = repository.state.value
            val st = StatsCalculator.computeFocusStats(s.sessions, s.distractionEvents, s.modes)
            MainUiState(
                syncState = s,
                localConfig = repository.localConfig.value,
                syncStatus = repository.syncStatus.value,
                pendingCount = repository.pendingCount.value,
                stats = st,
                dailyGoal = StatsCalculator.computeDailyGoalProgress(st.todaySec, s.settings.dailyGoalMinutes),
                recentSessions = StatsCalculator.getRecentSessions(s.sessions, s.modes, 20),
                achievements = Achievements.computeAchievements(
                    sessions = s.sessions,
                    stats = st,
                    mascot = s.mascot,
                    dailyGoalMinutes = s.settings.dailyGoalMinutes,
                ),
                mascotProgress = MascotProgression.computeMascotProgress(s),
            )
        },
    )

    init {
        viewModelScope.launch {
            while (isActive) {
                val now = System.currentTimeMillis()
                nowMsFlow.value = now
                checkAutoComplete(now)
                delay(500L)
            }
        }
    }

    private fun checkAutoComplete(nowMs: Long) {
        val active = repository.state.value.activeSession ?: return
        if (active.status != "running" || active.timerKind != "timer") return
        val remaining = StateReducer.computeRemainingSec(active, nowMs)
        if (remaining != null && remaining <= 0) {
            repository.finishActiveSession("completed", nowMs)
        }
    }

    fun createMode(name: String, icon: String, timerKind: String, durationMinutes: Int): FocusMode =
        repository.createMode(name, icon, timerKind, durationMinutes)

    fun updateMode(id: String, name: String, icon: String, timerKind: String, durationMinutes: Int) =
        repository.updateMode(id, name, icon, timerKind, durationMinutes)

    fun deleteMode(id: String) = repository.deleteMode(id)

    fun startSession(mode: FocusMode, timerKind: String, durationMinutes: Int) =
        repository.startSession(mode, timerKind, durationMinutes)

    fun pauseSession() = repository.pauseActiveSession(nowMsFlow.value)

    fun resumeSession() = repository.resumeActiveSession()

    fun finishSessionEarly(note: String? = null) =
        repository.finishActiveSession("completed_early", nowMsFlow.value, note)

    fun cancelSession() = repository.cancelActiveSession(nowMsFlow.value)

    fun toggleColorScheme() = repository.toggleColorScheme()

    fun renameMascot(name: String) = repository.renameMascot(name)

    fun customizeMascot(flameColor: String? = null, accessory: String? = null) =
        repository.customizeMascot(flameColor = flameColor, accessory = accessory)

    fun feedMascot() = repository.feedMascot()

    fun setTheme(themeId: String) = repository.updateSettings(themeId = themeId)

    fun setInterfaceStyle(style: String) = repository.updateSettings(interfaceStyle = style)

    fun setDailyGoalMinutes(minutes: Int) = repository.updateSettings(dailyGoalMinutes = minutes)

    fun setAmbientSound(sound: String) = repository.updateSettings(ambientSound = sound)

    fun setAmbientVolume(volume: Double) = repository.updateSettings(ambientVolume = volume)

    fun setAntiDistractionEnabled(enabled: Boolean) =
        repository.updateSettings(antiDistractionEnabled = enabled)

    fun setSnoozeMinutes(minutes: Int) =
        repository.updateSettings(snoozeMinutes = minutes.coerceIn(1, 60))

    fun toggleBlockedPackage(packageName: String) = repository.toggleBlockedPackage(packageName)

    fun saveSyncCredentials(serverUrl: String, syncToken: String) =
        repository.updateSyncCredentials(serverUrl, syncToken)

    fun verifyAndSync(onDone: (Result<String>) -> Unit) {
        viewModelScope.launch {
            val res = repository.verifyAndSync()
            onDone(res.map { h -> "Сервер v${h.version.ifBlank { "?" }} отвечает (клиентов: ${h.connectedClients})" })
        }
    }
}
