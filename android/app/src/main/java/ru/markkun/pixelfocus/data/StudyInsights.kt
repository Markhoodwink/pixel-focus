package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.util.Locale
import kotlin.math.roundToInt
import kotlinx.serialization.Serializable

@Immutable
@Serializable
data class StudyInsight(
    val id: String,
    val category: String,
    val severity: String,
    val priority: Int,
    val title: String,
    val message: String,
    val metricBadge: String? = null,
)

object StudyInsights {
    private val TIME_WINDOW_LABELS = mapOf(
        "morning" to "утро (06:00–11:59)",
        "afternoon" to "день (12:00–17:59)",
        "evening" to "вечер (18:00–22:59)",
        "night" to "ночь (23:00–05:59)",
    )

    private fun resolveBucketId(hour: Int): String = when (hour) {
        in 6..11 -> "morning"
        in 12..17 -> "afternoon"
        in 18..22 -> "evening"
        else -> "night"
    }

    private fun parseInstant(iso: String?): Instant? =
        if (iso.isNullOrBlank()) null else runCatching { Instant.parse(iso) }.getOrNull()

    fun formatHmRu(totalMinutes: Int): String {
        val mins = maxOf(0, totalMinutes)
        val hours = mins / 60
        val rem = mins % 60
        return when {
            hours == 0 -> "$rem мин"
            rem == 0 -> "$hours ч"
            else -> "$hours ч $rem мин"
        }
    }

    fun computeStudyInsights(
        sessions: List<FocusSession>,
        @Suppress("UNUSED_PARAMETER") distractionEvents: List<DistractionEvent>,
        modes: List<FocusMode>,
        dailyGoalMinutes: Int,
        dailyFatigueMinutes: Int = DEFAULT_DAILY_FATIGUE_MINUTES,
        activeSession: ActiveSession? = null,
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
        nowMs: Long = System.currentTimeMillis(),
    ): List<StudyInsight> {
        val min7Date = today.minusDays(6)
        val min14Date = today.minusDays(13)
        val min21Date = today.minusDays(20)
        val min28Date = today.minusDays(27)
        val min30Date = today.minusDays(29)

        val fatigueMin = normalizeDailyFatigueMinutes(dailyFatigueMinutes)
        val dailyGoalMin = normalizeDailyGoalMinutes(dailyGoalMinutes)

        val countable = sessions.filter { StatsCalculator.isCountableSession(it) }
        val nonCancelled = sessions.filter { it.status != "cancelled" }

        val dayTotals = mutableMapOf<LocalDate, Int>()
        var todaySec = 0
        var last7Sec = 0
        var w2Sec = 0
        var w3Sec = 0
        var w4Sec = 0
        var earliestDay: LocalDate? = null
        var lastActiveDay: LocalDate? = null

        val mode7Sec = mutableMapOf<String, Int>()
        val modeLastActiveDay = mutableMapOf<String, LocalDate>()

        for (s in countable) {
            val endDate = parseInstant(s.endedAt.ifBlank { s.startedAt })
                ?.atZone(zoneId)
                ?.toLocalDate()
                ?: today
            val sec = maxOf(0, s.elapsedSec)

            dayTotals[endDate] = (dayTotals[endDate] ?: 0) + sec
            if (earliestDay == null || endDate.isBefore(earliestDay)) earliestDay = endDate
            if (lastActiveDay == null || endDate.isAfter(lastActiveDay)) lastActiveDay = endDate

            if (endDate == today) todaySec += sec
            when {
                !endDate.isBefore(min7Date) && !endDate.isAfter(today) -> {
                    last7Sec += sec
                    mode7Sec[s.modeId] = (mode7Sec[s.modeId] ?: 0) + sec
                }
                !endDate.isBefore(min14Date) && endDate.isBefore(min7Date) -> w2Sec += sec
                !endDate.isBefore(min21Date) && endDate.isBefore(min14Date) -> w3Sec += sec
                !endDate.isBefore(min28Date) && endDate.isBefore(min21Date) -> w4Sec += sec
            }

            val prevModeDay = modeLastActiveDay[s.modeId]
            if (prevModeDay == null || endDate.isAfter(prevModeDay)) {
                modeLastActiveDay[s.modeId] = endDate
            }
        }

        val activePhase = StudyCycles.resolveSessionPhase(activeSession)
        val activeFocusSec = if (activeSession != null && activePhase == "focus") {
            StateReducer.computeActiveElapsedSec(activeSession, nowMs)
        } else {
            0
        }
        val activeRecordId = activeSession?.let { StateReducer.getRoundRecordId(it) }
        val activeAlreadyRecorded = activeRecordId != null && sessions.any { it.id == activeRecordId }

        val todayWithActiveSec = todaySec + if (activeAlreadyRecorded) 0 else activeFocusSec
        val todayMinutes = todayWithActiveSec / 60

        val insights = mutableListOf<StudyInsight>()

        // 1. Перегруз за день (overwork_daily)
        if (todayMinutes >= fatigueMin) {
            insights.add(
                StudyInsight(
                    id = "overwork_daily",
                    category = "overwork_daily",
                    severity = "warning",
                    priority = 100,
                    title = "Порог усталости достигнут",
                    message = "Сегодня уже ${formatHmRu(todayMinutes)} чистого фокуса. После ${formatHmRu(fatigueMin)} усвоение материала резко падает — лучше остановиться и дать мозгу восстановиться до завтра.",
                    metricBadge = formatHmRu(todayMinutes),
                ),
            )
        }

        // 2. Длинный марафон без перерыва (continuous_overload)
        val windowStartMs = nowMs - 210L * 60_000L
        data class MarathonBlock(val startMs: Long, val endMs: Long, val sec: Int)
        val marathonBlocks = mutableListOf<MarathonBlock>()
        for (s in countable) {
            val endInst = parseInstant(s.endedAt.ifBlank { s.startedAt }) ?: continue
            val endMs = endInst.toEpochMilli()
            if (endMs < windowStartMs || endMs > nowMs + 60_000L) continue
            val sec = maxOf(0, s.elapsedSec)
            val startMs = parseInstant(s.startedAt)?.toEpochMilli() ?: (endMs - sec * 1000L)
            marathonBlocks.add(MarathonBlock(startMs, endMs, sec))
        }
        if (activeSession != null && activePhase == "focus" && activeFocusSec >= 60 && !activeAlreadyRecorded) {
            marathonBlocks.add(
                MarathonBlock(
                    startMs = nowMs - activeFocusSec * 1000L,
                    endMs = nowMs,
                    sec = activeFocusSec,
                ),
            )
        }
        marathonBlocks.sortBy { it.startMs }

        var maxClusterSec = 0
        var clusterSec = 0
        var clusterEndMs = Long.MIN_VALUE
        for (block in marathonBlocks) {
            if (clusterSec == 0 || (block.startMs - clusterEndMs) < 5L * 60_000L) {
                clusterSec += block.sec
                clusterEndMs = maxOf(clusterEndMs, block.endMs)
            } else {
                clusterSec = block.sec
                clusterEndMs = block.endMs
            }
            if (clusterSec > maxClusterSec) maxClusterSec = clusterSec
        }

        if (activeFocusSec >= 120 * 60 || maxClusterSec >= 150 * 60) {
            val marathonSec = maxOf(if (activeFocusSec >= 120 * 60) activeFocusSec else 0, maxClusterSec)
            val marathonMin = marathonSec / 60
            insights.add(
                StudyInsight(
                    id = "continuous_overload",
                    category = "continuous_overload",
                    severity = "warning",
                    priority = 90,
                    title = "Длинный марафон без отдыха",
                    message = "Ты работаешь уже ${formatHmRu(marathonMin)} почти без пауз. Сделай офлайн-перерыв на 15–20 минут вдали от экрана, чтобы вернуть ясность внимания.",
                    metricBadge = "$marathonMin мин подряд",
                ),
            )
        }

        // 3. Просадка недели / простой (weekly_slump / inactivity_gap)
        val last7Min = (last7Sec / 60.0).roundToInt()
        var priorWeeksCount = 0
        if (earliestDay != null) {
            for (endOffset in listOf(7L, 14L, 21L)) {
                if (!today.minusDays(endOffset).isBefore(earliestDay)) {
                    priorWeeksCount += 1
                }
            }
        }
        val safePriorWeeks = priorWeeksCount.coerceIn(1, 3)
        val baselineMin = (((w2Sec + w3Sec + w4Sec).toDouble() / safePriorWeeks) / 60.0).roundToInt()

        if (baselineMin >= 60 && last7Min <= baselineMin * 0.65) {
            val dropPct = (((baselineMin - last7Min).toDouble() / baselineMin.toDouble()) * 100.0).roundToInt()
            if (dropPct >= 35) {
                insights.add(
                    StudyInsight(
                        id = "weekly_slump",
                        category = "weekly_slump",
                        severity = "nudge",
                        priority = 75,
                        title = "Спад фокуса за неделю",
                        message = "За последние 7 дней ${formatHmRu(last7Min)} против твоей обычной нормы ${formatHmRu(baselineMin)} (−$dropPct%). Начни хотя бы с одного раунда 25/5, чтобы вернуть ритм.",
                        metricBadge = "−$dropPct%",
                    ),
                )
            }
        } else if (countable.size >= 3 && todayWithActiveSec == 0 && lastActiveDay != null) {
            val gapDays = ChronoUnit.DAYS.between(lastActiveDay, today).toInt()
            if (gapDays >= 2) {
                insights.add(
                    StudyInsight(
                        id = "inactivity_gap",
                        category = "inactivity_gap",
                        severity = "nudge",
                        priority = 74,
                        title = "Пауза в занятиях",
                        message = "Уже $gapDays ${Formatters.pluralizeRu(gapDays, "день", "дня", "дней")} без единой фокус-сессии. Запусти короткий блок 25/5, чтобы не растерять привычку.",
                        metricBadge = "$gapDays дн.",
                    ),
                )
            }
        }

        // 4. Поздняя усталость (late_night_fatigue)
        val nightSessions = mutableListOf<FocusSession>()
        val daySessions = mutableListOf<FocusSession>()
        for (s in nonCancelled) {
            val startZoned = parseInstant(s.startedAt.ifBlank { s.endedAt })?.atZone(zoneId) ?: continue
            val d = startZoned.toLocalDate()
            if (d.isBefore(min30Date) || d.isAfter(today)) continue
            val hour = startZoned.hour
            if (hour == 23 || hour in 0..4) {
                nightSessions.add(s)
            } else if (hour in 6..21) {
                daySessions.add(s)
            }
        }

        if (nightSessions.size >= 3 && daySessions.size >= 2) {
            fun isBroken(s: FocusSession): Boolean = s.hadBrokenDistraction || s.status == "broken"
            val nightBrokenRate = nightSessions.count { isBroken(it) }.toDouble() / nightSessions.size
            val dayBrokenRate = daySessions.count { isBroken(it) }.toDouble() / daySessions.size

            val ratedNight = nightSessions.mapNotNull { normalizeFocusQuality(it.focusQuality) }
            val ratedDay = daySessions.mapNotNull { normalizeFocusQuality(it.focusQuality) }
            val nightAvgQ = if (ratedNight.size >= 2) ratedNight.average() else null
            val dayAvgQ = if (ratedDay.size >= 2) ratedDay.average() else null

            val brokenWorse = (nightBrokenRate - dayBrokenRate) >= 0.15 && nightBrokenRate >= 0.25
            val qualityWorse = nightAvgQ != null && dayAvgQ != null && (dayAvgQ - nightAvgQ) >= 0.4

            if (brokenWorse || qualityWorse) {
                val nightBrokenPct = (nightBrokenRate * 100.0).roundToInt()
                val dayBrokenPct = (dayBrokenRate * 100.0).roundToInt()
                val detail = if (brokenWorse) {
                    "после 23:00 срывается $nightBrokenPct% сессий против $dayBrokenPct% днём"
                } else {
                    String.format(
                        Locale.US,
                        "качество фокуса ночью %.1f/3 против %.1f/3 днём",
                        nightAvgQ!!,
                        dayAvgQ!!,
                    )
                }
                insights.add(
                    StudyInsight(
                        id = "late_night_fatigue",
                        category = "late_night_fatigue",
                        severity = "nudge",
                        priority = 65,
                        title = "Поздняя усталость снижает фокус",
                        message = "За последние 30 дней $detail. Попробуй переносить сложные задачи на более ранние часы.",
                        metricBadge = "23:00–05:00",
                    ),
                )
            }
        }

        // 5. Перекос по предметам (subject_imbalance)
        if (modes.size >= 2 && last7Sec >= 3600) {
            var topMode: FocusMode? = null
            var topSec = 0
            for (m in modes) {
                val sec = mode7Sec[m.id] ?: 0
                if (sec > topSec) {
                    topSec = sec
                    topMode = m
                }
            }
            if (topMode != null && topSec > 0) {
                val topShare = ((topSec.toDouble() / last7Sec.toDouble()) * 100.0).roundToInt()
                if (topShare >= 80) {
                    var neglectedMode: FocusMode? = null
                    var maxDaysUnused = 0
                    for (m in modes) {
                        if (m.id == topMode.id) continue
                        val lastUsed = modeLastActiveDay[m.id]
                        val createdDay = parseInstant(m.createdAt)?.atZone(zoneId)?.toLocalDate()
                        val refDay = lastUsed ?: createdDay ?: continue
                        val daysUnused = ChronoUnit.DAYS.between(refDay, today).toInt()
                        if (daysUnused >= 4 && daysUnused > maxDaysUnused) {
                            maxDaysUnused = daysUnused
                            neglectedMode = m
                        }
                    }
                    if (neglectedMode != null) {
                        insights.add(
                            StudyInsight(
                                id = "subject_imbalance",
                                category = "subject_imbalance",
                                severity = "info",
                                priority = 55,
                                title = "Перекос по предметам",
                                message = "Всю неделю идёт «${topMode.name}» ($topShare%), а «${neglectedMode.name}» не открывался $maxDaysUnused ${Formatters.pluralizeRu(maxDaysUnused, "день", "дня", "дней")}.",
                                metricBadge = "$topShare%",
                            ),
                        )
                    }
                }
            }
        }

        // 6. Лучший протокол и пик продуктивности (best_protocol_peak)
        if (countable.size >= 6) {
            data class ProtoAcc(
                var count: Int = 0,
                var cleanCount: Int = 0,
                var qSum: Int = 0,
                var qCount: Int = 0,
            )
            val protoMap = mutableMapOf<String, ProtoAcc>()
            val bucketSec = mutableMapOf(
                "morning" to intArrayOf(0, 0),
                "afternoon" to intArrayOf(0, 0),
                "evening" to intArrayOf(0, 0),
                "night" to intArrayOf(0, 0),
            )

            for (s in countable) {
                val proto = StudyCycles.inferLegacySessionProtocol(s)
                val isClean = !s.hadBrokenDistraction && s.status != "broken"
                val q = normalizeFocusQuality(s.focusQuality)
                val acc = protoMap.getOrPut(proto) { ProtoAcc() }
                acc.count += 1
                if (isClean) acc.cleanCount += 1
                if (q != null) {
                    acc.qSum += q
                    acc.qCount += 1
                }

                val startZoned = parseInstant(s.startedAt.ifBlank { s.endedAt })?.atZone(zoneId)
                if (startZoned != null) {
                    val b = resolveBucketId(startZoned.hour)
                    bucketSec[b]?.let { arr ->
                        arr[0] += maxOf(0, s.elapsedSec)
                        arr[1] += 1
                    }
                }
            }

            data class BestProto(
                val protocol: String,
                val score: Double,
                val cleanPct: Int,
                val avgQ: Double?,
                val count: Int,
            )
            var bestProto: BestProto? = null
            for ((protocol, acc) in protoMap) {
                if (acc.count < 2) continue
                val cleanRate = acc.cleanCount.toDouble() / acc.count
                val avgQ = if (acc.qCount > 0) acc.qSum.toDouble() / acc.qCount else null
                val score = cleanRate * 0.6 + ((avgQ ?: 2.0) / 3.0) * 0.4
                if (bestProto == null || score > bestProto.score || (score == bestProto.score && acc.count > bestProto.count)) {
                    bestProto = BestProto(
                        protocol = protocol,
                        score = score,
                        cleanPct = (cleanRate * 100.0).roundToInt(),
                        avgQ = avgQ,
                        count = acc.count,
                    )
                }
            }

            var peakBucket: String? = null
            var peakSec = 0
            for (id in listOf("morning", "afternoon", "evening", "night")) {
                val arr = bucketSec[id] ?: continue
                if (arr[1] >= 2 && arr[0] > peakSec) {
                    peakSec = arr[0]
                    peakBucket = id
                }
            }

            if (bestProto != null && peakBucket != null) {
                val protoLabel = StudyCycles.formatProtocolShortLabel(bestProto.protocol)
                val qualClause = if (bestProto.avgQ != null) {
                    String.format(Locale.US, " и среднее качество %.1f/3", bestProto.avgQ)
                } else {
                    ""
                }
                insights.add(
                    StudyInsight(
                        id = "best_protocol_peak",
                        category = "best_protocol_peak",
                        severity = "info",
                        priority = 45,
                        title = "Лучший протокол и пик фокуса",
                        message = "Лучше всего работает «$protoLabel» (${bestProto.cleanPct}% чистых сессий$qualClause), а твой пик концентрации приходится на ${TIME_WINDOW_LABELS[peakBucket]}.",
                        metricBadge = protoLabel,
                    ),
                )
            }
        }

        // 7. Честный прогресс (positive_momentum)
        val goalSec = dailyGoalMin * 60
        var goalStreakDays = 0
        val yesterday = today.minusDays(1)
        var cursor: LocalDate? = when {
            (dayTotals[today] ?: 0) >= goalSec -> today
            (dayTotals[yesterday] ?: 0) >= goalSec -> yesterday
            else -> null
        }
        while (cursor != null && (dayTotals[cursor] ?: 0) >= goalSec) {
            goalStreakDays += 1
            cursor = cursor.minusDays(1)
        }

        val hasWeeklyGrowth = baselineMin >= 30 && last7Min >= 60 && last7Min >= baselineMin * 1.2
        if (hasWeeklyGrowth || goalStreakDays >= 3) {
            if (hasWeeklyGrowth) {
                val growthPct = (((last7Min - baselineMin).toDouble() / baselineMin.toDouble()) * 100.0).roundToInt()
                insights.add(
                    StudyInsight(
                        id = "positive_momentum",
                        category = "positive_momentum",
                        severity = "positive",
                        priority = 35,
                        title = "Отличный темп недели",
                        message = "За последние 7 дней набрано ${formatHmRu(last7Min)} — это на $growthPct% выше твоей обычной нормы (${formatHmRu(baselineMin)}).",
                        metricBadge = "+$growthPct%",
                    ),
                )
            } else {
                insights.add(
                    StudyInsight(
                        id = "positive_momentum",
                        category = "positive_momentum",
                        severity = "positive",
                        priority = 35,
                        title = "Стабильное выполнение цели",
                        message = "Дневная цель ($dailyGoalMin мин) выполнена уже $goalStreakDays ${Formatters.pluralizeRu(goalStreakDays, "день", "дня", "дней")} подряд — так держать!",
                        metricBadge = "$goalStreakDays дн. подряд",
                    ),
                )
            }
        }

        return insights.sortedByDescending { it.priority }
    }
}
