@file:OptIn(kotlinx.serialization.ExperimentalSerializationApi::class)

package ru.markkun.pixelfocus.data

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

const val APP_VERSION = "0.5.0"
const val DEFAULT_SERVER_URL = "https://focus.mark-kun.ru"
const val DEFAULT_MASCOT_NAME = "Искорка"
const val DEFAULT_DAILY_GOAL_MINUTES = 120
const val MIN_DAILY_GOAL_MINUTES = 15
const val MAX_DAILY_GOAL_MINUTES = 720
const val DEFAULT_AMBIENT_SOUND = "off"
const val DEFAULT_AMBIENT_VOLUME = 0.35
const val MAX_SESSION_NOTE_LENGTH = 200

val AppJson: Json = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
    explicitNulls = true
}

@Serializable
data class FocusMode(
    val id: String,
    val name: String,
    val icon: String,
    val defaultTimerKind: String,
    val defaultDurationMinutes: Int,
    val order: Int,
    val createdAt: String,
    val updatedAt: String,
)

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
)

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
)

@Serializable
data class DistractionRule(
    val id: String,
    val label: String,
    val pattern: String,
    val matchTarget: String,
    val enabled: Boolean,
)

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

@Serializable
data class SyncedSettings(
    val themeId: String = "new-year",
    val colorScheme: String = "light",
    val interfaceStyle: String = "glass",
    val dailyGoalMinutes: Int = DEFAULT_DAILY_GOAL_MINUTES,
    val ambientSound: String = DEFAULT_AMBIENT_SOUND,
    val ambientVolume: Double = DEFAULT_AMBIENT_VOLUME,
    val antiDistractionEnabled: Boolean = true,
    val snoozeMinutes: Int = 5,
    val minimizeOnReturn: Boolean = true,
    val distractionRules: List<DistractionRule> = defaultDistractionRules(),
    val updatedAt: String = Instant.now().toString(),
)

@Serializable
data class MascotState(
    val name: String = DEFAULT_MASCOT_NAME,
    val flameColor: String = "classic",
    val accessory: String = "none",
    val treats: Int = 0,
    val totalFeeds: Int = 0,
    val lastFedAt: String? = null,
    val totalXp: Int = 0,
)

private val VALID_THEMES = setOf("new-year", "tropical-forest", "midnight-aurora")
private val VALID_AMBIENT_SOUNDS = setOf("off", "fireplace", "rain", "wind", "brown_noise")
private val VALID_FLAME_COLORS = setOf("classic", "ice", "emerald", "neon", "solar")
private val VALID_ACCESSORIES = setOf("none", "glasses", "headphones", "scarf", "crown", "helmet")

fun normalizeThemeId(value: String?): String =
    if (value != null && value in VALID_THEMES) value else "new-year"

fun normalizeColorScheme(value: String?): String =
    if (value == "dark") "dark" else "light"

fun normalizeInterfaceStyle(value: String?): String =
    if (value == "pixel") "pixel" else "glass"

fun normalizeDailyGoalMinutes(value: Int?): Int =
    (value ?: DEFAULT_DAILY_GOAL_MINUTES).coerceIn(MIN_DAILY_GOAL_MINUTES, MAX_DAILY_GOAL_MINUTES)

fun normalizeAmbientSound(value: String?): String =
    if (value != null && value in VALID_AMBIENT_SOUNDS) value else DEFAULT_AMBIENT_SOUND

fun normalizeAmbientVolume(value: Double?): Double {
    val safe = if (value == null || !value.isFinite()) DEFAULT_AMBIENT_VOLUME else value
    val clamped = safe.coerceIn(0.0, 1.0)
    return (clamped * 100.0).roundToInt() / 100.0
}

fun normalizeSessionNote(value: String?): String? {
    val trimmed = value?.trim()?.take(MAX_SESSION_NOTE_LENGTH).orEmpty()
    return trimmed.ifEmpty { null }
}

fun normalizeSyncedSettings(raw: SyncedSettings?, fallbackUpdatedAt: String = Instant.now().toString()): SyncedSettings {
    if (raw == null) return SyncedSettings(updatedAt = fallbackUpdatedAt)
    return SyncedSettings(
        themeId = normalizeThemeId(raw.themeId),
        colorScheme = normalizeColorScheme(raw.colorScheme),
        interfaceStyle = normalizeInterfaceStyle(raw.interfaceStyle),
        dailyGoalMinutes = normalizeDailyGoalMinutes(raw.dailyGoalMinutes),
        ambientSound = normalizeAmbientSound(raw.ambientSound),
        ambientVolume = normalizeAmbientVolume(raw.ambientVolume),
        antiDistractionEnabled = raw.antiDistractionEnabled,
        snoozeMinutes = raw.snoozeMinutes.coerceIn(1, 60),
        minimizeOnReturn = raw.minimizeOnReturn,
        distractionRules = raw.distractionRules.ifEmpty { defaultDistractionRules() },
        updatedAt = raw.updatedAt.ifBlank { fallbackUpdatedAt },
    )
}

fun normalizeMascotState(raw: MascotState?): MascotState {
    if (raw == null) return MascotState()
    val trimmedName = raw.name.trim().take(24)
    return MascotState(
        name = trimmedName.ifEmpty { DEFAULT_MASCOT_NAME },
        flameColor = if (raw.flameColor in VALID_FLAME_COLORS) raw.flameColor else "classic",
        accessory = if (raw.accessory in VALID_ACCESSORIES) raw.accessory else "none",
        treats = maxOf(0, raw.treats),
        totalFeeds = maxOf(0, raw.totalFeeds),
        lastFedAt = raw.lastFedAt?.takeIf { it.isNotBlank() },
        totalXp = maxOf(0, raw.totalXp),
    )
}

@Serializable
data class PublicSyncState(
    val activeSession: ActiveSession? = null,
    val modes: List<FocusMode> = emptyList(),
    val sessions: List<FocusSession> = emptyList(),
    val distractionEvents: List<DistractionEvent> = emptyList(),
    val settings: SyncedSettings = SyncedSettings(),
    val mascot: MascotState = MascotState(),
    val updatedAt: String = Instant.now().toString(),
)

@Serializable
data class SyncState(
    val activeSession: ActiveSession? = null,
    val modes: List<FocusMode> = emptyList(),
    val sessions: List<FocusSession> = emptyList(),
    val distractionEvents: List<DistractionEvent> = emptyList(),
    val settings: SyncedSettings = SyncedSettings(),
    val mascot: MascotState = MascotState(),
    val updatedAt: String = Instant.now().toString(),
    val appliedMutationIds: List<String> = emptyList(),
)

fun SyncState.toPublicSyncState(): PublicSyncState = PublicSyncState(
    activeSession = activeSession,
    modes = modes,
    sessions = sessions,
    distractionEvents = distractionEvents,
    settings = normalizeSyncedSettings(settings, updatedAt),
    mascot = normalizeMascotState(mascot),
    updatedAt = updatedAt,
)

fun PublicSyncState.toSyncState(appliedMutationIds: List<String> = emptyList()): SyncState = SyncState(
    activeSession = activeSession,
    modes = modes,
    sessions = sessions,
    distractionEvents = distractionEvents,
    settings = normalizeSyncedSettings(settings, updatedAt),
    mascot = normalizeMascotState(mascot),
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

data class SyncStatusInfo(
    val status: SyncConnectionStatus = SyncConnectionStatus.DISCONNECTED,
    val error: String? = null,
)

data class PixelIconOption(
    val id: String,
    val label: String,
)

val PIXEL_ICON_CATALOG: List<PixelIconOption> = listOf(
    PixelIconOption("book", "Книга"),
    PixelIconOption("code", "Код"),
    PixelIconOption("lightning", "Рывок"),
    PixelIconOption("flame", "Огонь"),
    PixelIconOption("gamepad-off", "Без игр"),
    PixelIconOption("music", "Музыка"),
    PixelIconOption("chess-knight", "Логика"),
    PixelIconOption("star", "Звезда"),
    PixelIconOption("flask", "Наука"),
    PixelIconOption("pencil", "Заметки"),
    PixelIconOption("clock", "Тайминг"),
    PixelIconOption("target", "Цель"),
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
    settings = SyncedSettings(
        themeId = "new-year",
        colorScheme = "light",
        interfaceStyle = "glass",
        dailyGoalMinutes = DEFAULT_DAILY_GOAL_MINUTES,
        ambientSound = DEFAULT_AMBIENT_SOUND,
        ambientVolume = DEFAULT_AMBIENT_VOLUME,
        antiDistractionEnabled = true,
        snoozeMinutes = 5,
        minimizeOnReturn = true,
        distractionRules = defaultDistractionRules(),
        updatedAt = nowIso,
    ),
    mascot = MascotState(),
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
    ): SyncMutation {
        val cleanNote = normalizeSessionNote(note)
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
            },
        )
    }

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
        interfaceStyle: String? = null,
        dailyGoalMinutes: Int? = null,
        ambientSound: String? = null,
        ambientVolume: Double? = null,
        antiDistractionEnabled: Boolean? = null,
        snoozeMinutes: Int? = null,
        minimizeOnReturn: Boolean? = null,
        distractionRules: List<DistractionRule>? = null,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "settings:update",
        payload = buildJsonObject {
            put("updatedAt", JsonPrimitive(updatedAt))
            if (themeId != null) put("themeId", themeId)
            if (colorScheme != null) put("colorScheme", colorScheme)
            if (interfaceStyle != null) put("interfaceStyle", interfaceStyle)
            if (dailyGoalMinutes != null) put("dailyGoalMinutes", dailyGoalMinutes)
            if (ambientSound != null) put("ambientSound", ambientSound)
            if (ambientVolume != null) put("ambientVolume", ambientVolume)
            if (antiDistractionEnabled != null) put("antiDistractionEnabled", antiDistractionEnabled)
            if (snoozeMinutes != null) put("snoozeMinutes", snoozeMinutes)
            if (minimizeOnReturn != null) put("minimizeOnReturn", minimizeOnReturn)
            if (distractionRules != null) {
                put("distractionRules", AppJson.encodeToJsonElement(distractionRules))
            }
        },
    )

    fun mascotRename(
        id: String,
        timestamp: String,
        clientId: String,
        name: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "mascot:rename",
        payload = buildJsonObject {
            put("name", name)
        },
    )

    fun mascotCustomize(
        id: String,
        timestamp: String,
        clientId: String,
        flameColor: String? = null,
        accessory: String? = null,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "mascot:customize",
        payload = buildJsonObject {
            if (flameColor != null) put("flameColor", flameColor)
            if (accessory != null) put("accessory", accessory)
        },
    )

    fun mascotFeed(
        id: String,
        timestamp: String,
        clientId: String,
        fedAt: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "mascot:feed",
        payload = buildJsonObject {
            put("fedAt", fedAt)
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
