package ru.markkun.pixelfocus.data

import android.content.Context
import android.net.Uri
import java.io.File
import java.time.Instant
import java.util.UUID
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import ru.markkun.pixelfocus.service.FocusServiceCoordinator

class PixelFocusRepository(private val appContext: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val store = LocalJsonStore(File(appContext.filesDir, "pixelfocus"))
    private val soundStore = LocalSoundStore(appContext)

    private val _state = MutableStateFlow(store.getState())
    val state: StateFlow<PublicSyncState> = _state.asStateFlow()

    private val _localConfig = MutableStateFlow(store.getLocalConfig())
    val localConfig: StateFlow<LocalAndroidConfig> = _localConfig.asStateFlow()

    private val _syncStatus = MutableStateFlow(SyncStatusInfo())
    val syncStatus: StateFlow<SyncStatusInfo> = _syncStatus.asStateFlow()

    private val _pendingCount = MutableStateFlow(store.getPendingCount())
    val pendingCount: StateFlow<Int> = _pendingCount.asStateFlow()

    private val syncClient = SyncClient(
        store = store,
        scope = scope,
        onStateChanged = { next -> publishState(next) },
        onStatusChanged = { info -> _syncStatus.value = info },
    )

    init {
        syncClient.start()
        syncMonitorService(_state.value)
    }

    private fun publishState(next: PublicSyncState) {
        _state.value = next
        _pendingCount.value = store.getPendingCount()
        syncMonitorService(next)
        if (next.customSounds.isNotEmpty()) {
            val cfg = _localConfig.value
            scope.launch {
                soundStore.syncSoundsWithServer(next.customSounds, cfg.serverUrl, cfg.syncToken)
            }
        }
    }

    fun resolveCustomSoundFile(soundId: String): File? {
        val track = _state.value.customSounds.find { it.id == soundId }
        return soundStore.resolveLocalFile(soundId, track?.fileName)
    }

    suspend fun importCustomSound(uri: Uri): Result<CustomSoundTrack> = withContext(Dispatchers.IO) {
        runCatching {
            val track = soundStore.importFromUri(uri)
            val now = Instant.now().toString()
            dispatchMutation(
                SyncMutationFactory.soundAdd(
                    id = UUID.randomUUID().toString(),
                    timestamp = now,
                    clientId = _localConfig.value.clientId,
                    sound = track,
                ),
            )
            track
        }
    }

    fun renameCustomSound(soundId: String, name: String) {
        val clean = normalizeCustomSoundName(name)
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.soundRename(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                soundId = soundId,
                name = clean,
            ),
        )
    }

    fun deleteCustomSound(soundId: String) {
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.soundDelete(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                soundId = soundId,
            ),
        )
        val cfg = _localConfig.value
        scope.launch {
            soundStore.deleteSound(soundId, cfg.serverUrl, cfg.syncToken)
        }
    }

    fun syncMonitorService(currentState: PublicSyncState = _state.value) {
        val active = currentState.activeSession
        if (active != null) {
            FocusServiceCoordinator.ensureStarted(appContext)
        } else {
            FocusServiceCoordinator.stop(appContext)
        }
    }

    private fun dispatchMutation(mutation: SyncMutation) {
        val next = store.enqueueAndApplyMutation(mutation)
        publishState(next)
        scope.launch {
            syncClient.syncNow()
        }
    }

    fun createMode(
        name: String,
        icon: String,
        defaultTimerKind: String,
        defaultDurationMinutes: Int,
    ): FocusMode {
        val now = Instant.now().toString()
        val mode = FocusMode(
            id = UUID.randomUUID().toString(),
            name = name.trim(),
            icon = icon,
            defaultTimerKind = defaultTimerKind,
            defaultDurationMinutes = defaultDurationMinutes.coerceIn(1, 480),
            order = _state.value.modes.size,
            createdAt = now,
            updatedAt = now,
        )
        dispatchMutation(
            SyncMutationFactory.modeCreate(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                mode = mode,
            ),
        )
        return mode
    }

    fun updateMode(
        id: String,
        name: String,
        icon: String,
        defaultTimerKind: String,
        defaultDurationMinutes: Int,
    ) {
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.modeUpdate(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                modeId = id,
                name = name.trim(),
                icon = icon,
                defaultTimerKind = defaultTimerKind,
                defaultDurationMinutes = defaultDurationMinutes.coerceIn(1, 480),
            ),
        )
    }

    fun deleteMode(id: String) {
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.modeDelete(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                modeId = id,
            ),
        )
    }

    fun startSession(mode: FocusMode, timerKind: String, durationMinutes: Int) {
        val now = Instant.now().toString()
        val clamped = durationMinutes.coerceIn(1, 480)
        val session = ActiveSession(
            id = UUID.randomUUID().toString(),
            modeId = mode.id,
            modeName = mode.name,
            modeIcon = mode.icon,
            timerKind = timerKind,
            targetDurationSec = if (timerKind == "timer") clamped * 60 else null,
            status = "running",
            startedAt = now,
            lastResumedAt = now,
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
        )
        dispatchMutation(
            SyncMutationFactory.sessionStart(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                session = session,
            ),
        )
    }

    fun pauseActiveSession(nowMs: Long = System.currentTimeMillis()) {
        val active = _state.value.activeSession ?: return
        if (active.status != "running") return
        val elapsed = StateReducer.computeActiveElapsedSec(active, nowMs)
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionPause(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                elapsedSec = elapsed,
                pausedAt = now,
            ),
        )
    }

    fun resumeActiveSession() {
        val active = _state.value.activeSession ?: return
        if (active.status != "paused") return
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionResume(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                resumedAt = now,
            ),
        )
    }

    fun finishActiveSession(
        status: String,
        nowMs: Long = System.currentTimeMillis(),
        note: String? = null,
    ) {
        val active = _state.value.activeSession ?: return
        val elapsed = if (status == "completed" && active.targetDurationSec != null) {
            active.targetDurationSec
        } else {
            StateReducer.computeActiveElapsedSec(active, nowMs)
        }
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionFinish(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                endedAt = now,
                elapsedSec = elapsed,
                status = status,
                hadBrokenDistraction = status == "broken",
                note = note,
            ),
        )
    }

    fun cancelActiveSession(nowMs: Long = System.currentTimeMillis()) {
        val active = _state.value.activeSession ?: return
        val elapsed = StateReducer.computeActiveElapsedSec(active, nowMs)
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionCancel(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                endedAt = now,
                elapsedSec = elapsed,
            ),
        )
    }

    fun logDistractionResolution(
        packageName: String,
        appLabel: String,
        action: String,
        nowMs: Long = System.currentTimeMillis(),
    ) {
        val active = _state.value.activeSession ?: return
        val now = Instant.now().toString()
        val clientId = _localConfig.value.clientId

        val evt = DistractionEvent(
            id = UUID.randomUUID().toString(),
            sessionId = active.id,
            ruleId = "android-$packageName",
            ruleLabel = appLabel,
            processName = packageName,
            windowTitle = appLabel,
            action = action,
            occurredAt = now,
        )
        val evtMutation = SyncMutationFactory.distractionLog(
            id = UUID.randomUUID().toString(),
            timestamp = now,
            clientId = clientId,
            event = evt,
        )
        val next = store.enqueueAndApplyMutation(evtMutation)
        publishState(next)

        if (action == "broken") {
            finishActiveSession("broken", nowMs)
        } else {
            scope.launch { syncClient.syncNow() }
        }
    }

    fun updateSettings(
        themeId: String? = null,
        colorScheme: String? = null,
        dailyGoalMinutes: Int? = null,
        ambientSound: String? = null,
        ambientVolume: Double? = null,
        antiDistractionEnabled: Boolean? = null,
        snoozeMinutes: Int? = null,
        minimizeOnReturn: Boolean? = null,
    ) {
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.settingsUpdate(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                updatedAt = now,
                themeId = themeId,
                colorScheme = colorScheme,
                dailyGoalMinutes = dailyGoalMinutes,
                ambientSound = ambientSound,
                ambientVolume = ambientVolume,
                antiDistractionEnabled = antiDistractionEnabled,
                snoozeMinutes = snoozeMinutes,
                minimizeOnReturn = minimizeOnReturn,
            ),
        )
    }

    fun toggleColorScheme() {
        val next = if (_state.value.settings.colorScheme == "dark") "light" else "dark"
        updateSettings(colorScheme = next)
    }

    fun updateSyncCredentials(serverUrl: String, syncToken: String) {
        val updated = store.updateLocalConfig {
            it.copy(serverUrl = serverUrl.trim(), syncToken = syncToken.trim())
        }
        _localConfig.value = updated
        scope.launch { syncClient.reconnectAndSync() }
    }

    fun toggleBlockedPackage(packageName: String) {
        val updated = store.updateLocalConfig { current ->
            val nextSet = current.blockedPackages.toMutableSet()
            if (!nextSet.add(packageName)) {
                nextSet.remove(packageName)
            }
            current.copy(blockedPackages = nextSet.sorted())
        }
        _localConfig.value = updated
    }

    suspend fun verifyAndSync(): Result<HealthResponse> {
        val health = syncClient.checkHealth()
        syncClient.reconnectAndSync()
        return health
    }
}
