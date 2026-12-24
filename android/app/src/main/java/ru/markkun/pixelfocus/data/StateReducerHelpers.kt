package ru.markkun.pixelfocus.data

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

object StateReducerHelpers {
    fun applySettingsUpdate(
        state: SyncState,
        p: JsonObject,
        timestamp: String,
        nextUpdatedAt: String,
        nextIds: List<String>,
    ): Pair<SyncState, Boolean> {
        val cur = normalizeSyncedSettings(state.settings, state.updatedAt)
        val rulesEl = p["distractionRules"]?.jsonArray
        val rules = rulesEl?.map { AppJson.decodeFromJsonElement<DistractionRule>(it.jsonObject) }
            ?: cur.distractionRules
        val ideasEl = p["customBreakIdeas"]?.jsonArray
        val ideas = ideasEl?.mapNotNull { it.jsonPrimitive.contentOrNull } ?: cur.customBreakIdeas
        val musicEl = p["musicWhitelistPatterns"]?.jsonArray
        val musicPatterns = musicEl?.mapNotNull { it.jsonPrimitive.contentOrNull }
            ?: cur.musicWhitelistPatterns

        val rawDaily = p["dailyGoalMinutes"]?.jsonPrimitive?.intOrNull
        val rawWeekday = p["weekdayGoalMin"]?.jsonPrimitive?.intOrNull
        val dailyGoal = rawDaily ?: rawWeekday ?: cur.dailyGoalMinutes
        val weekdayGoal = rawWeekday ?: rawDaily ?: cur.weekdayGoalMin

        val merged = cur.copy(
            themeId = p["themeId"]?.jsonPrimitive?.contentOrNull ?: cur.themeId,
            colorScheme = p["colorScheme"]?.jsonPrimitive?.contentOrNull ?: cur.colorScheme,
            dailyGoalMinutes = dailyGoal,
            weekdayGoalMin = weekdayGoal,
            weekendGoalMin = p["weekendGoalMin"]?.jsonPrimitive?.intOrNull ?: cur.weekendGoalMin,
            dailyFatigueMinutes = p["dailyFatigueMinutes"]?.jsonPrimitive?.intOrNull ?: cur.dailyFatigueMinutes,
            ambientSound = p["ambientSound"]?.jsonPrimitive?.contentOrNull ?: cur.ambientSound,
            ambientVolume = p["ambientVolume"]?.jsonPrimitive?.doubleOrNull ?: cur.ambientVolume,
            antiDistractionEnabled = p["antiDistractionEnabled"]?.jsonPrimitive?.booleanOrNull
                ?: cur.antiDistractionEnabled,
            snoozeMinutes = p["snoozeMinutes"]?.jsonPrimitive?.intOrNull ?: cur.snoozeMinutes,
            minimizeOnReturn = p["minimizeOnReturn"]?.jsonPrimitive?.booleanOrNull
                ?: cur.minimizeOnReturn,
            shieldStartGraceSec = p["shieldStartGraceSec"]?.jsonPrimitive?.intOrNull ?: cur.shieldStartGraceSec,
            musicWhitelistPatterns = musicPatterns,
            messengerSnoozeLimitPerBlock = p["messengerSnoozeLimitPerBlock"]?.jsonPrimitive?.intOrNull
                ?: cur.messengerSnoozeLimitPerBlock,
            distractionRules = rules,
            customBreakIdeas = ideas,
            dailyWrapUpEnabled = p["dailyWrapUpEnabled"]?.jsonPrimitive?.booleanOrNull
                ?: cur.dailyWrapUpEnabled,
            dailyWrapUpTime = p["dailyWrapUpTime"]?.jsonPrimitive?.contentOrNull
                ?: cur.dailyWrapUpTime,
            updatedAt = p["updatedAt"]?.jsonPrimitive?.contentOrNull ?: timestamp,
        )
        val updated = normalizeSyncedSettings(merged, timestamp)
        return state.copy(settings = updated, updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
    }

    fun applyExportMarkTimestamp(
        state: SyncState,
        p: JsonObject,
        timestamp: String,
        nextUpdatedAt: String,
        nextIds: List<String>,
    ): Pair<SyncState, Boolean> {
        val kind = p["kind"]?.jsonPrimitive?.contentOrNull ?: return state.copy(
            updatedAt = nextUpdatedAt,
            appliedMutationIds = nextIds,
        ) to true
        val exportedAt = p["exportedAt"]?.jsonPrimitive?.contentOrNull?.ifBlank { null } ?: timestamp
        val next = when (kind) {
            "audit" -> state.copy(lastAuditExportAt = exportedAt)
            "notebook" -> state.copy(lastNotebookExportAt = exportedAt)
            else -> state
        }
        return next.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
    }
}
