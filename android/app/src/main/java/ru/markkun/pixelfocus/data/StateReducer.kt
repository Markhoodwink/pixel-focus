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
    fun computeActiveElapsedSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int {
        if (session.status != "running" || session.lastResumedAt.isNullOrBlank()) {
            return maxOf(0, session.accumulatedElapsedSec)
        }
        val resumedMs = runCatching { Instant.parse(session.lastResumedAt).toEpochMilli() }.getOrNull()
            ?: return maxOf(0, session.accumulatedElapsedSec)
        val deltaSec = maxOf(0L, (nowMs - resumedMs) / 1000L).toInt()
        return maxOf(0, maxOf(0, session.accumulatedElapsedSec) + deltaSec)
    }

    fun computeRemainingSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int? {
        if (session.timerKind != "timer" || session.targetDurationSec == null) {
            return null
        }
        val elapsed = computeActiveElapsedSec(session, nowMs)
        return maxOf(0, session.targetDurationSec - elapsed)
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
                val modes = state.modes.map { m ->
                    if (m.id == targetId) {
                        m.copy(
                            name = name ?: m.name,
                            icon = icon ?: m.icon,
                            defaultTimerKind = timerKind ?: m.defaultTimerKind,
                            defaultDurationMinutes = mins ?: m.defaultDurationMinutes,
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

            "session:pause" -> {
                val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull
                val elapsedSec = p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0
                val active = state.activeSession
                if (active == null || active.id != sessionId) {
                    state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
                } else {
                    state.copy(
                        activeSession = active.copy(
                            status = "paused",
                            accumulatedElapsedSec = maxOf(active.accumulatedElapsedSec, elapsedSec),
                            lastResumedAt = null,
                        ),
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
                        activeSession = active.copy(status = "running", lastResumedAt = resumedAt),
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
                } else {
                    val endedAt = p["endedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val elapsedSec = maxOf(0, p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0)
                    val status = p["status"]?.jsonPrimitive?.contentOrNull ?: "completed"
                    val hadBroken = (p["hadBrokenDistraction"]?.jsonPrimitive?.booleanOrNull == true) || status == "broken"
                    val note = normalizeSessionNote(p["note"]?.jsonPrimitive?.contentOrNull)
                    val alreadyRecorded = state.sessions.any { it.id == active.id }
                    val completed = FocusSession(
                        id = active.id,
                        modeId = active.modeId,
                        modeName = active.modeName,
                        modeIcon = active.modeIcon,
                        timerKind = active.timerKind,
                        targetDurationSec = active.targetDurationSec,
                        elapsedSec = elapsedSec,
                        status = status,
                        startedAt = active.startedAt,
                        endedAt = endedAt,
                        resistedDistractions = active.resistedDistractions,
                        snoozedDistractions = active.snoozedDistractions,
                        hadBrokenDistraction = hadBroken,
                        note = note,
                    )
                    val sessions = if (alreadyRecorded) {
                        state.sessions
                    } else {
                        (listOf(completed) + state.sessions).take(MAX_STORED_SESSIONS)
                    }
                    state.copy(
                        activeSession = null,
                        sessions = sessions,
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
                } else {
                    val endedAt = p["endedAt"]?.jsonPrimitive?.contentOrNull ?: mutation.timestamp
                    val elapsedSec = maxOf(0, p["elapsedSec"]?.jsonPrimitive?.intOrNull ?: 0)
                    val alreadyRecorded = state.sessions.any { it.id == active.id }
                    val cancelled = FocusSession(
                        id = active.id,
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
                val merged = cur.copy(
                    themeId = p["themeId"]?.jsonPrimitive?.contentOrNull ?: cur.themeId,
                    colorScheme = p["colorScheme"]?.jsonPrimitive?.contentOrNull ?: cur.colorScheme,
                    dailyGoalMinutes = p["dailyGoalMinutes"]?.jsonPrimitive?.intOrNull ?: cur.dailyGoalMinutes,
                    ambientSound = p["ambientSound"]?.jsonPrimitive?.contentOrNull ?: cur.ambientSound,
                    ambientVolume = p["ambientVolume"]?.jsonPrimitive?.doubleOrNull ?: cur.ambientVolume,
                    antiDistractionEnabled = p["antiDistractionEnabled"]?.jsonPrimitive?.booleanOrNull
                        ?: cur.antiDistractionEnabled,
                    snoozeMinutes = p["snoozeMinutes"]?.jsonPrimitive?.intOrNull ?: cur.snoozeMinutes,
                    minimizeOnReturn = p["minimizeOnReturn"]?.jsonPrimitive?.booleanOrNull
                        ?: cur.minimizeOnReturn,
                    distractionRules = rules,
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
