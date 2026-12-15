package ru.markkun.pixelfocus.data

import kotlin.math.roundToInt

data class MascotStageInfo(
    val id: String,
    val label: String,
    val minHours: Int,
    val description: String,
)

data class MascotHeatTierInfo(
    val id: String,
    val label: String,
    val minMinutes: Int,
    val description: String,
)

data class MascotFlameColorMeta(
    val id: String,
    val label: String,
    val requirement: String,
    val swatches: List<Long>,
)

data class MascotAccessoryMeta(
    val id: String,
    val label: String,
    val requirement: String,
)

data class MascotUnlocks(
    val colors: Map<String, Boolean>,
    val accessories: Map<String, Boolean>,
)

data class MascotStageResult(
    val stage: MascotStageInfo,
    val stageIndex: Int,
    val nextStage: MascotStageInfo?,
    val focusHours: Double,
    val nextStageHours: Int?,
    val stageProgressPercent: Int,
)

data class MascotProgressSummary(
    val stage: MascotStageInfo,
    val stageIndex: Int,
    val nextStage: MascotStageInfo?,
    val focusHours: Double,
    val nextStageHours: Int?,
    val stageProgressPercent: Int,
    val effectiveXp: Int,
    val unlocks: MascotUnlocks,
    val heatTier: MascotHeatTierInfo,
)

object MascotProgression {
    val MASCOT_STAGES: List<MascotStageInfo> = listOf(
        MascotStageInfo("spark", "Искра", 0, "Маленький дерзкий огонёк, только разгорается."),
        MascotStageInfo("ember", "Огонёк", 1, "Уверенный живой уголёк — уже пережил первый час."),
        MascotStageInfo("torch", "Факел", 5, "Ровный факел фокуса, которому лень нипочём."),
        MascotStageInfo("campfire", "Костерок", 15, "Уютный костёр, греющий даже в дедлайн."),
        MascotStageInfo("keeper", "Хранитель пламени", 40, "Закалённый дух дисциплины со стабильным ядром."),
        MascotStageInfo("solar_spirit", "Солнечный дух", 100, "Легендарное белое пламя сточасового мастера."),
    )

    val MASCOT_HEAT_TIERS: List<MascotHeatTierInfo> = listOf(
        MascotHeatTierInfo("warmup", "Разогрев", 0, "Компактное живое пламя на старте сессии (0–15 мин)."),
        MascotHeatTierInfo("steady", "Ровное пламя", 15, "Уверенный огонь, сосредоточенный взгляд и тёплые искры (15–45 мин)."),
        MascotHeatTierInfo("hyperfocus", "Гиперфокус", 45, "Бело-золотое ядро, пиксельная аура и поток искр (45+ мин)."),
    )

    val MASCOT_FLAME_COLORS: List<MascotFlameColorMeta> = listOf(
        MascotFlameColorMeta(
            id = "classic",
            label = "Классический огонь",
            requirement = "Открыт с самого начала",
            swatches = listOf(0xFFFF4D1AL, 0xFFFFB703L, 0xFFFFF7D6L),
        ),
        MascotFlameColorMeta(
            id = "ice",
            label = "Ледяное пламя",
            requirement = "Завершите 3 фокус-сессии (от 1 мин)",
            swatches = listOf(0xFF2563EBL, 0xFF60A5FAL, 0xFFECFEFFL),
        ),
        MascotFlameColorMeta(
            id = "emerald",
            label = "Изумрудное пламя",
            requirement = "Наберите 5 часов общего фокуса",
            swatches = listOf(0xFF059669L, 0xFF34D399L, 0xFFECFDF5L),
        ),
        MascotFlameColorMeta(
            id = "neon",
            label = "Неоновый разряд",
            requirement = "Сделайте серию из 3 дней подряд",
            swatches = listOf(0xFF9333EAL, 0xFFE879F9L, 0xFFFDF4FFL),
        ),
        MascotFlameColorMeta(
            id = "solar",
            label = "Белое ядро",
            requirement = "Сессия на 60+ минут или 20 часов общего фокуса",
            swatches = listOf(0xFFF59E0BL, 0xFFFDE047L, 0xFFFFFFFFL),
        ),
    )

    val MASCOT_ACCESSORIES: List<MascotAccessoryMeta> = listOf(
        MascotAccessoryMeta("none", "Без аксессуара", "Доступно по умолчанию"),
        MascotAccessoryMeta("scarf", "Зимний шарф", "Завершите сессию от 15 минут"),
        MascotAccessoryMeta("glasses", "Умные очки", "Завершите сессию от 45 минут"),
        MascotAccessoryMeta("headphones", "Наушники", "Наберите 5 часов общего фокуса"),
        MascotAccessoryMeta("helmet", "Шлем дисциплины", "Отбейте 15 отвлечений в анти-деградации"),
        MascotAccessoryMeta("crown", "Корона серии", "Держите лучшую серию 7 дней подряд"),
    )

    fun computeMascotHeatTier(elapsedSec: Int): MascotHeatTierInfo {
        val safe = maxOf(0, elapsedSec)
        return when {
            safe >= 45 * 60 -> MASCOT_HEAT_TIERS[2]
            safe >= 15 * 60 -> MASCOT_HEAT_TIERS[1]
            else -> MASCOT_HEAT_TIERS[0]
        }
    }

    fun computeMascotStage(allTimeSec: Int): MascotStageResult {
        val focusHours = maxOf(0.0, allTimeSec.toDouble() / 3600.0)
        var stageIndex = 0
        for (i in MASCOT_STAGES.indices) {
            if (focusHours >= MASCOT_STAGES[i].minHours) {
                stageIndex = i
            }
        }
        val stage = MASCOT_STAGES[stageIndex]
        val nextStage = if (stageIndex + 1 < MASCOT_STAGES.size) MASCOT_STAGES[stageIndex + 1] else null
        val nextStageHours = nextStage?.minHours

        val stageProgressPercent = if (nextStage != null) {
            val span = maxOf(0.01, (nextStage.minHours - stage.minHours).toDouble())
            (((focusHours - stage.minHours) / span) * 100.0).roundToInt().coerceIn(0, 100)
        } else {
            100
        }

        return MascotStageResult(
            stage = stage,
            stageIndex = stageIndex,
            nextStage = nextStage,
            focusHours = focusHours,
            nextStageHours = nextStageHours,
            stageProgressPercent = stageProgressPercent,
        )
    }

    fun computeMascotUnlocks(
        sessions: List<FocusSession>,
        distractionEvents: List<DistractionEvent>,
        precomputedStats: FocusStatsSummary? = null,
    ): MascotUnlocks {
        val stats = precomputedStats ?: StatsCalculator.computeFocusStats(sessions, distractionEvents, emptyList())
        val countable = sessions.filter { StatsCalculator.isCountableSession(it) }
        val has15MinSession = countable.any { it.elapsedSec >= 15 * 60 }
        val has45MinSession = countable.any { it.elapsedSec >= 45 * 60 }
        val has60MinSession = countable.any { it.elapsedSec >= 60 * 60 }
        val totalHours = stats.allTimeSec.toDouble() / 3600.0

        return MascotUnlocks(
            colors = mapOf(
                "classic" to true,
                "ice" to (stats.totalCompletedSessions >= 3),
                "emerald" to (totalHours >= 5.0),
                "neon" to (stats.bestStreakDays >= 3),
                "solar" to (has60MinSession || totalHours >= 20.0),
            ),
            accessories = mapOf(
                "none" to true,
                "scarf" to has15MinSession,
                "glasses" to has45MinSession,
                "headphones" to (totalHours >= 5.0),
                "helmet" to (stats.discipline.resistedCount >= 15),
                "crown" to (stats.bestStreakDays >= 7),
            ),
        )
    }

    fun isFlameColorUnlocked(color: String, unlocks: MascotUnlocks): Boolean =
        unlocks.colors[color] == true

    fun isAccessoryUnlocked(accessory: String, unlocks: MascotUnlocks): Boolean =
        unlocks.accessories[accessory] == true

    fun computeMascotProgress(
        state: PublicSyncState,
        nowMs: Long = System.currentTimeMillis(),
    ): MascotProgressSummary {
        val stats = StatsCalculator.computeFocusStats(
            sessions = state.sessions,
            distractionEvents = state.distractionEvents,
            modes = state.modes,
        )
        val stageMeta = computeMascotStage(stats.allTimeSec)
        val unlocks = computeMascotUnlocks(state.sessions, state.distractionEvents, stats)
        val mascot = normalizeMascotState(state.mascot)

        val derivedHistoryXp =
            (stats.allTimeSec / 60) * 2 +
                stats.bestStreakDays * 25 +
                stats.discipline.resistedCount * 5 +
                mascot.totalFeeds * 15
        val effectiveXp = maxOf(mascot.totalXp, derivedHistoryXp)

        val active = state.activeSession
        val elapsed = if (active != null) {
            StateReducer.computeActiveElapsedSec(active, nowMs)
        } else {
            0
        }
        val heatTier = computeMascotHeatTier(elapsed)

        return MascotProgressSummary(
            stage = stageMeta.stage,
            stageIndex = stageMeta.stageIndex,
            nextStage = stageMeta.nextStage,
            focusHours = stageMeta.focusHours,
            nextStageHours = stageMeta.nextStageHours,
            stageProgressPercent = stageMeta.stageProgressPercent,
            effectiveXp = effectiveXp,
            unlocks = unlocks,
            heatTier = heatTier,
        )
    }
}
