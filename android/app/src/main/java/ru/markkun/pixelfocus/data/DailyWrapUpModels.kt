package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import kotlin.math.roundToInt
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

const val DEFAULT_DAILY_WRAPUP_ENABLED = true
const val DEFAULT_DAILY_WRAPUP_TIME = "21:30"
const val MIN_OFF_TIMER_DURATION_MIN = 5
const val MAX_OFF_TIMER_DURATION_MIN = 240
const val MAX_OFF_TIMER_ENTRIES_PER_DAY = 20
const val MAX_WRAPUP_STORED_DAYS = 365
const val MAX_OFF_TIMER_ARTIFACT_LENGTH = 160
const val MAX_WRAPUP_MAIN_RESULT_LENGTH = 240
const val MAX_WRAPUP_NEXT_STEP_LENGTH = 160

val OFF_TIMER_QUICK_MINUTES: List<Int> = listOf(15, 25, 30, 45, 60)

@Immutable
@Serializable
data class OffTimerLogEntry(
    val id: String,
    val modeId: String,
    val modeName: String,
    val workType: String = "active",
    val durationMin: Int,
    val artifact: String,
)

@Immutable
@Serializable
data class DailyWrapUp(
    val dateKey: String,
    val createdAt: String,
    val updatedAt: String,
    val dayOutcome: String,
    val energyEvening: Int,
    val blockers: List<String> = listOf("none"),
    val offTimerEntries: List<OffTimerLogEntry> = emptyList(),
    val mainResult: String = "",
    val nextDayFirstStep: String? = null,
)

data class DailyWrapUpInput(
    val dateKey: String,
    val dayOutcome: String,
    val energyEvening: Int,
    val blockers: List<String>,
    val offTimerEntries: List<OffTimerLogEntry> = emptyList(),
    val mainResult: String,
    val nextDayFirstStep: String? = null,
)

data class WrapUpOption(
    val id: String,
    val label: String,
    val shortLabel: String = label,
)

data class DayTimerAnchor(
    val dateKey: String,
    val totalTimerSec: Int,
    val byMode: List<Pair<String, Int>>,
    val draftCount: Int,
    val firstDraftSessionId: String? = null,
)

data class OffTimerPeriodSummary(
    val offTimerTotalMin: Int,
    val offTimerActiveMin: Int,
    val offTimerReviewMin: Int,
    val offTimerPassiveMin: Int,
    val offTimerEntriesCount: Int,
    val filledDaysCount: Int,
    val totalDaysInRange: Int,
    val filledDaysPercent: Int?,
    val wrapUps: List<DailyWrapUp>,
    val offTimerRows: List<Pair<String, OffTimerLogEntry>>,
)

data class DailyWrapUpStatus(
    val todayKey: String,
    val yesterdayKey: String,
    val isSavedToday: Boolean,
    val showPendingDot: Boolean,
    val canOfferYesterday: Boolean,
)

object DailyWrapUpConstants {
    val OUTCOME_OPTIONS: List<WrapUpOption> = listOf(
        WrapUpOption("done", "План выполнен", "Выполнен"),
        WrapUpOption("partial", "Частично", "Частично"),
        WrapUpOption("missed", "День сорван / отдых", "Сорван / отдых"),
    )

    val ENERGY_OPTIONS: List<Pair<Int, String>> = listOf(
        1 to "1 · Выжат",
        2 to "2 · Норм",
        3 to "3 · Есть запас",
    )

    val BLOCKER_OPTIONS: List<WrapUpOption> = listOf(
        WrapUpOption("none", "Ничего"),
        WrapUpOption("fatigue", "Недосып / усталость"),
        WrapUpOption("phone", "Телефон"),
        WrapUpOption("hard_start", "Тяжёлый старт"),
        WrapUpOption("school_chores", "Школа / дела"),
        WrapUpOption("stuck_problem", "Застрял на задаче"),
    )
}

object DailyWrapUpHelpers {
    private val DATE_KEY_REGEX = Regex("^(\\d{4})-(\\d{2})-(\\d{2})$")
    private val TIME_HHMM_REGEX = Regex("^([01]\\d|2[0-3]):([0-5]\\d)$")
    private val VALID_OUTCOMES = setOf("done", "partial", "missed")
    private val VALID_BLOCKERS = setOf(
        "none",
        "fatigue",
        "phone",
        "hard_start",
        "school_chores",
        "stuck_problem",
    )

    fun isValidDateKey(value: String?): Boolean {
        if (value == null || !DATE_KEY_REGEX.matches(value)) return false
        return runCatching { LocalDate.parse(value).toString() == value }.getOrDefault(false)
    }

    fun normalizeTime(value: String?): String {
        val trimmed = value?.trim().orEmpty()
        return if (TIME_HHMM_REGEX.matches(trimmed)) trimmed else DEFAULT_DAILY_WRAPUP_TIME
    }

    fun parseTimeHourMinute(value: String?): Pair<Int, Int> {
        val normalized = normalizeTime(value)
        val parts = normalized.split(":")
        val h = parts.getOrNull(0)?.toIntOrNull() ?: 21
        val m = parts.getOrNull(1)?.toIntOrNull() ?: 30
        return h to m
    }

    fun normalizeOutcome(value: String?): String =
        if (value != null && value in VALID_OUTCOMES) value else "partial"

    fun normalizeEnergy(value: Int?): Int =
        if (value != null && value in 1..3) value else 2

    fun normalizeBlockers(raw: List<String>?): List<String> {
        if (raw == null) return listOf("none")
        val dedup = linkedSetOf<String>()
        for (item in raw) {
            if (item in VALID_BLOCKERS) dedup.add(item)
        }
        val nonNone = dedup.filter { it != "none" }
        return if (nonNone.isNotEmpty()) nonNone else listOf("none")
    }

    fun clampOffTimerDuration(value: Int?): Int =
        (value ?: 25).coerceIn(MIN_OFF_TIMER_DURATION_MIN, MAX_OFF_TIMER_DURATION_MIN)

    fun normalizeOffTimerEntries(
        raw: List<OffTimerLogEntry>?,
        modes: List<FocusMode> = emptyList(),
    ): List<OffTimerLogEntry> {
        if (raw.isNullOrEmpty()) return emptyList()
        val modeById = modes.associateBy { it.id }
        val seenIds = mutableSetOf<String>()
        val out = mutableListOf<OffTimerLogEntry>()
        for ((idx, item) in raw.withIndex()) {
            val artifact = item.artifact.trim().take(MAX_OFF_TIMER_ARTIFACT_LENGTH).trim()
            if (artifact.isEmpty()) continue
            val modeId = item.modeId.trim().take(120).trim().ifEmpty { "custom" }
            val mode = modeById[modeId]
            val modeName = item.modeName.trim().take(120).trim()
                .ifEmpty { mode?.name ?: "Вне таймера" }
            val workType = OlympiadHelpers.normalizeWorkType(item.workType)
                ?: OlympiadHelpers.inferWorkType(mode?.workType, mode?.physicsSubkind, modeName)
            val rawId = item.id.trim().take(120).trim().ifEmpty { "off-${idx + 1}" }
            val id = if (seenIds.add(rawId)) rawId else "$rawId-${idx + 1}".also { seenIds.add(it) }
            out.add(
                OffTimerLogEntry(
                    id = id,
                    modeId = modeId,
                    modeName = modeName,
                    workType = workType,
                    durationMin = clampOffTimerDuration(item.durationMin),
                    artifact = artifact,
                ),
            )
            if (out.size >= MAX_OFF_TIMER_ENTRIES_PER_DAY) break
        }
        return out
    }

    fun normalizeDailyWrapUps(
        raw: Map<String, DailyWrapUp>?,
        modes: List<FocusMode> = emptyList(),
    ): Map<String, DailyWrapUp> {
        if (raw.isNullOrEmpty()) return emptyMap()
        val sorted = raw.entries
            .filter { isValidDateKey(it.key) }
            .sortedByDescending { it.key }
            .take(MAX_WRAPUP_STORED_DAYS)
        val out = linkedMapOf<String, DailyWrapUp>()
        for ((dateKey, item) in sorted) {
            val createdAt = item.createdAt.ifBlank { Instant.now().toString() }
            val updatedAt = item.updatedAt.ifBlank { createdAt }
            val nextStep = item.nextDayFirstStep?.trim()?.take(MAX_WRAPUP_NEXT_STEP_LENGTH)?.trim()?.ifEmpty { null }
            out[dateKey] = DailyWrapUp(
                dateKey = dateKey,
                createdAt = createdAt,
                updatedAt = updatedAt,
                dayOutcome = normalizeOutcome(item.dayOutcome),
                energyEvening = normalizeEnergy(item.energyEvening),
                blockers = normalizeBlockers(item.blockers),
                offTimerEntries = normalizeOffTimerEntries(item.offTimerEntries, modes),
                mainResult = item.mainResult.trim().take(MAX_WRAPUP_MAIN_RESULT_LENGTH).trim(),
                nextDayFirstStep = nextStep,
            )
        }
        return out
    }

    fun formatOutcomeShortLabel(outcome: String): String =
        DailyWrapUpConstants.OUTCOME_OPTIONS.find { it.id == outcome }?.shortLabel ?: outcome

    fun formatEnergyLabel(energy: Int): String =
        DailyWrapUpConstants.ENERGY_OPTIONS.find { it.first == energy }?.second ?: "$energy/3"

    fun formatBlockerLabel(blocker: String): String =
        DailyWrapUpConstants.BLOCKER_OPTIONS.find { it.id == blocker }?.label ?: blocker

    fun canSaveDailyWrapUp(
        dayOutcome: String?,
        energyEvening: Int?,
        mainResult: String,
        offTimerEntries: List<OffTimerLogEntry>,
    ): Boolean {
        if (dayOutcome == null || dayOutcome !in VALID_OUTCOMES) return false
        if (energyEvening == null || energyEvening !in 1..3) return false
        if ((dayOutcome == "done" || dayOutcome == "partial") && mainResult.trim().isEmpty()) {
            return false
        }
        if (offTimerEntries.any { it.artifact.trim().isEmpty() }) {
            return false
        }
        return true
    }

    fun shouldFireDailyWrapUpReminder(
        settings: SyncedSettings,
        dailyWrapUps: Map<String, DailyWrapUp>,
        activeSession: ActiveSession?,
        now: LocalDateTime = LocalDateTime.now(),
        lastNotifiedDateKey: String? = null,
    ): Boolean {
        if (!settings.dailyWrapUpEnabled) return false
        val todayKey = now.toLocalDate().toString()
        if (lastNotifiedDateKey == todayKey) return false
        if (dailyWrapUps.containsKey(todayKey)) return false
        val (targetH, targetM) = parseTimeHourMinute(settings.dailyWrapUpTime)
        val nowMinutes = now.hour * 60 + now.minute
        if (nowMinutes < targetH * 60 + targetM) return false
        if (activeSession != null &&
            StudyCycles.resolveSessionPhase(activeSession) == "focus" &&
            activeSession.status == "running"
        ) {
            return false
        }
        return true
    }

    fun getStatus(
        dailyWrapUps: Map<String, DailyWrapUp>,
        now: LocalDateTime = LocalDateTime.now(),
    ): DailyWrapUpStatus {
        val todayKey = now.toLocalDate().toString()
        val yesterdayKey = now.toLocalDate().minusDays(1).toString()
        val isSavedToday = dailyWrapUps.containsKey(todayKey)
        val isSavedYesterday = dailyWrapUps.containsKey(yesterdayKey)
        return DailyWrapUpStatus(
            todayKey = todayKey,
            yesterdayKey = yesterdayKey,
            isSavedToday = isSavedToday,
            showPendingDot = !isSavedToday && now.hour >= 21,
            canOfferYesterday = now.hour < 12 && !isSavedYesterday,
        )
    }

    fun getMorningFirstStepCue(
        dailyWrapUps: Map<String, DailyWrapUp>,
        today: LocalDate = LocalDate.now(),
    ): Pair<String, String>? {
        val yesterdayKey = today.minusDays(1).toString()
        val text = dailyWrapUps[yesterdayKey]?.nextDayFirstStep?.trim().orEmpty()
        if (text.isEmpty()) return null
        return today.toString() to text
    }

    fun computeDayTimerAnchor(
        sessions: List<FocusSession>,
        modes: List<FocusMode>,
        dateKey: String,
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): DayTimerAnchor {
        val modeById = modes.associateBy { it.id }
        val byMode = linkedMapOf<String, Int>()
        var totalSec = 0
        var draftCount = 0
        var firstDraftId: String? = null

        for (s in sessions) {
            if (!StatsCalculator.isCountableSession(s)) continue
            val ref = s.endedAt.ifBlank { s.startedAt }
            val date = runCatching { Instant.parse(ref).atZone(zoneId).toLocalDate() }.getOrNull() ?: continue
            if (date.toString() != dateKey) continue
            val sec = maxOf(0, s.elapsedSec)
            totalSec += sec
            val modeName = modeById[s.modeId]?.name ?: s.modeName
            byMode[modeName] = (byMode[modeName] ?: 0) + sec
            if (s.isDraft == true) {
                draftCount += 1
                if (firstDraftId == null) firstDraftId = s.id
            }
        }

        val sortedModes = byMode.entries.map { it.key to it.value }.sortedByDescending { it.second }
        return DayTimerAnchor(
            dateKey = dateKey,
            totalTimerSec = totalSec,
            byMode = sortedModes,
            draftCount = draftCount,
            firstDraftSessionId = firstDraftId,
        )
    }

    fun computeOffTimerPeriodSummary(
        dailyWrapUps: Map<String, DailyWrapUp>,
        fromDate: LocalDate,
        toDate: LocalDate,
    ): OffTimerPeriodSummary {
        val totalDays = maxOf(1, (ChronoUnit.DAYS.between(fromDate, toDate) + 1L).toInt())
        val wrapUps = mutableListOf<DailyWrapUp>()
        val offRows = mutableListOf<Pair<String, OffTimerLogEntry>>()
        var totalMin = 0
        var activeMin = 0
        var reviewMin = 0
        var passiveMin = 0

        for ((dateKey, wrap) in dailyWrapUps) {
            if (!isValidDateKey(dateKey)) continue
            val d = LocalDate.parse(dateKey)
            if (d.isBefore(fromDate) || d.isAfter(toDate)) continue
            wrapUps.add(wrap)
            for (entry in wrap.offTimerEntries) {
                val mins = clampOffTimerDuration(entry.durationMin)
                totalMin += mins
                when (entry.workType) {
                    "review" -> reviewMin += mins
                    "passive" -> passiveMin += mins
                    else -> activeMin += mins
                }
                offRows.add(dateKey to entry)
            }
        }

        wrapUps.sortByDescending { it.dateKey }
        offRows.sortByDescending { it.first }
        val filled = wrapUps.size
        val pct = ((filled.toDouble() / totalDays.toDouble()) * 100.0).roundToInt()

        return OffTimerPeriodSummary(
            offTimerTotalMin = totalMin,
            offTimerActiveMin = activeMin,
            offTimerReviewMin = reviewMin,
            offTimerPassiveMin = passiveMin,
            offTimerEntriesCount = offRows.size,
            filledDaysCount = filled,
            totalDaysInRange = totalDays,
            filledDaysPercent = pct,
            wrapUps = wrapUps,
            offTimerRows = offRows,
        )
    }
}

object DailyWrapUpReducer {
    fun applyUpsert(
        state: SyncState,
        p: JsonObject,
        timestamp: String,
        nextUpdatedAt: String,
        nextIds: List<String>,
    ): Pair<SyncState, Boolean> {
        val dateKey = p["dateKey"]?.jsonPrimitive?.contentOrNull
        if (!DailyWrapUpHelpers.isValidDateKey(dateKey) || dateKey == null) {
            return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
        }
        val currentMap = DailyWrapUpHelpers.normalizeDailyWrapUps(state.dailyWrapUps, state.modes)
        val existing = currentMap[dateKey]

        val blockers = p["blockers"]?.jsonArray?.mapNotNull { it.jsonPrimitive.contentOrNull }
            ?: listOf("none")
        val rawEntries = p["offTimerEntries"]?.jsonArray?.mapNotNull { el ->
            val obj = runCatching { el.jsonObject }.getOrNull() ?: return@mapNotNull null
            OffTimerLogEntry(
                id = obj["id"]?.jsonPrimitive?.contentOrNull ?: "",
                modeId = obj["modeId"]?.jsonPrimitive?.contentOrNull ?: "custom",
                modeName = obj["modeName"]?.jsonPrimitive?.contentOrNull ?: "",
                workType = obj["workType"]?.jsonPrimitive?.contentOrNull ?: "active",
                durationMin = obj["durationMin"]?.jsonPrimitive?.intOrNull ?: 25,
                artifact = obj["artifact"]?.jsonPrimitive?.contentOrNull ?: "",
            )
        } ?: emptyList()

        val mainResult = p["mainResult"]?.jsonPrimitive?.contentOrNull
            ?.trim()?.take(MAX_WRAPUP_MAIN_RESULT_LENGTH)?.trim().orEmpty()
        val nextStep = p["nextDayFirstStep"]?.jsonPrimitive?.contentOrNull
            ?.trim()?.take(MAX_WRAPUP_NEXT_STEP_LENGTH)?.trim()?.ifEmpty { null }

        val updatedEntry = DailyWrapUp(
            dateKey = dateKey,
            createdAt = existing?.createdAt ?: timestamp,
            updatedAt = timestamp,
            dayOutcome = DailyWrapUpHelpers.normalizeOutcome(p["dayOutcome"]?.jsonPrimitive?.contentOrNull),
            energyEvening = DailyWrapUpHelpers.normalizeEnergy(p["energyEvening"]?.jsonPrimitive?.intOrNull),
            blockers = DailyWrapUpHelpers.normalizeBlockers(blockers),
            offTimerEntries = DailyWrapUpHelpers.normalizeOffTimerEntries(rawEntries, state.modes),
            mainResult = mainResult,
            nextDayFirstStep = nextStep,
        )

        val merged = currentMap.toMutableMap()
        merged[dateKey] = updatedEntry
        return state.copy(
            dailyWrapUps = DailyWrapUpHelpers.normalizeDailyWrapUps(merged, state.modes),
            updatedAt = nextUpdatedAt,
            appliedMutationIds = nextIds,
        ) to true
    }
}

object DailyWrapUpMutationFactory {
    fun upsert(
        id: String,
        timestamp: String,
        clientId: String,
        input: DailyWrapUpInput,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "dailyWrapUp:upsert",
        payload = buildJsonObject {
            put("dateKey", input.dateKey)
            put("dayOutcome", input.dayOutcome)
            put("energyEvening", input.energyEvening)
            put("blockers", AppJson.encodeToJsonElement(DailyWrapUpHelpers.normalizeBlockers(input.blockers)))
            put("offTimerEntries", AppJson.encodeToJsonElement(input.offTimerEntries))
            put("mainResult", input.mainResult.trim().take(MAX_WRAPUP_MAIN_RESULT_LENGTH).trim())
            val nextStep = input.nextDayFirstStep?.trim()?.take(MAX_WRAPUP_NEXT_STEP_LENGTH)?.trim()
            if (!nextStep.isNullOrEmpty()) {
                put("nextDayFirstStep", nextStep)
            }
        },
    )
}
