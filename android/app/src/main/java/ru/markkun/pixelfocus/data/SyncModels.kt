@file:OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)

package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.Instant
import kotlin.math.roundToInt
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.put

const val APP_VERSION = "1.4.0"
const val DEFAULT_SERVER_URL = "https://focus.mark-kun.ru"
const val DEFAULT_DAILY_GOAL_MINUTES = 120
const val MIN_DAILY_GOAL_MINUTES = 15
const val MAX_DAILY_GOAL_MINUTES = 720
const val DEFAULT_DAILY_FATIGUE_MINUTES = 360
const val MIN_DAILY_FATIGUE_MINUTES = 180
const val MAX_DAILY_FATIGUE_MINUTES = 720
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
)

@Immutable
@Serializable
data class SyncedSettings(
    val themeId: String = "new-year",
    val colorScheme: String = "light",
    val dailyGoalMinutes: Int = DEFAULT_DAILY_GOAL_MINUTES,
    val dailyFatigueMinutes: Int = DEFAULT_DAILY_FATIGUE_MINUTES,
    val ambientSound: String = DEFAULT_AMBIENT_SOUND,
    val ambientVolume: Double = DEFAULT_AMBIENT_VOLUME,
    val antiDistractionEnabled: Boolean = true,
    val snoozeMinutes: Int = 5,
    val minimizeOnReturn: Boolean = true,
    val distractionRules: List<DistractionRule> = defaultDistractionRules(),
    val customBreakIdeas: List<String> = emptyList(),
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
    return SyncedSettings(
        themeId = normalizeThemeId(raw.themeId),
        colorScheme = normalizeColorScheme(raw.colorScheme),
        dailyGoalMinutes = normalizeDailyGoalMinutes(raw.dailyGoalMinutes),
        dailyFatigueMinutes = normalizeDailyFatigueMinutes(raw.dailyFatigueMinutes),
        ambientSound = normalizeAmbientSound(raw.ambientSound),
        ambientVolume = normalizeAmbientVolume(raw.ambientVolume),
        antiDistractionEnabled = raw.antiDistractionEnabled,
        snoozeMinutes = raw.snoozeMinutes.coerceIn(1, 60),
        minimizeOnReturn = raw.minimizeOnReturn,
        distractionRules = raw.distractionRules.ifEmpty { defaultDistractionRules() },
        customBreakIdeas = normalizeCustomBreakIdeas(raw.customBreakIdeas),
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
        updatedAt = nowIso,
    ),
    updatedAt = nowIso,
    appliedMutationIds = emptyList(),
)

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
        dailyFatigueMinutes: Int? = null,
        ambientSound: String? = null,
        ambientVolume: Double? = null,
        antiDistractionEnabled: Boolean? = null,
        snoozeMinutes: Int? = null,
        minimizeOnReturn: Boolean? = null,
        distractionRules: List<DistractionRule>? = null,
        customBreakIdeas: List<String>? = null,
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
            if (dailyFatigueMinutes != null) put("dailyFatigueMinutes", dailyFatigueMinutes)
            if (ambientSound != null) put("ambientSound", ambientSound)
            if (ambientVolume != null) put("ambientVolume", ambientVolume)
            if (antiDistractionEnabled != null) put("antiDistractionEnabled", antiDistractionEnabled)
            if (snoozeMinutes != null) put("snoozeMinutes", snoozeMinutes)
            if (minimizeOnReturn != null) put("minimizeOnReturn", minimizeOnReturn)
            if (distractionRules != null) {
                put("distractionRules", AppJson.encodeToJsonElement(distractionRules))
            }
            if (customBreakIdeas != null) {
                put("customBreakIdeas", AppJson.encodeToJsonElement(normalizeCustomBreakIdeas(customBreakIdeas)))
            }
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
