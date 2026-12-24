@file:OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)

package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.Instant
import kotlin.math.roundToInt
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject

const val APP_VERSION = "1.7.0"
const val DEFAULT_SERVER_URL = "https://focus.mark-kun.ru"
const val DEFAULT_DAILY_GOAL_MINUTES = 120
const val DEFAULT_WEEKDAY_GOAL_MINUTES = 120
const val DEFAULT_WEEKEND_GOAL_MINUTES = 240
const val MIN_DAILY_GOAL_MINUTES = 15
const val MAX_DAILY_GOAL_MINUTES = 720
const val DEFAULT_DAILY_FATIGUE_MINUTES = 360
const val MIN_DAILY_FATIGUE_MINUTES = 180
const val MAX_DAILY_FATIGUE_MINUTES = 720
const val DEFAULT_SHIELD_START_GRACE_SEC = 60
const val MIN_SHIELD_START_GRACE_SEC = 0
const val MAX_SHIELD_START_GRACE_SEC = 300
const val DEFAULT_MESSENGER_SNOOZE_LIMIT = 1
const val MAX_MESSENGER_SNOOZE_LIMIT = 5
const val MAX_MUSIC_WHITELIST_PATTERNS = 20
const val MAX_MUSIC_PATTERN_LENGTH = 120
const val MAX_CUSTOM_BREAK_IDEAS = 10
const val MAX_BREAK_IDEA_LENGTH = 80
const val DEFAULT_AMBIENT_SOUND = "off"
const val DEFAULT_AMBIENT_VOLUME = 0.35
const val MAX_SESSION_NOTE_LENGTH = 200
const val MAX_CYCLE_GOAL_LENGTH = 140
const val MAX_CUSTOM_SOUND_NAME_LENGTH = 60
const val MAX_CUSTOM_SOUND_BYTES = 60 * 1024 * 1024L
const val SOUND_UPLOAD_CHUNK_SIZE = 384_000
const val MAX_CUSTOM_SOUNDS = 50

val AppJson: Json = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
    explicitNulls = true
}

@Immutable
@Serializable
data class CustomSoundTrack(
    val id: String,
    val name: String,
    val fileName: String,
    val mimeType: String = "audio/mpeg",
    val sizeBytes: Long,
    val createdAt: String,
)

@Immutable
@Serializable
data class CustomCycleConfig(
    val focusMin: Int = 40,
    val shortBreakMin: Int = 8,
    val longBreakMin: Int = 20,
    val roundsBeforeLongBreak: Int = 3,
)

@Immutable
@Serializable
data class FocusMode(
    val id: String,
    val name: String,
    val icon: String,
    val defaultTimerKind: String,
    val defaultDurationMinutes: Int,
    val defaultProtocol: String? = null,
    val customCycle: CustomCycleConfig? = null,
    val workType: String? = null,
    val physicsSubkind: String? = null,
    val perProblemEnabled: Boolean? = null,
    val order: Int,
    val createdAt: String,
    val updatedAt: String,
)

@Immutable
@Serializable
data class ActiveSession(
    val id: String,
    val modeId: String,
    val modeName: String,
    val modeIcon: String,
    val timerKind: String,
    val targetDurationSec: Int? = null,
    val status: String,
    val startedAt: String,
    val lastResumedAt: String? = null,
    val accumulatedElapsedSec: Int,
    val resistedDistractions: Int,
    val snoozedDistractions: Int,
    val protocol: String? = null,
    val customCycle: CustomCycleConfig? = null,
    val phase: String? = null,
    val roundIndex: Int? = null,
    val totalRounds: Int? = null,
    val phaseTargetSec: Int? = null,
    val phaseStartedAt: String? = null,
    val phaseAccumulatedSec: Int? = null,
    val cycleGoal: String? = null,
    val completedFocusRounds: Int? = null,
    val overtimeAddedSec: Int? = null,
    val lastSavedRoundSessionId: String? = null,
    val isStandaloneBreak: Boolean? = null,
    val workType: String? = null,
)

@Immutable
@Serializable
data class FocusSession(
    val id: String,
    val modeId: String,
    val modeName: String,
    val modeIcon: String,
    val timerKind: String,
    val targetDurationSec: Int? = null,
    val elapsedSec: Int,
    val status: String,
    val startedAt: String,
    val endedAt: String,
    val resistedDistractions: Int,
    val snoozedDistractions: Int,
    val hadBrokenDistraction: Boolean,
    val note: String? = null,
    val protocol: String? = null,
    val cycleGoal: String? = null,
    val focusQuality: Int? = null,
    val workType: String? = null,
    val isDraft: Boolean? = null,
    val topic: String? = null,
    val olympiadMeta: OlympiadMeta? = null,
    val checkFormat: String? = null,
    val fatigueAfter: Int? = null,
    val breakContext: String? = null,
    val nextStep: String? = null,
    val problems: List<SessionProblemEntry>? = null,
)

@Immutable
@Serializable
data class DistractionRule(
    val id: String,
    val label: String,
    val pattern: String,
    val matchTarget: String,
    val enabled: Boolean,
)

@Immutable
@Serializable
data class DistractionEvent(
    val id: String,
    val sessionId: String,
    val ruleId: String,
    val ruleLabel: String,
    val processName: String,
    val windowTitle: String,
    val action: String,
    val occurredAt: String,
    val classification: String? = null,
)

@Immutable
@Serializable
data class SyncedSettings(
    val themeId: String = "new-year",
    val colorScheme: String = "light",
    val dailyGoalMinutes: Int = DEFAULT_DAILY_GOAL_MINUTES,
    val weekdayGoalMin: Int? = null,
    val weekendGoalMin: Int = DEFAULT_WEEKEND_GOAL_MINUTES,
    val dailyFatigueMinutes: Int = DEFAULT_DAILY_FATIGUE_MINUTES,
    val ambientSound: String = DEFAULT_AMBIENT_SOUND,
    val ambientVolume: Double = DEFAULT_AMBIENT_VOLUME,
    val antiDistractionEnabled: Boolean = true,
    val snoozeMinutes: Int = 5,
    val minimizeOnReturn: Boolean = true,
    val shieldStartGraceSec: Int = DEFAULT_SHIELD_START_GRACE_SEC,
    val musicWhitelistPatterns: List<String> = emptyList(),
    val messengerSnoozeLimitPerBlock: Int = DEFAULT_MESSENGER_SNOOZE_LIMIT,
    val distractionRules: List<DistractionRule> = defaultDistractionRules(),
    val customBreakIdeas: List<String> = emptyList(),
    val dailyWrapUpEnabled: Boolean = DEFAULT_DAILY_WRAPUP_ENABLED,
    val dailyWrapUpTime: String = DEFAULT_DAILY_WRAPUP_TIME,
    val updatedAt: String = Instant.now().toString(),
)

private val VALID_THEMES = setOf("new-year", "tropical-forest", "midnight-aurora")
private val VALID_AMBIENT_SOUNDS = setOf("off", "fireplace", "rain", "wind", "brown_noise")
private val CUSTOM_SOUND_ID_REGEX = Regex("^custom:([a-zA-Z0-9_-]{1,80})$")
private val SAFE_CUSTOM_ID_REGEX = Regex("^[a-zA-Z0-9_-]{1,80}$")

fun isValidCustomSoundId(id: String?): Boolean =
    !id.isNullOrBlank() && SAFE_CUSTOM_ID_REGEX.matches(id)

fun extractCustomSoundId(sound: String?): String? =
    if (sound == null) null else CUSTOM_SOUND_ID_REGEX.matchEntire(sound)?.groupValues?.getOrNull(1)

fun normalizeCustomSoundName(value: String?, fallback: String = "Свой звук"): String {
    val trimmed = value?.trim()?.take(MAX_CUSTOM_SOUND_NAME_LENGTH).orEmpty()
    return trimmed.ifEmpty { fallback }
}

fun normalizeThemeId(value: String?): String =
    if (value != null && value in VALID_THEMES) value else "new-year"

fun normalizeColorScheme(value: String?): String =
    if (value == "dark") "dark" else "light"

fun normalizeDailyGoalMinutes(value: Int?): Int =
    (value ?: DEFAULT_DAILY_GOAL_MINUTES).coerceIn(MIN_DAILY_GOAL_MINUTES, MAX_DAILY_GOAL_MINUTES)

fun normalizeWeekdayGoalMin(value: Int?, fallbackDailyGoal: Int? = null): Int =
    if (value != null) {
        value.coerceIn(MIN_DAILY_GOAL_MINUTES, MAX_DAILY_GOAL_MINUTES)
    } else {
        normalizeDailyGoalMinutes(fallbackDailyGoal)
    }

fun normalizeWeekendGoalMin(value: Int?): Int =
    (value ?: DEFAULT_WEEKEND_GOAL_MINUTES).coerceIn(MIN_DAILY_GOAL_MINUTES, MAX_DAILY_GOAL_MINUTES)

fun normalizeShieldStartGraceSec(value: Int?): Int =
    (value ?: DEFAULT_SHIELD_START_GRACE_SEC).coerceIn(MIN_SHIELD_START_GRACE_SEC, MAX_SHIELD_START_GRACE_SEC)

fun normalizeMessengerSnoozeLimit(value: Int?): Int =
    (value ?: DEFAULT_MESSENGER_SNOOZE_LIMIT).coerceIn(0, MAX_MESSENGER_SNOOZE_LIMIT)

fun normalizeMusicWhitelistPatterns(raw: List<String>?): List<String> {
    if (raw == null) return emptyList()
    val seen = mutableSetOf<String>()
    val result = mutableListOf<String>()
    for (item in raw) {
        val trimmed = item.trim().take(MAX_MUSIC_PATTERN_LENGTH).trim()
        if (trimmed.isEmpty()) continue
        val key = trimmed.lowercase()
        if (!seen.add(key)) continue
        result.add(trimmed)
        if (result.size >= MAX_MUSIC_WHITELIST_PATTERNS) break
    }
    return result
}

fun isRealDistractionEvent(evt: DistractionEvent): Boolean =
    evt.action != "false_positive_music" && evt.classification != "false_positive_music"

fun matchesMusicWhitelist(titleOrTarget: String, patterns: List<String>): Boolean {
    if (patterns.isEmpty()) return false
    val hay = titleOrTarget.trim().lowercase()
    if (hay.isEmpty()) return false
    return patterns.any { raw ->
        val needle = raw.trim().lowercase()
        needle.isNotEmpty() && hay.contains(needle)
    }
}

fun normalizeDailyFatigueMinutes(value: Int?): Int =
    (value ?: DEFAULT_DAILY_FATIGUE_MINUTES).coerceIn(MIN_DAILY_FATIGUE_MINUTES, MAX_DAILY_FATIGUE_MINUTES)

val DEFAULT_BREAK_IDEAS: List<String> = listOf(
    "Закрой глаза на 3–5 минут в тишине — мозг сейчас закрепляет выученное",
    "Встань из-за стола и пройдись 2–3 минуты без телефона",
    "Выпей стакан воды и разомни шею и плечи",
    "Посмотри в окно на самую дальнюю точку, чтобы расслабить глаза",
    "Сделай 4–5 циклов физиологического вздоха: двойной вдох носом, длинный выдох",
)

fun normalizeCustomBreakIdeas(raw: List<String>?): List<String> {
    if (raw == null) return emptyList()
    val seen = mutableSetOf<String>()
    val result = mutableListOf<String>()
    for (item in raw) {
        val trimmed = item.trim().take(MAX_BREAK_IDEA_LENGTH).trim()
        if (trimmed.isEmpty()) continue
        val key = trimmed.lowercase()
        if (!seen.add(key)) continue
        result.add(trimmed)
        if (result.size >= MAX_CUSTOM_BREAK_IDEAS) break
    }
    return result
}

fun getAllBreakIdeas(customBreakIdeas: List<String>? = null): List<String> {
    val seen = mutableSetOf<String>()
    val combined = mutableListOf<String>()
    for (idea in normalizeCustomBreakIdeas(customBreakIdeas) + DEFAULT_BREAK_IDEAS) {
        val key = idea.lowercase()
        if (seen.add(key)) {
            combined.add(idea)
        }
    }
    return combined
}

fun normalizeAmbientSound(value: String?): String = when {
    value == null -> DEFAULT_AMBIENT_SOUND
    value in VALID_AMBIENT_SOUNDS -> value
    CUSTOM_SOUND_ID_REGEX.matches(value) -> value
    else -> DEFAULT_AMBIENT_SOUND
}

fun normalizeAmbientVolume(value: Double?): Double {
    val safe = if (value == null || !value.isFinite()) DEFAULT_AMBIENT_VOLUME else value
    val clamped = safe.coerceIn(0.0, 1.0)
    return (clamped * 100.0).roundToInt() / 100.0
}

fun normalizeSessionNote(value: String?): String? {
    val trimmed = value?.trim()?.take(MAX_SESSION_NOTE_LENGTH).orEmpty()
    return trimmed.ifEmpty { null }
}

fun normalizeCycleGoal(value: String?): String? {
    val trimmed = value?.trim()?.take(MAX_CYCLE_GOAL_LENGTH).orEmpty()
    return trimmed.ifEmpty { null }
}

fun normalizeFocusQuality(value: Int?): Int? =
    if (value != null && value in 1..3) value else null

fun normalizeSyncedSettings(raw: SyncedSettings?, fallbackUpdatedAt: String = Instant.now().toString()): SyncedSettings {
    if (raw == null) return SyncedSettings(updatedAt = fallbackUpdatedAt)
    val dailyGoal = normalizeDailyGoalMinutes(raw.dailyGoalMinutes)
    val weekdayGoal = normalizeWeekdayGoalMin(raw.weekdayGoalMin, dailyGoal)
    return SyncedSettings(
        themeId = normalizeThemeId(raw.themeId),
        colorScheme = normalizeColorScheme(raw.colorScheme),
        dailyGoalMinutes = dailyGoal,
        weekdayGoalMin = weekdayGoal,
        weekendGoalMin = normalizeWeekendGoalMin(raw.weekendGoalMin),
        dailyFatigueMinutes = normalizeDailyFatigueMinutes(raw.dailyFatigueMinutes),
        ambientSound = normalizeAmbientSound(raw.ambientSound),
        ambientVolume = normalizeAmbientVolume(raw.ambientVolume),
        antiDistractionEnabled = raw.antiDistractionEnabled,
        snoozeMinutes = raw.snoozeMinutes.coerceIn(1, 60),
        minimizeOnReturn = raw.minimizeOnReturn,
        shieldStartGraceSec = normalizeShieldStartGraceSec(raw.shieldStartGraceSec),
        musicWhitelistPatterns = normalizeMusicWhitelistPatterns(raw.musicWhitelistPatterns),
        messengerSnoozeLimitPerBlock = normalizeMessengerSnoozeLimit(raw.messengerSnoozeLimitPerBlock),
        distractionRules = raw.distractionRules.ifEmpty { defaultDistractionRules() },
        customBreakIdeas = normalizeCustomBreakIdeas(raw.customBreakIdeas),
        dailyWrapUpEnabled = raw.dailyWrapUpEnabled,
        dailyWrapUpTime = DailyWrapUpHelpers.normalizeTime(raw.dailyWrapUpTime),
        updatedAt = raw.updatedAt.ifBlank { fallbackUpdatedAt },
    )
}

@Immutable
@Serializable
data class PublicSyncState(
    val activeSession: ActiveSession? = null,
    val modes: List<FocusMode> = emptyList(),
    val sessions: List<FocusSession> = emptyList(),
    val distractionEvents: List<DistractionEvent> = emptyList(),
    val customSounds: List<CustomSoundTrack> = emptyList(),
    val settings: SyncedSettings = SyncedSettings(),
    val mobileScreenTime: MobileScreenTimeSnapshot? = null,
    val resolveQueue: List<ResolveQueueItem> = emptyList(),
    val dailyWrapUps: Map<String, DailyWrapUp> = emptyMap(),
    val lastAuditExportAt: String? = null,
    val lastNotebookExportAt: String? = null,
    val updatedAt: String = Instant.now().toString(),
)

@Immutable
@Serializable
data class SyncState(
    val activeSession: ActiveSession? = null,
    val modes: List<FocusMode> = emptyList(),
    val sessions: List<FocusSession> = emptyList(),
    val distractionEvents: List<DistractionEvent> = emptyList(),
    val customSounds: List<CustomSoundTrack> = emptyList(),
    val settings: SyncedSettings = SyncedSettings(),
    val mobileScreenTime: MobileScreenTimeSnapshot? = null,
    val resolveQueue: List<ResolveQueueItem> = emptyList(),
    val dailyWrapUps: Map<String, DailyWrapUp> = emptyMap(),
    val lastAuditExportAt: String? = null,
    val lastNotebookExportAt: String? = null,
    val updatedAt: String = Instant.now().toString(),
    val appliedMutationIds: List<String> = emptyList(),
)

fun SyncState.toPublicSyncState(): PublicSyncState = PublicSyncState(
    activeSession = activeSession,
    modes = modes,
    sessions = sessions,
    distractionEvents = distractionEvents,
    customSounds = customSounds,
    settings = normalizeSyncedSettings(settings, updatedAt),
    mobileScreenTime = normalizeMobileScreenTime(mobileScreenTime),
    resolveQueue = resolveQueue,
    dailyWrapUps = DailyWrapUpHelpers.normalizeDailyWrapUps(dailyWrapUps, modes),
    lastAuditExportAt = lastAuditExportAt,
    lastNotebookExportAt = lastNotebookExportAt,
    updatedAt = updatedAt,
)

fun PublicSyncState.toSyncState(appliedMutationIds: List<String> = emptyList()): SyncState = SyncState(
    activeSession = activeSession,
    modes = modes,
    sessions = sessions,
    distractionEvents = distractionEvents,
    customSounds = customSounds,
    settings = normalizeSyncedSettings(settings, updatedAt),
    mobileScreenTime = normalizeMobileScreenTime(mobileScreenTime),
    resolveQueue = resolveQueue,
    dailyWrapUps = DailyWrapUpHelpers.normalizeDailyWrapUps(dailyWrapUps, modes),
    lastAuditExportAt = lastAuditExportAt,
    lastNotebookExportAt = lastNotebookExportAt,
    updatedAt = updatedAt,
    appliedMutationIds = appliedMutationIds,
)

@Serializable
data class SyncMutation(
    val id: String,
    val timestamp: String,
    val clientId: String,
    val type: String,
    val payload: JsonObject,
)

@Serializable
data class SyncEventsRequest(
    val mutations: List<SyncMutation>,
)

@Serializable
data class SyncEventsResponse(
    val ok: Boolean = true,
    val appliedIds: List<String> = emptyList(),
    val state: PublicSyncState,
)

@Serializable
data class HealthResponse(
    val ok: Boolean = false,
    val version: String = "",
    val uptimeSec: Long = 0,
    val connectedClients: Int = 0,
)

@Immutable
@Serializable
data class LocalAndroidConfig(
    val clientId: String,
    val serverUrl: String = DEFAULT_SERVER_URL,
    val syncToken: String = "",
    val blockedPackages: List<String> = emptyList(),
)

enum class SyncConnectionStatus(val labelRu: String) {
    DISCONNECTED("Офлайн"),
    CONNECTING("Подключение..."),
    CONNECTED("Подключено (Live)"),
    AUTH_ERROR("Ошибка токена (401)"),
    ERROR("Нет связи"),
}

@Immutable
data class SyncStatusInfo(
    val status: SyncConnectionStatus = SyncConnectionStatus.DISCONNECTED,
    val error: String? = null,
)

data class FocusIconOption(
    val id: String,
    val label: String,
)

val FOCUS_ICON_CATALOG: List<FocusIconOption> = listOf(
    FocusIconOption("book", "Книга"),
    FocusIconOption("code", "Код"),
    FocusIconOption("lightning", "Рывок"),
    FocusIconOption("flame", "Огонь"),
    FocusIconOption("gamepad-off", "Без игр"),
    FocusIconOption("music", "Музыка"),
    FocusIconOption("chess-knight", "Логика"),
    FocusIconOption("star", "Звезда"),
    FocusIconOption("flask", "Наука"),
    FocusIconOption("pencil", "Заметки"),
    FocusIconOption("clock", "Тайминг"),
    FocusIconOption("target", "Цель"),
)

fun defaultDistractionRules(): List<DistractionRule> = listOf(
    DistractionRule("rule-telegram", "Telegram", "telegram", "process", true),
    DistractionRule("rule-discord", "Discord", "discord", "process", true),
    DistractionRule("rule-steam", "Steam", "steam", "process", true),
    DistractionRule("rule-youtube", "YouTube", "youtube", "title", true),
    DistractionRule("rule-vk", "ВКонтакте", "vk", "title", true),
    DistractionRule("rule-tiktok", "TikTok", "tiktok", "title", true),
    DistractionRule("rule-twitch", "Twitch", "twitch", "title", true),
)

fun createInitialSyncState(nowIso: String = Instant.now().toString()): SyncState = SyncState(
    activeSession = null,
    modes = emptyList(),
    sessions = emptyList(),
    distractionEvents = emptyList(),
    customSounds = emptyList(),
    settings = SyncedSettings(
        themeId = "new-year",
        colorScheme = "light",
        dailyGoalMinutes = DEFAULT_DAILY_GOAL_MINUTES,
        dailyFatigueMinutes = DEFAULT_DAILY_FATIGUE_MINUTES,
        ambientSound = DEFAULT_AMBIENT_SOUND,
        ambientVolume = DEFAULT_AMBIENT_VOLUME,
        antiDistractionEnabled = true,
        snoozeMinutes = 5,
        minimizeOnReturn = true,
        distractionRules = defaultDistractionRules(),
        customBreakIdeas = emptyList(),
        dailyWrapUpEnabled = DEFAULT_DAILY_WRAPUP_ENABLED,
        dailyWrapUpTime = DEFAULT_DAILY_WRAPUP_TIME,
        updatedAt = nowIso,
    ),
    resolveQueue = emptyList(),
    dailyWrapUps = emptyMap(),
    updatedAt = nowIso,
    appliedMutationIds = emptyList(),
)
