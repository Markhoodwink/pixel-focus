package ru.markkun.pixelfocus.data

import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.put

object SyncMutationFactory {
    fun modeCreate(id: String, timestamp: String, clientId: String, mode: FocusMode): SyncMutation =
        SyncMutation(
            id = id,
            timestamp = timestamp,
            clientId = clientId,
            type = "mode:create",
            payload = buildJsonObject {
                put("mode", AppJson.encodeToJsonElement(mode))
            },
        )

    fun modeUpdate(
        id: String,
        timestamp: String,
        clientId: String,
        modeId: String,
        name: String,
        icon: String,
        defaultTimerKind: String,
        defaultDurationMinutes: Int,
        defaultProtocol: String? = null,
        customCycle: CustomCycleConfig? = null,
        workType: String? = null,
        physicsSubkind: String? = null,
        perProblemEnabled: Boolean? = null,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "mode:update",
        payload = buildJsonObject {
            put("id", modeId)
            put("name", name)
            put("icon", icon)
            put("defaultTimerKind", defaultTimerKind)
            put("defaultDurationMinutes", defaultDurationMinutes)
            if (defaultProtocol != null) {
                put("defaultProtocol", defaultProtocol)
            }
            if (customCycle != null) {
                put("customCycle", AppJson.encodeToJsonElement(customCycle))
            }
            if (workType != null) {
                put("workType", workType)
            }
            if (physicsSubkind != null) {
                put("physicsSubkind", physicsSubkind)
            }
            if (perProblemEnabled != null) {
                put("perProblemEnabled", perProblemEnabled)
            }
        },
    )

    fun modeReorder(
        id: String,
        timestamp: String,
        clientId: String,
        orderedIds: List<String>,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "mode:reorder",
        payload = buildJsonObject {
            put("orderedIds", AppJson.encodeToJsonElement(orderedIds))
        },
    )

    fun modeDelete(id: String, timestamp: String, clientId: String, modeId: String): SyncMutation =
        SyncMutation(
            id = id,
            timestamp = timestamp,
            clientId = clientId,
            type = "mode:delete",
            payload = buildJsonObject {
                put("id", modeId)
            },
        )

    fun sessionStart(
        id: String,
        timestamp: String,
        clientId: String,
        session: ActiveSession,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:start",
        payload = buildJsonObject {
            put("session", AppJson.encodeToJsonElement(session))
        },
    )

    fun sessionPause(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        elapsedSec: Int,
        pausedAt: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:pause",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("elapsedSec", elapsedSec)
            put("pausedAt", pausedAt)
        },
    )

    fun sessionResume(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        resumedAt: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:resume",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("resumedAt", resumedAt)
        },
    )

    fun sessionFinish(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        endedAt: String,
        elapsedSec: Int,
        status: String,
        hadBrokenDistraction: Boolean? = null,
        note: String? = null,
        focusQuality: Int? = null,
    ): SyncMutation {
        val cleanNote = normalizeSessionNote(note)
        val cleanQuality = normalizeFocusQuality(focusQuality)
        return SyncMutation(
            id = id,
            timestamp = timestamp,
            clientId = clientId,
            type = "session:finish",
            payload = buildJsonObject {
                put("sessionId", sessionId)
                put("endedAt", endedAt)
                put("elapsedSec", elapsedSec)
                put("status", status)
                if (hadBrokenDistraction != null) {
                    put("hadBrokenDistraction", hadBrokenDistraction)
                }
                if (cleanNote != null) {
                    put("note", cleanNote)
                }
                if (cleanQuality != null) {
                    put("focusQuality", cleanQuality)
                }
            },
        )
    }

    fun sessionFocusComplete(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        endedAt: String,
        elapsedSec: Int,
        startBreakImmediately: Boolean? = null,
        breakDurationSec: Int? = null,
        note: String? = null,
        focusQuality: Int? = null,
    ): SyncMutation {
        val cleanNote = normalizeSessionNote(note)
        val cleanQuality = normalizeFocusQuality(focusQuality)
        return SyncMutation(
            id = id,
            timestamp = timestamp,
            clientId = clientId,
            type = "session:focusComplete",
            payload = buildJsonObject {
                put("sessionId", sessionId)
                put("endedAt", endedAt)
                put("elapsedSec", elapsedSec)
                if (startBreakImmediately != null) {
                    put("startBreakImmediately", startBreakImmediately)
                }
                if (breakDurationSec != null) {
                    put("breakDurationSec", breakDurationSec)
                }
                if (cleanNote != null) {
                    put("note", cleanNote)
                }
                if (cleanQuality != null) {
                    put("focusQuality", cleanQuality)
                }
            },
        )
    }

    fun sessionExtendFocus(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        extraSec: Int? = null,
        extendedAt: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:extendFocus",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            if (extraSec != null) {
                put("extraSec", extraSec)
            }
            put("extendedAt", extendedAt)
        },
    )

    fun sessionFinishFocusToBreak(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        endedAt: String,
        elapsedSec: Int,
        breakDurationSec: Int? = null,
        note: String? = null,
        focusQuality: Int? = null,
    ): SyncMutation {
        val cleanNote = normalizeSessionNote(note)
        val cleanQuality = normalizeFocusQuality(focusQuality)
        return SyncMutation(
            id = id,
            timestamp = timestamp,
            clientId = clientId,
            type = "session:finishFocusToBreak",
            payload = buildJsonObject {
                put("sessionId", sessionId)
                put("endedAt", endedAt)
                put("elapsedSec", elapsedSec)
                if (breakDurationSec != null) {
                    put("breakDurationSec", breakDurationSec)
                }
                if (cleanNote != null) {
                    put("note", cleanNote)
                }
                if (cleanQuality != null) {
                    put("focusQuality", cleanQuality)
                }
            },
        )
    }

    fun sessionStartBreak(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        startedAt: String,
        breakDurationSec: Int? = null,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:startBreak",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("startedAt", startedAt)
            if (breakDurationSec != null) {
                put("breakDurationSec", breakDurationSec)
            }
        },
    )

    fun sessionStartStandaloneBreak(
        id: String,
        timestamp: String,
        clientId: String,
        durationSec: Int,
        modeId: String? = null,
        sessionId: String? = null,
        startedAt: String = timestamp,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:startStandaloneBreak",
        payload = buildJsonObject {
            put("durationSec", durationSec)
            put("startedAt", startedAt)
            if (modeId != null) {
                put("modeId", modeId)
            }
            if (sessionId != null) {
                put("sessionId", sessionId)
            }
        },
    )

    fun sessionSkipBreak(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        endedAt: String = timestamp,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:skipBreak",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("endedAt", endedAt)
        },
    )

    fun sessionUpdateNote(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        note: String,
        focusQuality: Int? = null,
    ): SyncMutation {
        val cleanQuality = normalizeFocusQuality(focusQuality)
        return SyncMutation(
            id = id,
            timestamp = timestamp,
            clientId = clientId,
            type = "session:updateNote",
            payload = buildJsonObject {
                put("sessionId", sessionId)
                put("note", note.trim().take(MAX_SESSION_NOTE_LENGTH))
                if (cleanQuality != null) {
                    put("focusQuality", cleanQuality)
                }
            },
        )
    }

    fun sessionBreakComplete(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        endedAt: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:breakComplete",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("endedAt", endedAt)
        },
    )

    fun sessionExtendBreak(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        extraSec: Int? = null,
        extendedAt: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:extendBreak",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            if (extraSec != null) {
                put("extraSec", extraSec)
            }
            put("extendedAt", extendedAt)
        },
    )

    fun sessionStartNextRound(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        startedAt: String,
        cycleGoal: String? = null,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:startNextRound",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("startedAt", startedAt)
            if (cycleGoal != null) {
                put("cycleGoal", normalizeCycleGoal(cycleGoal) ?: "")
            }
        },
    )

    fun sessionCancel(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        endedAt: String,
        elapsedSec: Int,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:cancel",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("endedAt", endedAt)
            put("elapsedSec", elapsedSec)
        },
    )

    fun distractionLog(
        id: String,
        timestamp: String,
        clientId: String,
        event: DistractionEvent,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "distraction:log",
        payload = buildJsonObject {
            put("event", AppJson.encodeToJsonElement(event))
        },
    )

    fun settingsUpdate(
        id: String,
        timestamp: String,
        clientId: String,
        updatedAt: String,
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
        distractionRules: List<DistractionRule>? = null,
        customBreakIdeas: List<String>? = null,
        dailyWrapUpEnabled: Boolean? = null,
        dailyWrapUpTime: String? = null,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "settings:update",
        payload = buildJsonObject {
            put("updatedAt", JsonPrimitive(updatedAt))
            if (themeId != null) put("themeId", themeId)
            if (colorScheme != null) put("colorScheme", colorScheme)
            if (dailyGoalMinutes != null) put("dailyGoalMinutes", dailyGoalMinutes)
            if (weekdayGoalMin != null) put("weekdayGoalMin", weekdayGoalMin)
            if (weekendGoalMin != null) put("weekendGoalMin", weekendGoalMin)
            if (dailyFatigueMinutes != null) put("dailyFatigueMinutes", dailyFatigueMinutes)
            if (ambientSound != null) put("ambientSound", ambientSound)
            if (ambientVolume != null) put("ambientVolume", ambientVolume)
            if (antiDistractionEnabled != null) put("antiDistractionEnabled", antiDistractionEnabled)
            if (snoozeMinutes != null) put("snoozeMinutes", snoozeMinutes)
            if (minimizeOnReturn != null) put("minimizeOnReturn", minimizeOnReturn)
            if (shieldStartGraceSec != null) put("shieldStartGraceSec", shieldStartGraceSec)
            if (musicWhitelistPatterns != null) {
                put(
                    "musicWhitelistPatterns",
                    AppJson.encodeToJsonElement(normalizeMusicWhitelistPatterns(musicWhitelistPatterns)),
                )
            }
            if (messengerSnoozeLimitPerBlock != null) {
                put("messengerSnoozeLimitPerBlock", messengerSnoozeLimitPerBlock)
            }
            if (distractionRules != null) {
                put("distractionRules", AppJson.encodeToJsonElement(distractionRules))
            }
            if (customBreakIdeas != null) {
                put("customBreakIdeas", AppJson.encodeToJsonElement(normalizeCustomBreakIdeas(customBreakIdeas)))
            }
            if (dailyWrapUpEnabled != null) {
                put("dailyWrapUpEnabled", dailyWrapUpEnabled)
            }
            if (dailyWrapUpTime != null) {
                put("dailyWrapUpTime", DailyWrapUpHelpers.normalizeTime(dailyWrapUpTime))
            }
        },
    )

    fun exportMarkTimestamp(
        id: String,
        timestamp: String,
        clientId: String,
        kind: String,
        exportedAt: String = timestamp,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "export:markTimestamp",
        payload = buildJsonObject {
            put("kind", kind)
            put("exportedAt", exportedAt)
        },
    )

    fun soundAdd(
        id: String,
        timestamp: String,
        clientId: String,
        sound: CustomSoundTrack,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "sound:add",
        payload = buildJsonObject {
            put("sound", AppJson.encodeToJsonElement(sound))
        },
    )

    fun soundRename(
        id: String,
        timestamp: String,
        clientId: String,
        soundId: String,
        name: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "sound:rename",
        payload = buildJsonObject {
            put("id", soundId)
            put("name", name)
        },
    )

    fun soundDelete(
        id: String,
        timestamp: String,
        clientId: String,
        soundId: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "sound:delete",
        payload = buildJsonObject {
            put("id", soundId)
        },
    )

    fun encodeWsAuth(token: String): String =
        AppJson.encodeToString(
            buildJsonObject {
                put("type", "auth")
                put("token", token)
            },
        )

    fun encodeWsPing(ts: Long): String =
        AppJson.encodeToString(
            buildJsonObject {
                put("type", "ping")
                put("ts", ts)
            },
        )
}
