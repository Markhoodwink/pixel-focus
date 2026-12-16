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
import ru.markkun.pixelfocus.PixelFocusApplication
import ru.markkun.pixelfocus.data.AchievementBadge
import ru.markkun.pixelfocus.data.Achievements
import ru.markkun.pixelfocus.data.CustomSoundTrack
import ru.markkun.pixelfocus.data.DailyGoalProgress
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusStatsSummary
import ru.markkun.pixelfocus.data.LocalAndroidConfig
import ru.markkun.pixelfocus.data.PublicSyncState
import ru.markkun.pixelfocus.data.RecentSessionItem
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.StatsCalculator
import ru.markkun.pixelfocus.data.SyncStatusInfo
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
)

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val repository = (application as PixelFocusApplication).repository

    private val _installedApps = MutableStateFlow<List<InstalledAppInfo>>(emptyList())
    val installedApps: StateFlow<List<InstalledAppInfo>> = _installedApps.asStateFlow()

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
        MainUiState(
            syncState = syncState,
            localConfig = localConfig,
            syncStatus = syncStatus,
            pendingCount = pendingCount,
            stats = stats,
            dailyGoal = StatsCalculator.computeDailyGoalProgress(
                todaySec = stats.todaySec,
                dailyGoalMinutes = syncState.settings.dailyGoalMinutes,
            ),
            recentSessions = StatsCalculator.getRecentSessions(syncState.sessions, syncState.modes, 20),
            achievements = Achievements.computeAchievements(
                sessions = syncState.sessions,
                stats = stats,
                dailyGoalMinutes = syncState.settings.dailyGoalMinutes,
            ),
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
                    dailyGoalMinutes = s.settings.dailyGoalMinutes,
                ),
            )
        },
    )

    init {
        viewModelScope.launch(Dispatchers.IO) {
            _installedApps.value = PermissionHelper.loadLaunchableApps(getApplication())
        }

        // Only ticks when a countdown timer session is actively running; zero UI emission
        viewModelScope.launch {
            repository.state
                .map { it.activeSession }
                .distinctUntilChanged()
                .collectLatest { active ->
                    if (active == null || active.status != "running" || active.timerKind != "timer") {
                        return@collectLatest
                    }
                    while (isActive) {
                        val now = System.currentTimeMillis()
                        val remaining = StateReducer.computeRemainingSec(active, now)
                        if (remaining != null && remaining <= 0) {
                            repository.finishActiveSession("completed", now)
                            break
                        }
                        delay(500L)
                    }
                }
        }
    }

    fun createMode(name: String, icon: String, timerKind: String, durationMinutes: Int): FocusMode =
        repository.createMode(name, icon, timerKind, durationMinutes)

    fun updateMode(id: String, name: String, icon: String, timerKind: String, durationMinutes: Int) =
        repository.updateMode(id, name, icon, timerKind, durationMinutes)

    fun deleteMode(id: String) = repository.deleteMode(id)

    fun startSession(mode: FocusMode, timerKind: String, durationMinutes: Int) =
        repository.startSession(mode, timerKind, durationMinutes)

    fun pauseSession() = repository.pauseActiveSession(System.currentTimeMillis())

    fun resumeSession() = repository.resumeActiveSession()

    fun finishSessionEarly(note: String? = null) =
        repository.finishActiveSession("completed_early", System.currentTimeMillis(), note)

    fun cancelSession() = repository.cancelActiveSession(System.currentTimeMillis())

    fun toggleColorScheme() = repository.toggleColorScheme()

    fun setTheme(themeId: String) = repository.updateSettings(themeId = themeId)

    fun setDailyGoalMinutes(minutes: Int) = repository.updateSettings(dailyGoalMinutes = minutes)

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
