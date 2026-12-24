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
import ru.markkun.pixelfocus.service.DailyWrapUpScheduler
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

    private var lastWrapUpScheduleKey: String = ""

    init {
        syncClient.start()
        syncMonitorService(_state.value)
        syncWrapUpAlarm(_state.value.settings)
    }

    private fun syncWrapUpAlarm(settings: SyncedSettings) {
        val key = "${settings.dailyWrapUpEnabled}|${settings.dailyWrapUpTime}"
        if (key == lastWrapUpScheduleKey) return
        lastWrapUpScheduleKey = key
        DailyWrapUpScheduler.scheduleNext(appContext, settings)
    }

    private fun publishState(next: PublicSyncState) {
        _state.value = next
        _pendingCount.value = store.getPendingCount()
        syncMonitorService(next)
        syncWrapUpAlarm(next.settings)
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
        defaultProtocol: String? = null,
        customCycle: CustomCycleConfig? = null,
        workType: String? = null,
        physicsSubkind: String? = null,
        perProblemEnabled: Boolean? = null,
    ): FocusMode {
        val now = Instant.now().toString()
        val resolvedProtocol = defaultProtocol?.let { StudyCycles.normalizeProtocolId(it, defaultTimerKind) }
        val resolvedCycle = customCycle?.let { StudyCycles.normalizeCustomCycle(it) }
        val mode = FocusMode(
            id = UUID.randomUUID().toString(),
            name = name.trim(),
            icon = icon,
            defaultTimerKind = defaultTimerKind,
            defaultDurationMinutes = defaultDurationMinutes.coerceIn(1, 480),
            defaultProtocol = resolvedProtocol,
            customCycle = resolvedCycle,
            workType = workType ?: OlympiadHelpers.inferWorkType(null, physicsSubkind, name),
            physicsSubkind = physicsSubkind,
            perProblemEnabled = perProblemEnabled,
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

    fun addMissingPhysicsTemplates(): Int {
        val missing = OlympiadHelpers.getMissingPhysicsTemplates(_state.value.modes)
        for (tpl in missing) {
            createMode(
                name = tpl.name,
                icon = tpl.icon,
                defaultTimerKind = tpl.defaultTimerKind,
                defaultDurationMinutes = tpl.defaultDurationMinutes,
                defaultProtocol = tpl.defaultProtocol,
                workType = tpl.workType,
                physicsSubkind = tpl.physicsSubkind,
                perProblemEnabled = tpl.perProblemEnabled,
            )
        }
        return missing.size
    }

    fun updateMode(
        id: String,
        name: String,
        icon: String,
        defaultTimerKind: String,
        defaultDurationMinutes: Int,
        defaultProtocol: String? = null,
        customCycle: CustomCycleConfig? = null,
        workType: String? = null,
        physicsSubkind: String? = null,
        perProblemEnabled: Boolean? = null,
    ) {
        val now = Instant.now().toString()
        val resolvedProtocol = defaultProtocol?.let { StudyCycles.normalizeProtocolId(it, defaultTimerKind) }
        val resolvedCycle = customCycle?.let { StudyCycles.normalizeCustomCycle(it) }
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
                defaultProtocol = resolvedProtocol,
                customCycle = resolvedCycle,
                workType = workType,
                physicsSubkind = physicsSubkind,
                perProblemEnabled = perProblemEnabled,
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

    fun startSession(
        mode: FocusMode,
        timerKind: String,
        durationMinutes: Int,
        protocol: String? = null,
        customCycle: CustomCycleConfig? = null,
        cycleGoal: String? = null,
    ) {
        val now = Instant.now().toString()
        val clamped = durationMinutes.coerceIn(1, 480)
        val (resolvedProtocol, resolvedCycle, resolvedMinutes) = if (protocol != null) {
            val proto = StudyCycles.normalizeProtocolId(protocol, timerKind)
            val cycle = if (proto == "custom_cycle") {
                StudyCycles.normalizeCustomCycle(customCycle ?: mode.customCycle)
            } else {
                StudyCycles.resolveCycleConfig(proto, customCycle ?: mode.customCycle)
            }
            val mins = cycle?.focusMin ?: clamped
            Triple(proto, cycle, mins)
        } else {
            val resolved = StudyCycles.resolveProtocolFromMode(
                mode.copy(defaultTimerKind = timerKind, defaultDurationMinutes = clamped),
            )
            val cycle = if (resolved.protocol == "flowmodoro" || resolved.protocol == "stopwatch") {
                null
            } else {
                StudyCycles.resolveCycleConfig(resolved.protocol, resolved.customCycle)
            }
            Triple(resolved.protocol, cycle, resolved.durationMinutes)
        }
        val resolvedTimerKind = if (resolvedProtocol == "flowmodoro" || resolvedProtocol == "stopwatch") {
            "stopwatch"
        } else {
            "timer"
        }
        val targetSec = if (resolvedTimerKind == "timer") resolvedMinutes * 60 else null
        val cleanGoal = normalizeCycleGoal(cycleGoal)
        val session = ActiveSession(
            id = UUID.randomUUID().toString(),
            modeId = mode.id,
            modeName = mode.name,
            modeIcon = mode.icon,
            timerKind = resolvedTimerKind,
            targetDurationSec = targetSec,
            status = "running",
            startedAt = now,
            lastResumedAt = now,
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            protocol = resolvedProtocol,
            customCycle = if (resolvedProtocol == "custom_cycle") resolvedCycle else null,
            phase = "focus",
            roundIndex = 1,
            totalRounds = resolvedCycle?.roundsBeforeLongBreak,
            phaseTargetSec = targetSec,
            phaseStartedAt = now,
            phaseAccumulatedSec = 0,
            cycleGoal = cleanGoal,
            completedFocusRounds = 0,
            overtimeAddedSec = 0,
            lastSavedRoundSessionId = null,
            workType = OlympiadHelpers.inferWorkType(mode),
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
        val elapsed = StateReducer.computePhaseElapsedSec(active, nowMs)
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
        focusQuality: Int? = null,
    ) {
        val active = _state.value.activeSession ?: return
        val phase = StudyCycles.resolveSessionPhase(active)
        val elapsed = if (phase != "focus") {
            active.accumulatedElapsedSec
        } else if (status == "completed" && active.targetDurationSec != null) {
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
                focusQuality = focusQuality,
            ),
        )
    }

    fun finishActiveSessionWithReview(
        review: SessionReviewInput,
        nowMs: Long = System.currentTimeMillis(),
    ) {
        val active = _state.value.activeSession ?: return
        val recordId = StateReducer.resolveRoundRecordId(active)
        val phase = StudyCycles.resolveSessionPhase(active)
        finishActiveSession(
            status = if (phase == "focus") "completed_early" else "completed",
            nowMs = nowMs,
            note = review.note ?: review.topic,
            focusQuality = review.focusQuality,
        )
        updateSessionReview(recordId, review)
    }

    fun updateSessionReview(sessionId: String, review: SessionReviewInput) {
        val now = Instant.now().toString()
        dispatchMutation(
            OlympiadMutationFactory.sessionUpdateReview(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = sessionId,
                review = review,
            ),
        )
    }

    fun addResolveQueueItem(item: ResolveQueueItem) {
        val now = Instant.now().toString()
        dispatchMutation(
            OlympiadMutationFactory.resolveQueueAdd(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                item = item,
            ),
        )
    }

    fun attemptResolveQueueItem(
        itemId: String,
        result: String,
        nextDelayDays: Int = 7,
        note: String? = null,
    ) {
        val now = Instant.now().toString()
        dispatchMutation(
            OlympiadMutationFactory.resolveQueueAttempt(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                itemId = itemId,
                result = result,
                nextDelayDays = nextDelayDays,
                note = note,
            ),
        )
    }

    fun deleteResolveQueueItem(itemId: String) {
        val now = Instant.now().toString()
        dispatchMutation(
            OlympiadMutationFactory.resolveQueueDelete(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                itemId = itemId,
            ),
        )
    }

    fun completeFocusPhase(
        nowMs: Long = System.currentTimeMillis(),
        startBreakImmediately: Boolean = false,
        note: String? = null,
        focusQuality: Int? = null,
    ) {
        val active = _state.value.activeSession ?: return
        if (StudyCycles.resolveSessionPhase(active) != "focus") return
        val rawElapsed = StateReducer.computeActiveElapsedSec(active, nowMs)
        val elapsed = if (active.targetDurationSec != null && rawElapsed >= active.targetDurationSec) {
            active.targetDurationSec
        } else {
            rawElapsed
        }
        val protocol = StudyCycles.resolveSessionProtocol(active)
        val roundIndex = maxOf(1, active.roundIndex ?: 1)
        val breakInfo = StudyCycles.computeBreakDurationSec(
            protocol = protocol,
            roundIndex = roundIndex,
            focusedSec = elapsed,
            customCycle = active.customCycle,
        )
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionFocusComplete(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                endedAt = now,
                elapsedSec = elapsed,
                startBreakImmediately = startBreakImmediately,
                breakDurationSec = breakInfo.durationSec,
                note = note,
                focusQuality = focusQuality,
            ),
        )
    }

    fun extendFocus(extraSec: Int = 300) {
        val active = _state.value.activeSession ?: return
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionExtendFocus(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                extraSec = extraSec,
                extendedAt = now,
            ),
        )
    }

    fun finishFocusToBreak(
        nowMs: Long = System.currentTimeMillis(),
        note: String? = null,
        focusQuality: Int? = null,
    ) {
        val active = _state.value.activeSession ?: return
        if (StudyCycles.resolveSessionPhase(active) != "focus") return
        val elapsed = StateReducer.computeActiveElapsedSec(active, nowMs)
        val protocol = StudyCycles.resolveSessionProtocol(active)
        val roundIndex = maxOf(1, active.roundIndex ?: 1)
        val breakInfo = StudyCycles.computeBreakDurationSec(
            protocol = protocol,
            roundIndex = roundIndex,
            focusedSec = elapsed,
            customCycle = active.customCycle,
        )
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionFinishFocusToBreak(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                endedAt = now,
                elapsedSec = elapsed,
                breakDurationSec = breakInfo.durationSec,
                note = note,
                focusQuality = focusQuality,
            ),
        )
    }

    fun startBreak(breakDurationSec: Int? = null) {
        val active = _state.value.activeSession ?: return
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionStartBreak(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                startedAt = now,
                breakDurationSec = breakDurationSec ?: active.phaseTargetSec,
            ),
        )
    }

    fun startStandaloneBreak(durationSec: Int, modeId: String? = null) {
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionStartStandaloneBreak(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                durationSec = durationSec.coerceIn(60, 7200),
                modeId = modeId,
                sessionId = UUID.randomUUID().toString(),
                startedAt = now,
            ),
        )
    }

    fun skipBreak() {
        val active = _state.value.activeSession ?: return
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionSkipBreak(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                endedAt = now,
            ),
        )
    }

    fun completeBreakPhase(nowMs: Long = System.currentTimeMillis()) {
        val active = _state.value.activeSession ?: return
        if (StudyCycles.resolveSessionPhase(active) != "break") return
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionBreakComplete(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                endedAt = now,
            ),
        )
    }

    fun extendBreak(extraSec: Int = 300) {
        val active = _state.value.activeSession ?: return
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionExtendBreak(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                extraSec = extraSec,
                extendedAt = now,
            ),
        )
    }

    fun startNextRound(cycleGoal: String? = null) {
        val active = _state.value.activeSession ?: return
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.sessionStartNextRound(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                sessionId = active.id,
                startedAt = now,
                cycleGoal = cycleGoal,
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
        classification: String? = null,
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
            classification = classification ?: if (action == "false_positive_music") "false_positive_music" else "real",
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

    fun markExportTimestamp(kind: String, exportedAt: String = Instant.now().toString()) {
        val now = Instant.now().toString()
        dispatchMutation(
            SyncMutationFactory.exportMarkTimestamp(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                kind = kind,
                exportedAt = exportedAt,
            ),
        )
    }

    fun upsertDailyWrapUp(input: DailyWrapUpInput) {
        val now = Instant.now().toString()
        dispatchMutation(
            DailyWrapUpMutationFactory.upsert(
                id = UUID.randomUUID().toString(),
                timestamp = now,
                clientId = _localConfig.value.clientId,
                input = input,
            ),
        )
    }

    fun updateSettings(
        themeId: String? = null,
        colorScheme: String? = null,
        dailyGoalMinutes: Int? = null,
        weekdayGoalMin: Int? = null,
        weekendGoalMin: Int? = null,
        dailyFatigueMinutes: Int? = null,
        ambientSound: String? = null,
        ambientVolume: Double? = null,
        antiDistractionEnabled: Boolean? = null,
        snoozeMinutes: Int? = null,
        minimizeOnReturn: Boolean? = null,
        shieldStartGraceSec: Int? = null,
        musicWhitelistPatterns: List<String>? = null,
        messengerSnoozeLimitPerBlock: Int? = null,
        customBreakIdeas: List<String>? = null,
        dailyWrapUpEnabled: Boolean? = null,
        dailyWrapUpTime: String? = null,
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
                weekdayGoalMin = weekdayGoalMin,
                weekendGoalMin = weekendGoalMin,
                dailyFatigueMinutes = dailyFatigueMinutes,
                ambientSound = ambientSound,
                ambientVolume = ambientVolume,
                antiDistractionEnabled = antiDistractionEnabled,
                snoozeMinutes = snoozeMinutes,
                minimizeOnReturn = minimizeOnReturn,
                shieldStartGraceSec = shieldStartGraceSec,
                musicWhitelistPatterns = musicWhitelistPatterns,
                messengerSnoozeLimitPerBlock = messengerSnoozeLimitPerBlock,
                customBreakIdeas = customBreakIdeas,
                dailyWrapUpEnabled = dailyWrapUpEnabled,
                dailyWrapUpTime = dailyWrapUpTime,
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

    private var lastScreenTimeSyncMs: Long = 0L
    private var lastScreenTimeSyncDateKey: String = ""
    private var lastScreenTimeSyncTotalSec: Int = -1

    fun syncMobileScreenTime(snapshot: MobileScreenTimeSnapshot, force: Boolean = false) {
        val normalized = normalizeMobileScreenTime(snapshot) ?: return
        val nowMs = System.currentTimeMillis()
        if (!force &&
            normalized.dateKey == lastScreenTimeSyncDateKey &&
            (nowMs - lastScreenTimeSyncMs) < 5L * 60L * 1000L &&
            kotlin.math.abs(normalized.todayTotalSec - lastScreenTimeSyncTotalSec) < 60
        ) {
            return
        }
        lastScreenTimeSyncMs = nowMs
        lastScreenTimeSyncDateKey = normalized.dateKey
        lastScreenTimeSyncTotalSec = normalized.todayTotalSec

        val compact = normalized.copy(
            dailyTotals = normalized.dailyTotals.takeLast(7),
            topApps = normalized.topApps.take(5),
        )
        val nowIso = Instant.now().toString()
        dispatchMutation(
            MobileScreenTimeMutationFactory.sync(
                id = UUID.randomUUID().toString(),
                timestamp = nowIso,
                clientId = _localConfig.value.clientId,
                snapshot = compact,
            ),
        )
    }

    fun addBlockedPackage(packageName: String) {
        val updated = store.updateLocalConfig { current ->
            val nextSet = current.blockedPackages.toMutableSet()
            nextSet.add(packageName)
            current.copy(blockedPackages = nextSet.sorted())
        }
        _localConfig.value = updated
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
