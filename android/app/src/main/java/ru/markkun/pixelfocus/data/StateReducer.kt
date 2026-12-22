package ru.markkun.pixelfocus.data

import java.time.Instant
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

private const val MAX_APPLIED_MUTATION_IDS = 2000
private const val MAX_STORED_SESSIONS = 5000
private const val MAX_STORED_EVENTS = 5000

object StateReducer {
    fun computeActiveElapsedSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int =
        SessionTimeMath.computeActiveElapsedSec(session, nowMs)

    fun computeRemainingSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int? =
        SessionTimeMath.computeRemainingSec(session, nowMs)

    fun computePhaseElapsedSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int =
        SessionTimeMath.computePhaseElapsedSec(session, nowMs)

    fun computePhaseRemainingSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int? =
        SessionTimeMath.computePhaseRemainingSec(session, nowMs)

    fun getRoundRecordId(active: ActiveSession): String {
        val round = maxOf(1, active.roundIndex ?: 1)
        return if (round == 1) active.id else "${active.id}-r$round"
    }

    fun resolveRoundRecordId(active: ActiveSession): String {
        return active.lastSavedRoundSessionId ?: getRoundRecordId(active)
    }

    private fun buildRoundSessionRecord(
        active: ActiveSession,
        recordId: String,
        existing: FocusSession?,
        elapsedSec: Int,
        endedAt: String,
        status: String,
        hadBrokenDistraction: Boolean,
        note: String? = null,
        focusQuality: Int? = null,
        modes: List<FocusMode> = emptyList(),
    ): FocusSession {
        val protocol = StudyCycles.resolveSessionProtocol(active)
        val cycleGoal = normalizeCycleGoal(active.cycleGoal)
        val cleanNote = normalizeSessionNote(note) ?: existing?.note
        val cleanQuality = normalizeFocusQuality(focusQuality) ?: existing?.focusQuality
        val matchedMode = modes.find { it.id == active.modeId }
        val workType = active.workType
            ?: existing?.workType
            ?: OlympiadHelpers.inferWorkType(matchedMode?.workType, matchedMode?.physicsSubkind, active.modeName)
        val hasSummary = cleanQuality != null && (
            !cleanNote.isNullOrBlank() ||
                !existing?.topic.isNullOrBlank() ||
                existing?.olympiadMeta != null ||
                !existing?.nextStep.isNullOrBlank()
            )
        val isDraft = when {
            existing?.isDraft == false -> false
            elapsedSec >= 60 && status != "cancelled" -> !hasSummary
            else -> existing?.isDraft
        }
        return FocusSession(
            id = recordId,
            modeId = active.modeId,
            modeName = active.modeName,
            modeIcon = active.modeIcon,
            timerKind = active.timerKind,
            targetDurationSec = active.targetDurationSec,
            elapsedSec = elapsedSec,
            status = status,
            startedAt = existing?.startedAt ?: active.startedAt,
            endedAt = endedAt,
            resistedDistractions = active.resistedDistractions,
            snoozedDistractions = active.snoozedDistractions,
            hadBrokenDistraction = hadBrokenDistraction,
            note = cleanNote,
            protocol = protocol,
            cycleGoal = cycleGoal,
            focusQuality = cleanQuality,
            workType = workType,
            isDraft = isDraft,
            topic = existing?.topic,
            olympiadMeta = existing?.olympiadMeta,
            checkFormat = existing?.checkFormat,
            fatigueAfter = existing?.fatigueAfter,
            breakContext = existing?.breakContext,
            nextStep = existing?.nextStep,
            problems = existing?.problems,
        )
    }

    private fun resolveBreakDurationSec(
        active: ActiveSession,
        roundIndex: Int,
        focusedSec: Int,
        requestedBreakSec: Int? = null,
    ): Int {
        if (requestedBreakSec != null && requestedBreakSec >= 60) {
            return minOf(90 * 60, requestedBreakSec)
        }
        val protocol = StudyCycles.resolveSessionProtocol(active)
        return StudyCycles.computeBreakDurationSec(
            protocol = protocol,
            roundIndex = roundIndex,
            focusedSec = focusedSec,
            customCycle = active.customCycle,
        ).durationSec
    }

    fun upsertSessionRecord(sessions: List<FocusSession>, record: FocusSession): List<FocusSession> {
        val existingIdx = sessions.indexOfFirst { it.id == record.id }
        if (existingIdx >= 0) {
            val next = sessions.toMutableList()
            next[existingIdx] = record
            return next
        }
        return (listOf(record) + sessions).take(MAX_STORED_SESSIONS)
    }

    private fun recordMutationId(ids: List<String>, id: String): List<String> {
        val next = ids + id
        return if (next.size > MAX_APPLIED_MUTATION_IDS) {
            next.subList(next.size - MAX_APPLIED_MUTATION_IDS, next.size)
        } else {
            next
        }
    }

    fun applyMutation(state: SyncState, mutation: SyncMutation): Pair<SyncState, Boolean> {
        if (state.appliedMutationIds.contains(mutation.id)) {
            return state to false
        }

        val nextUpdatedAt = if (mutation.timestamp > state.updatedAt) mutation.timestamp else state.updatedAt
        val nextIds = recordMutationId(state.appliedMutationIds, mutation.id)
        val p = mutation.payload

        return when (mutation.type) {
            "mode:create" -> {
                val modeEl = p["mode"] ?: return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                val mode = AppJson.decodeFromJsonElement<FocusMode>(modeEl)
                val exists = state.modes.any { it.id == mode.id }
                val modes = if (exists) state.modes else (state.modes + mode).sortedBy { it.order }
                state.copy(modes = modes, updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
            }

            "mode:update" -> {
                val targetId = p["id"]?.jsonPrimitive?.contentOrNull ?: ""
                val name = p["name"]?.jsonPrimitive?.contentOrNull
                val icon = p["icon"]?.jsonPrimitive?.contentOrNull
                val timerKind = p["defaultTimerKind"]?.jsonPrimitive?.contentOrNull
                val mins = p["defaultDurationMinutes"]?.jsonPrimitive?.intOrNull
                val defaultProtocol = p["defaultProtocol"]?.jsonPrimitive?.contentOrNull
                val customCycle = p["customCycle"]?.let { el ->
                    runCatching {
                        StudyCycles.normalizeCustomCycle(AppJson.decodeFromJsonElement<CustomCycleConfig>(el))
                    }.getOrNull()
                }
                val workType = OlympiadHelpers.normalizeWorkType(p["workType"]?.jsonPrimitive?.contentOrNull)
                val hasSubkind = p.containsKey("physicsSubkind")
                val physicsSubkind = if (hasSubkind) {
                    OlympiadHelpers.normalizePhysicsSubkind(p["physicsSubkind"]?.jsonPrimitive?.contentOrNull)
                } else null
                val perProblemEnabled = p["perProblemEnabled"]?.jsonPrimitive?.booleanOrNull
                val modes = state.modes.map { m ->
                    if (m.id == targetId) {
                        m.copy(
                            name = name ?: m.name,
                            icon = icon ?: m.icon,
                            defaultTimerKind = timerKind ?: m.defaultTimerKind,
                            defaultDurationMinutes = mins ?: m.defaultDurationMinutes,
                            defaultProtocol = defaultProtocol ?: m.defaultProtocol,
                            customCycle = customCycle ?: m.customCycle,
                            workType = workType ?: m.workType,
                            physicsSubkind = if (hasSubkind) physicsSubkind else m.physicsSubkind,
                            perProblemEnabled = perProblemEnabled ?: m.perProblemEnabled,
                            updatedAt = mutation.timestamp,
                        )
                    } else {
                        m
                    }
                }
                state.copy(modes = modes, updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
            }

            "mode:reorder" -> {
                val orderedIds = p["orderedIds"]?.jsonArray?.mapNotNull { it.jsonPrimitive.contentOrNull } ?: emptyList()
                val orderMap = orderedIds.withIndex().associate { it.value to it.index }
                val modes = state.modes
                    .map { m ->
                        m.copy(
                            order = orderMap[m.id] ?: (m.order + 1000),
                            updatedAt = mutation.timestamp,
                        )
                    }
                    .sortedBy { it.order }
                    .mapIndexed { idx, m -> m.copy(order = idx) }
                state.copy(modes = modes, updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
            }

            "mode:delete" -> {
                val targetId = p["id"]?.jsonPrimitive?.contentOrNull ?: ""
                val modes = state.modes
                    .filterNot { it.id == targetId }
                    .mapIndexed { idx, m -> m.copy(order = idx) }
                state.copy(modes = modes, updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
            }

            "session:start" -> {
                val sessEl = p["session"] ?: return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                val session = AppJson.decodeFromJsonElement<ActiveSession>(sessEl)
                state.copy(activeSession = session, updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
            }

            "session:startStandaloneBreak" -> {
                val rawDur = p["durationSec"]?.jsonPrimitive?.intOrNull ?: 600
                val clampedDurationSec = rawDur.coerceIn(60, 7200)
                val startedAt = p["startedAt"]?.jsonPrimitive?.contentOrNull?.ifBlank { null } ?: mutation.timestamp
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull?.trim()?.ifEmpty { null }
                    ?: "break-${mutation.id}"
                val requestedModeId = p["modeId"]?.jsonPrimitive?.contentOrNull?.ifBlank { null }
                val matchedMode = requestedModeId?.let { id -> state.modes.find { it.id == id } }
                state.copy(
                    activeSession = ActiveSession(
                        id = sessionId,
                        modeId = matchedMode?.id ?: "standalone-break",
                        modeName = "Свободный отдых",
                        modeIcon = matchedMode?.icon ?: "clock",
                        timerKind = "timer",
                        targetDurationSec = clampedDurationSec,
                        status = "running",
                        startedAt = startedAt,
                        lastResumedAt = startedAt,
                        accumulatedElapsedSec = 0,
                        resistedDistractions = 0,
                        snoozedDistractions = 0,
                        protocol = "stopwatch",
                        phase = "break",
                        roundIndex = 0,
                        totalRounds = 0,
                        phaseTargetSec = clampedDurationSec,
                        phaseStartedAt = startedAt,
                        phaseAccumulatedSec = 0,
                        completedFocusRounds = 0,
                        overtimeAddedSec = 0,
                        lastSavedRoundSessionId = null,
                        isStandaloneBreak = true,
                    ),
                    updatedAt = nextUpdatedAt,
                    appliedMutationIds = nextIds,
                ) to true
            }

            "session:pause" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val elapsedSec = maxOf(0, p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0)
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val phase = StudyCycles.resolveSessionPhase(active)
                    val nextActive = if (phase == "break") {
                        active.copy(
                            status = "paused",
                            phaseAccumulatedSec = maxOf(active.phaseAccumulatedSec ?: 0, elapsedSec),
                            phaseStartedAt = null,
                            lastResumedAt = null,
                        )
                    } else {
                        active.copy(
                            status = "paused",
                            accumulatedElapsedSec = maxOf(active.accumulatedElapsedSec, elapsedSec),
                            phaseAccumulatedSec = maxOf(active.phaseAccumulatedSec ?: 0, elapsedSec),
                            lastResumedAt = null,
                            phaseStartedAt = null,
                        )
                    }
                    state.copy(
                        activeSession = nextActive,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:resume" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val resumedAt = p["resumedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    state.copy(
                        activeSession = active.copy(
                            status = "running",
                            lastResumedAt = resumedAt,
                            phaseStartedAt = resumedAt,
                        ),
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:finish" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else if (active.isStandaloneBreak == true) {
                    state.copy(
                        activeSession = null,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                } else {
                    val phase = StudyCycles.resolveSessionPhase(active)
                    val recordId = resolveRoundRecordId(active)
                    val note = normalizeSessionNote(p["note"]?.jsonPrimitive?.contentOrNull)
                    val focusQuality = normalizeFocusQuality(p["focusQuality"]?.jsonPrimitive?.intOrNull)

                    if (phase != "focus") {
                        val existing = state.sessions.find { it.id == recordId }
                        val sessions = if (existing != null && (note != null || focusQuality != null)) {
                            upsertSessionRecord(
                                state.sessions,
                                existing.copy(
                                    note = note ?: existing.note,
                                    focusQuality = focusQuality ?: existing.focusQuality,
                                ),
                            )
                        } else {
                            state.sessions
                        }
                        return state.copy(
                            activeSession = null,
                            sessions = sessions,
                            updatedAt = nextUpdatedAt,
                            appliedMutationIds = nextIds,
                        ) to true
                    }

                    val endedAt = p["endedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val rawElapsed = maxOf(0, p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0)
                    val requestedStatus = p["status"]?.jsonPrimitive?.contentOrNull ?: "completed"
                    val hadBroken = (p["hadBrokenDistraction"]?.jsonPrimitive?.booleanOrNull == true) || requestedStatus == "broken"
                    val existing = state.sessions.find { it.id == recordId }
                    val finalElapsedSec = if (existing != null) maxOf(existing.elapsedSec, rawElapsed) else rawElapsed
                    val finalStatus = if (existing?.status == "completed" && requestedStatus == "completed_early") {
                        "completed"
                    } else {
                        requestedStatus
                    }

                    val completed = buildRoundSessionRecord(
                        active = active,
                        recordId = recordId,
                        existing = existing,
                        elapsedSec = finalElapsedSec,
                        endedAt = endedAt,
                        status = finalStatus,
                        hadBrokenDistraction = hadBroken,
                        note = note,
                        focusQuality = focusQuality,
                        modes = state.modes,
                    )
                    val sessions = upsertSessionRecord(state.sessions, completed)
                    state.copy(
                        activeSession = null,
                        sessions = sessions,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:focusComplete" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId || StudyCycles.resolveSessionPhase(active) != "focus") {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val roundIndex = maxOf(1, active.roundIndex ?: 1)
                    val protocol = StudyCycles.resolveSessionProtocol(active)
                    val elapsedSec = maxOf(0, p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0)
                    val endedAt = p["endedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val recordId = resolveRoundRecordId(active)
                    val existing = state.sessions.find { it.id == recordId }
                    val alreadyExists = existing != null
                    val finalElapsedSec = if (existing != null) maxOf(existing.elapsedSec, elapsedSec) else elapsedSec
                    val note = normalizeSessionNote(p["note"]?.jsonPrimitive?.contentOrNull)
                    val focusQuality = normalizeFocusQuality(p["focusQuality"]?.jsonPrimitive?.intOrNull)

                    var savedRecordId = active.lastSavedRoundSessionId
                    val sessions = if (finalElapsedSec >= 60 || active.timerKind == "timer") {
                        val completed = buildRoundSessionRecord(
                            active = active,
                            recordId = recordId,
                            existing = existing,
                            elapsedSec = finalElapsedSec,
                            endedAt = endedAt,
                            status = "completed",
                            hadBrokenDistraction = false,
                            note = note,
                            focusQuality = focusQuality,
                            modes = state.modes,
                        )
                        savedRecordId = recordId
                        upsertSessionRecord(state.sessions, completed)
                    } else {
                        state.sessions
                    }

                    val requestedBreakSec = p["breakDurationSec"]?.jsonPrimitive?.intOrNull
                    val breakSec = resolveBreakDurationSec(active, roundIndex, finalElapsedSec, requestedBreakSec)

                    val startBreakNow = p["startBreakImmediately"]?.jsonPrimitive?.booleanOrNull == true
                    val completedRounds = (active.completedFocusRounds ?: 0) + if (alreadyExists) 0 else 1

                    state.copy(
                        activeSession = active.copy(
                            protocol = protocol,
                            phase = if (startBreakNow) "break" else "awaiting_break",
                            status = if (startBreakNow) "running" else "paused",
                            roundIndex = roundIndex,
                            accumulatedElapsedSec = finalElapsedSec,
                            phaseTargetSec = breakSec,
                            phaseAccumulatedSec = 0,
                            phaseStartedAt = if (startBreakNow) endedAt else null,
                            lastResumedAt = if (startBreakNow) endedAt else null,
                            completedFocusRounds = completedRounds,
                            overtimeAddedSec = active.overtimeAddedSec ?: 0,
                            lastSavedRoundSessionId = savedRecordId,
                        ),
                        sessions = sessions,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:extendFocus" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val extraSec = (p["extraSec"]?.jsonPrimitive?.intOrNull ?: 300).coerceIn(60, 3600)
                    val extendedAt = p["extendedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val nextOvertime = maxOf(0, active.overtimeAddedSec ?: 0) + extraSec
                    val phase = StudyCycles.resolveSessionPhase(active)
                    val nextActive = when {
                        phase == "awaiting_break" -> {
                            val baseSec = maxOf(active.accumulatedElapsedSec, active.targetDurationSec ?: 0)
                            val nextTarget = minOf(480 * 60, baseSec + extraSec)
                            val fallbackRecordId = getRoundRecordId(active)
                            val savedId = active.lastSavedRoundSessionId
                                ?: if (state.sessions.any { it.id == fallbackRecordId }) fallbackRecordId else null
                            active.copy(
                                phase = "focus",
                                status = "running",
                                timerKind = "timer",
                                targetDurationSec = nextTarget,
                                phaseTargetSec = nextTarget,
                                accumulatedElapsedSec = baseSec,
                                phaseAccumulatedSec = baseSec,
                                lastResumedAt = extendedAt,
                                phaseStartedAt = extendedAt,
                                overtimeAddedSec = nextOvertime,
                                lastSavedRoundSessionId = savedId,
                            )
                        }
                        phase == "focus" && active.targetDurationSec != null -> {
                            val nextTarget = minOf(480 * 60, active.targetDurationSec + extraSec)
                            active.copy(
                                targetDurationSec = nextTarget,
                                phaseTargetSec = nextTarget,
                                overtimeAddedSec = nextOvertime,
                            )
                        }
                        else -> active
                    }
                    state.copy(
                        activeSession = nextActive,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:finishFocusToBreak" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId || StudyCycles.resolveSessionPhase(active) != "focus") {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val roundIndex = maxOf(1, active.roundIndex ?: 1)
                    val protocol = StudyCycles.resolveSessionProtocol(active)
                    val recordId = resolveRoundRecordId(active)
                    val existing = state.sessions.find { it.id == recordId }
                    val alreadyExists = existing != null
                    val rawElapsed = maxOf(0, p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0)
                    val finalElapsedSec = if (existing != null) maxOf(existing.elapsedSec, rawElapsed) else rawElapsed
                    val endedAt = p["endedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val note = normalizeSessionNote(p["note"]?.jsonPrimitive?.contentOrNull)
                    val focusQuality = normalizeFocusQuality(p["focusQuality"]?.jsonPrimitive?.intOrNull)

                    val baseTarget = active.targetDurationSec?.let { maxOf(0, it - maxOf(0, active.overtimeAddedSec ?: 0)) }
                    val status = if (existing != null || (baseTarget != null && finalElapsedSec >= baseTarget)) {
                        "completed"
                    } else {
                        "completed_early"
                    }

                    var savedRecordId = active.lastSavedRoundSessionId
                    val sessions = if (existing != null || finalElapsedSec >= 60) {
                        val completed = buildRoundSessionRecord(
                            active = active,
                            recordId = recordId,
                            existing = existing,
                            elapsedSec = finalElapsedSec,
                            endedAt = endedAt,
                            status = status,
                            hadBrokenDistraction = false,
                            note = note,
                            focusQuality = focusQuality,
                            modes = state.modes,
                        )
                        savedRecordId = recordId
                        upsertSessionRecord(state.sessions, completed)
                    } else {
                        state.sessions
                    }

                    val requestedBreakSec = p["breakDurationSec"]?.jsonPrimitive?.intOrNull
                    val breakSec = resolveBreakDurationSec(active, roundIndex, finalElapsedSec, requestedBreakSec)
                    val completedRounds = (active.completedFocusRounds ?: 0) + if (alreadyExists) 0 else 1

                    state.copy(
                        activeSession = active.copy(
                            protocol = protocol,
                            phase = "break",
                            status = "running",
                            roundIndex = roundIndex,
                            accumulatedElapsedSec = finalElapsedSec,
                            phaseTargetSec = breakSec,
                            phaseAccumulatedSec = 0,
                            phaseStartedAt = endedAt,
                            lastResumedAt = endedAt,
                            completedFocusRounds = completedRounds,
                            lastSavedRoundSessionId = savedRecordId,
                        ),
                        sessions = sessions,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:startBreak" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val startedAt = p["startedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val breakSec = (p["breakDurationSec"]?.jsonPrimitive?.intOrNull ?: active.phaseTargetSec ?: 300)
                        .coerceIn(60, 90 * 60)
                    state.copy(
                        activeSession = active.copy(
                            phase = "break",
                            status = "running",
                            phaseTargetSec = breakSec,
                            phaseAccumulatedSec = 0,
                            phaseStartedAt = startedAt,
                            lastResumedAt = startedAt,
                        ),
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:breakComplete" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId || StudyCycles.resolveSessionPhase(active) != "break") {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else if (active.isStandaloneBreak == true) {
                    state.copy(
                        activeSession = null,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                } else {
                    state.copy(
                        activeSession = active.copy(
                            phase = "awaiting_next_focus",
                            status = "paused",
                            phaseAccumulatedSec = active.phaseTargetSec ?: active.phaseAccumulatedSec ?: 0,
                            phaseStartedAt = null,
                            lastResumedAt = null,
                        ),
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:skipBreak" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else if (active.isStandaloneBreak == true) {
                    state.copy(
                        activeSession = null,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                } else if (StudyCycles.resolveSessionPhase(active) != "break") {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    state.copy(
                        activeSession = active.copy(
                            phase = "awaiting_next_focus",
                            status = "paused",
                            phaseAccumulatedSec = active.phaseTargetSec ?: active.phaseAccumulatedSec ?: 0,
                            phaseStartedAt = null,
                            lastResumedAt = null,
                        ),
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:updateNote" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull ?: ""
                val existingIdx = state.sessions.indexOfFirst { it.id == sessionId }
                if (existingIdx < 0) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val existing = state.sessions[existingIdx]
                    val nextNote = normalizeSessionNote(p["note"]?.jsonPrimitive?.contentOrNull)
                    val nextQuality = normalizeFocusQuality(p["focusQuality"]?.jsonPrimitive?.intOrNull)
                    val nextSessions = state.sessions.toMutableList()
                    nextSessions[existingIdx] = existing.copy(
                        note = nextNote,
                        focusQuality = nextQuality ?: existing.focusQuality,
                    )
                    state.copy(
                        sessions = nextSessions,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:updateReview" ->
                OlympiadReducer.applySessionUpdateReview(state, p, mutation.timestamp, nextUpdatedAt, nextIds)

            "resolveQueue:add" ->
                OlympiadReducer.applyResolveQueueAdd(state, p, mutation.timestamp, nextUpdatedAt, nextIds)

            "resolveQueue:attempt" ->
                OlympiadReducer.applyResolveQueueAttempt(state, p, mutation.timestamp, nextUpdatedAt, nextIds)

            "resolveQueue:delete" ->
                OlympiadReducer.applyResolveQueueDelete(state, p, nextUpdatedAt, nextIds)

            "session:extendBreak" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val extraSec = (p["extraSec"]?.jsonPrimitive?.intOrNull ?: 300).coerceIn(60, 3600)
                    val extendedAt = p["extendedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val phase = StudyCycles.resolveSessionPhase(active)
                    val nextActive = when (phase) {
                        "awaiting_next_focus" -> {
                            val baseSec = active.phaseTargetSec ?: active.phaseAccumulatedSec ?: 0
                            active.copy(
                                phase = "break",
                                status = "running",
                                phaseTargetSec = baseSec + extraSec,
                                phaseAccumulatedSec = baseSec,
                                phaseStartedAt = extendedAt,
                                lastResumedAt = extendedAt,
                            )
                        }
                        "break" -> active.copy(
                            phaseTargetSec = (active.phaseTargetSec ?: 300) + extraSec,
                        )
                        else -> active
                    }
                    state.copy(
                        activeSession = nextActive,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:startNextRound" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val startedAt = p["startedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val protocol = StudyCycles.resolveSessionProtocol(active)
                    val cfg = StudyCycles.resolveCycleConfig(protocol, active.customCycle)
                    val nextFocusSec = cfg?.let { it.focusMin * 60 }
                    val nextGoal = if (p.containsKey("cycleGoal")) {
                        normalizeCycleGoal(p["cycleGoal"]?.jsonPrimitive?.contentOrNull)
                    } else {
                        active.cycleGoal
                    }
                    val nextRound = maxOf(1, active.roundIndex ?: 1) + 1
                    state.copy(
                        activeSession = active.copy(
                            protocol = protocol,
                            phase = "focus",
                            status = "running",
                            roundIndex = nextRound,
                            timerKind = if (nextFocusSec != null) "timer" else "stopwatch",
                            targetDurationSec = nextFocusSec,
                            phaseTargetSec = nextFocusSec,
                            startedAt = startedAt,
                            lastResumedAt = startedAt,
                            phaseStartedAt = startedAt,
                            accumulatedElapsedSec = 0,
                            phaseAccumulatedSec = 0,
                            resistedDistractions = 0,
                            snoozedDistractions = 0,
                            cycleGoal = nextGoal,
                            overtimeAddedSec = 0,
                            lastSavedRoundSessionId = null,
                        ),
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "session:cancel" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else if (active.isStandaloneBreak == true) {
                    state.copy(
                        activeSession = null,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                } else if (StudyCycles.resolveSessionPhase(active) != "focus") {
                    state.copy(
                        activeSession = null,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                } else {
                    val endedAt = p["endedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val elapsedSec = maxOf(0, p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0)
                    val recordId = resolveRoundRecordId(active)
                    val alreadyRecorded = state.sessions.any { it.id == recordId }
                    val cancelled = FocusSession(
                        id = recordId,
                        modeId = active.modeId,
                        modeName = active.modeName,
                        modeIcon = active.modeIcon,
                        timerKind = active.timerKind,
                        targetDurationSec = active.targetDurationSec,
                        elapsedSec = elapsedSec,
                        status = "cancelled",
                        startedAt = active.startedAt,
                        endedAt = endedAt,
                        resistedDistractions = active.resistedDistractions,
                        snoozedDistractions = active.snoozedDistractions,
                        hadBrokenDistraction = false,
                        protocol = StudyCycles.resolveSessionProtocol(active),
                    )
                    val sessions = if (alreadyRecorded) {
                        state.sessions
                    } else {
                        (listOf(cancelled) + state.sessions).take(MAX_STORED_SESSIONS)
                    }
                    state.copy(
                        activeSession = null,
                        sessions = sessions,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "distraction:log" -> {
                val evtEl = p["event"] ?: return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                val evt = AppJson.decodeFromJsonElement<DistractionEvent>(evtEl)
                val alreadyExists = state.distractionEvents.any { it.id == evt.id }
                val events = if (alreadyExists) {
                    state.distractionEvents
                } else {
                    (listOf(evt) + state.distractionEvents).take(MAX_STORED_EVENTS)
                }
                val active = state.activeSession
                val nextActive = if (!alreadyExists && active != null && active.id == evt.sessionId) {
                    active.copy(
                        resistedDistractions = active.resistedDistractions + if (evt.action == "resisted") 1 else 0,
                        snoozedDistractions = active.snoozedDistractions + if (evt.action == "snoozed") 1 else 0,
                    )
                } else {
                    active
                }
                state.copy(
                    activeSession = nextActive,
                    distractionEvents = events,
                    updatedAt = nextUpdatedAt,
                    appliedMutationIds = nextIds,
                ) to true
            }

            "settings:update" -> {
                val cur = normalizeSyncedSettings(state.settings, state.updatedAt)
                val rulesEl = p["distractionRules"]?.jsonArray
                val rules = rulesEl?.map { AppJson.decodeFromJsonElement<DistractionRule>(it.jsonObject) }
                    ?: cur.distractionRules
                val ideasEl = p["customBreakIdeas"]?.jsonArray
                val ideas = ideasEl?.mapNotNull { it.jsonPrimitive.contentOrNull } ?: cur.customBreakIdeas
                val merged = cur.copy(
                    themeId = p["themeId"]?.jsonPrimitive?.contentOrNull ?: cur.themeId,
                    colorScheme = p["colorScheme"]?.jsonPrimitive?.contentOrNull ?: cur.colorScheme,
                    dailyGoalMinutes = p["dailyGoalMinutes"]?.jsonPrimitive?.intOrNull ?: cur.dailyGoalMinutes,
                    dailyFatigueMinutes = p["dailyFatigueMinutes"]?.jsonPrimitive?.intOrNull ?: cur.dailyFatigueMinutes,
                    ambientSound = p["ambientSound"]?.jsonPrimitive?.contentOrNull ?: cur.ambientSound,
                    ambientVolume = p["ambientVolume"]?.jsonPrimitive?.doubleOrNull ?: cur.ambientVolume,
                    antiDistractionEnabled = p["antiDistractionEnabled"]?.jsonPrimitive?.booleanOrNull
                        ?: cur.antiDistractionEnabled,
                    snoozeMinutes = p["snoozeMinutes"]?.jsonPrimitive?.intOrNull ?: cur.snoozeMinutes,
                    minimizeOnReturn = p["minimizeOnReturn"]?.jsonPrimitive?.booleanOrNull
                        ?: cur.minimizeOnReturn,
                    distractionRules = rules,
                    customBreakIdeas = ideas,
                    updatedAt = p["updatedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp,
                )
                val updated = normalizeSyncedSettings(merged, mutation.timestamp)
                state.copy(settings = updated, updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
            }

            "sound:add" -> {
                val soundEl = p["sound"] ?: return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                val candidate = runCatching { AppJson.decodeFromJsonElement<CustomSoundTrack>(soundEl) }.getOrNull()
                if (candidate == null || !isValidCustomSoundId(candidate.id)) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    val normalizedItem = candidate.copy(
                        name = normalizeCustomSoundName(candidate.name, candidate.fileName.substringBeforeLast('.')),
                        fileName = candidate.fileName.trim().take(140),
                        mimeType = candidate.mimeType.ifBlank { "audio/mpeg" },
                        sizeBytes = maxOf(1L, candidate.sizeBytes),
                        createdAt = candidate.createdAt.ifBlank { mutation.timestamp },
                    )
                    val nextSounds = (listOf(normalizedItem) + state.customSounds.filterNot { it.id == normalizedItem.id })
                        .take(MAX_CUSTOM_SOUNDS)
                    state.copy(
                        customSounds = nextSounds,
                        updatedAt = nextUpdatedAt,
                        appliedMutationIds = nextIds,
                    ) to true
                }
            }

            "sound:rename" -> {
                val targetId = p["id"]?.jsonPrimitive?.contentOrNull ?: ""
                val newName = p["name"]?.jsonPrimitive?.contentOrNull
                val nextSounds = state.customSounds.map { s ->
                    if (s.id == targetId) s.copy(name = normalizeCustomSoundName(newName, s.name)) else s
                }
                state.copy(
                    customSounds = nextSounds,
                    updatedAt = nextUpdatedAt,
                    appliedMutationIds = nextIds,
                ) to true
            }

            "sound:delete" -> {
                val targetId = p["id"]?.jsonPrimitive?.contentOrNull ?: ""
                val nextSounds = state.customSounds.filterNot { it.id == targetId }
                val activeCustomId = extractCustomSoundId(state.settings.ambientSound)
                val nextSettings = if (activeCustomId == targetId) {
                    state.settings.copy(ambientSound = "off", updatedAt = mutation.timestamp)
                } else {
                    state.settings
                }
                state.copy(
                    customSounds = nextSounds,
                    settings = nextSettings,
                    updatedAt = nextUpdatedAt,
                    appliedMutationIds = nextIds,
                ) to true
            }

            "screenTime:sync" -> {
                val snapEl = p["snapshot"]
                val decoded = snapEl?.let {
                    runCatching { AppJson.decodeFromJsonElement<MobileScreenTimeSnapshot>(it) }.getOrNull()
                }
                val snapshot = normalizeMobileScreenTime(decoded)
                val existing = normalizeMobileScreenTime(state.mobileScreenTime)
                val nextSnap = if (snapshot != null && (existing == null || snapshot.updatedAt >= existing.updatedAt)) {
                    snapshot
                } else {
                    existing
                }
                state.copy(
                    mobileScreenTime = nextSnap,
                    updatedAt = nextUpdatedAt,
                    appliedMutationIds = nextIds,
                ) to true
            }

            else -> state to false
        }
    }

    fun applyMutations(initialState: SyncState, mutations: List<SyncMutation>): Pair<SyncState, List<String>> {
        var current = initialState
        val appliedIds = mutableListOf<String>()
        for (mutation in mutations) {
            val (nextState, applied) = applyMutation(current, mutation)
            current = nextState
            if (applied) {
                appliedIds.add(mutation.id)
            }
        }
        return current to appliedIds
    }

    fun reconcileRemoteState(
        currentState: SyncState,
        pendingMutations: List<SyncMutation>,
        remoteState: PublicSyncState,
        acknowledgedIds: List<String> = emptyList(),
    ): Pair<SyncState, List<SyncMutation>> {
        val ackSet = acknowledgedIds.toSet()
        val remainingPending = pendingMutations.filterNot { ackSet.contains(it.id) }
        val pendingIdSet = remainingPending.map { it.id }.toSet()
        val baseSyncState = remoteState.toSyncState(
            appliedMutationIds = currentState.appliedMutationIds.filterNot { pendingIdSet.contains(it) },
        )
        val (replayedState, _) = applyMutations(baseSyncState, remainingPending)
        return replayedState to remainingPending
    }
}
