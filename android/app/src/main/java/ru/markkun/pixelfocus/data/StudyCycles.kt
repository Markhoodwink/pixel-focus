package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import kotlin.math.roundToInt

@Immutable
data class StudyProtocolPreset(
    val id: String,
    val shortLabel: String,
    val name: String,
    val hint: String,
    val timerKind: String,
    val config: CustomCycleConfig? = null,
)

@Immutable
data class BreakDurationResult(
    val durationSec: Int,
    val isLongBreak: Boolean,
)

@Immutable
data class ResolvedModeProtocol(
    val protocol: String,
    val customCycle: CustomCycleConfig,
    val durationMinutes: Int,
)

object StudyCycles {
    val DEFAULT_CUSTOM_CYCLE = CustomCycleConfig(
        focusMin = 40,
        shortBreakMin = 8,
        longBreakMin = 20,
        roundsBeforeLongBreak = 3,
    )

    val PRESETS: List<StudyProtocolPreset> = listOf(
        StudyProtocolPreset(
            id = "pomodoro_25_5",
            shortLabel = "25/5",
            name = "Классический 25/5",
            hint = "Классический Помодоро: 25 мин фокус · 5 мин отдых · длинный 15 мин после 4 раундов.",
            timerKind = "timer",
            config = CustomCycleConfig(focusMin = 25, shortBreakMin = 5, longBreakMin = 15, roundsBeforeLongBreak = 4),
        ),
        StudyProtocolPreset(
            id = "deep_50_10",
            shortLabel = "50/10",
            name = "Глубокий 50/10",
            hint = "Глубокий блок: 50 мин фокус · 10 мин отдых · длинный 20 мин после 3 раундов.",
            timerKind = "timer",
            config = CustomCycleConfig(focusMin = 50, shortBreakMin = 10, longBreakMin = 20, roundsBeforeLongBreak = 3),
        ),
        StudyProtocolPreset(
            id = "ultradian_90_20",
            shortLabel = "90/20",
            name = "Ультрадианный 90/20",
            hint = "Ультрадианный ритм: 90 мин глубокой работы · 20 мин отдых · длинный 30 мин после 2 раундов.",
            timerKind = "timer",
            config = CustomCycleConfig(focusMin = 90, shortBreakMin = 20, longBreakMin = 30, roundsBeforeLongBreak = 2),
        ),
        StudyProtocolPreset(
            id = "flowmodoro",
            shortLabel = "Поток ÷5",
            name = "Flowmodoro (÷5)",
            hint = "Отсчёт вверх без обрыва потока: отдых равен 1/5 от времени фокуса (от 2 до 45 мин).",
            timerKind = "stopwatch",
            config = null,
        ),
        StudyProtocolPreset(
            id = "custom_cycle",
            shortLabel = "Свой",
            name = "Свой цикл",
            hint = "Собственный ритм фокуса, коротких и длинных перерывов.",
            timerKind = "timer",
            config = DEFAULT_CUSTOM_CYCLE,
        ),
        StudyProtocolPreset(
            id = "stopwatch",
            shortLabel = "Секундомер",
            name = "Секундомер",
            hint = "Свободный секундомер без перерывов и ограничений по времени.",
            timerKind = "stopwatch",
            config = null,
        ),
    )

    private val PRESET_BY_ID: Map<String, StudyProtocolPreset> = PRESETS.associateBy { it.id }
    private val VALID_PROTOCOLS: Set<String> = PRESET_BY_ID.keys
    private val VALID_PHASES = setOf("focus", "awaiting_break", "break", "awaiting_next_focus")

    fun isValidProtocolId(value: String?): Boolean = value != null && value in VALID_PROTOCOLS

    fun normalizeProtocolId(value: String?, fallbackTimerKind: String = "timer"): String {
        if (isValidProtocolId(value)) return value!!
        return if (fallbackTimerKind == "stopwatch") "stopwatch" else "pomodoro_25_5"
    }

    fun normalizeCustomCycle(raw: CustomCycleConfig?): CustomCycleConfig {
        if (raw == null) return DEFAULT_CUSTOM_CYCLE.copy()
        return CustomCycleConfig(
            focusMin = raw.focusMin.coerceIn(1, 240),
            shortBreakMin = raw.shortBreakMin.coerceIn(1, 60),
            longBreakMin = raw.longBreakMin.coerceIn(1, 90),
            roundsBeforeLongBreak = raw.roundsBeforeLongBreak.coerceIn(1, 12),
        )
    }

    fun getPreset(protocol: String?): StudyProtocolPreset =
        PRESET_BY_ID[protocol] ?: PRESETS[0]

    fun resolveCycleConfig(protocol: String, customCycle: CustomCycleConfig? = null): CustomCycleConfig? {
        if (protocol == "flowmodoro" || protocol == "stopwatch") return null
        if (protocol == "custom_cycle") return normalizeCustomCycle(customCycle)
        return PRESET_BY_ID[protocol]?.config ?: PRESETS[0].config
    }

    fun computeFlowmodoroBreakMinutes(focusedSec: Int): Int {
        val safeSec = maxOf(0, focusedSec)
        val rawMinutes = (safeSec / 5.0 / 60.0).roundToInt()
        return rawMinutes.coerceIn(2, 45)
    }

    fun computeBreakDurationSec(
        protocol: String,
        roundIndex: Int,
        focusedSec: Int,
        customCycle: CustomCycleConfig? = null,
    ): BreakDurationResult {
        if (protocol == "flowmodoro") {
            val mins = computeFlowmodoroBreakMinutes(focusedSec)
            return BreakDurationResult(durationSec = mins * 60, isLongBreak = false)
        }
        if (protocol == "stopwatch") {
            return BreakDurationResult(durationSec = 5 * 60, isLongBreak = false)
        }
        val cfg = resolveCycleConfig(protocol, customCycle) ?: DEFAULT_CUSTOM_CYCLE
        val safeRound = maxOf(1, roundIndex)
        val isLongBreak = safeRound % cfg.roundsBeforeLongBreak == 0
        val mins = if (isLongBreak) cfg.longBreakMin else cfg.shortBreakMin
        return BreakDurationResult(durationSec = mins * 60, isLongBreak = isLongBreak)
    }

    fun resolveSessionPhase(session: ActiveSession?): String {
        val phase = session?.phase
        return if (phase != null && phase in VALID_PHASES) phase else "focus"
    }

    fun resolveSessionProtocol(session: ActiveSession): String {
        if (isValidProtocolId(session.protocol)) return session.protocol!!
        return if (session.timerKind == "stopwatch") "stopwatch" else "pomodoro_25_5"
    }

    fun isFocusShieldActive(session: ActiveSession?): Boolean {
        return session != null && session.status == "running" && resolveSessionPhase(session) == "focus"
    }

    fun isTimedStudyCycle(protocol: String?): Boolean {
        return protocol == "pomodoro_25_5" ||
            protocol == "deep_50_10" ||
            protocol == "ultradian_90_20" ||
            protocol == "custom_cycle"
    }

    fun isFocusOvertime(session: ActiveSession?): Boolean {
        return session != null &&
            resolveSessionPhase(session) == "focus" &&
            (session.overtimeAddedSec ?: 0) > 0
    }

    fun resolveProtocolFromMode(mode: FocusMode): ResolvedModeProtocol {
        val custom = normalizeCustomCycle(mode.customCycle)
        if (isValidProtocolId(mode.defaultProtocol)) {
            val proto = mode.defaultProtocol!!
            val cfg = resolveCycleConfig(proto, custom)
            return ResolvedModeProtocol(
                protocol = proto,
                customCycle = custom,
                durationMinutes = cfg?.focusMin ?: mode.defaultDurationMinutes,
            )
        }
        if (mode.defaultTimerKind == "stopwatch") {
            return ResolvedModeProtocol(
                protocol = "stopwatch",
                customCycle = custom,
                durationMinutes = mode.defaultDurationMinutes,
            )
        }
        return when (mode.defaultDurationMinutes) {
            25 -> ResolvedModeProtocol("pomodoro_25_5", custom, 25)
            50 -> ResolvedModeProtocol("deep_50_10", custom, 50)
            90 -> ResolvedModeProtocol("ultradian_90_20", custom, 90)
            else -> {
                val adjustedCustom = normalizeCustomCycle(
                    custom.copy(focusMin = mode.defaultDurationMinutes),
                )
                ResolvedModeProtocol("custom_cycle", adjustedCustom, adjustedCustom.focusMin)
            }
        }
    }

    fun formatProtocolShortLabel(protocol: String?): String {
        if (protocol == null) return "25/5"
        return PRESET_BY_ID[protocol]?.shortLabel ?: "25/5"
    }

    fun formatProtocolFullLabel(protocol: String?): String {
        if (protocol == null) return "Классический 25/5"
        return PRESET_BY_ID[protocol]?.name ?: "Классический 25/5"
    }

    fun formatFocusQualityLabel(quality: Int?): String = when (quality) {
        1 -> "Рассеянно"
        2 -> "Норм"
        3 -> "Глубокий поток"
        else -> "—"
    }

    fun inferLegacySessionProtocol(session: FocusSession): String {
        if (isValidProtocolId(session.protocol)) return session.protocol!!
        if (session.timerKind == "stopwatch") return "stopwatch"
        val mins = session.targetDurationSec?.let { (it / 60.0).roundToInt() } ?: 25
        return when (mins) {
            25 -> "pomodoro_25_5"
            50 -> "deep_50_10"
            90 -> "ultradian_90_20"
            else -> "custom_cycle"
        }
    }
}
