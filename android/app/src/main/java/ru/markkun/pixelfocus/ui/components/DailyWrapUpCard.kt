package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import ru.markkun.pixelfocus.data.DailyWrapUp
import ru.markkun.pixelfocus.data.DailyWrapUpHelpers
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.StatsCalculator
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun DailyWrapUpCard(
    sessions: List<FocusSession>,
    dailyWrapUps: Map<String, DailyWrapUp>,
    onOpenDate: (String) -> Unit,
) {
    val g = LocalGlassColors.current
    val innerShape = remember { RoundedCornerShape(10.dp) }
    val today = remember { LocalDate.now() }
    val from = remember(today) { today.minusDays(6) }
    val todayKey = today.toString()

    val summary = remember(dailyWrapUps, from, today) {
        DailyWrapUpHelpers.computeOffTimerPeriodSummary(dailyWrapUps, from, today)
    }
    val (periodTimerSec, timerByDay) = remember(sessions, from, today) {
        val byDay = mutableMapOf<String, Int>()
        var total = 0
        val zone = ZoneId.systemDefault()
        for (s in sessions) {
            if (!StatsCalculator.isCountableSession(s)) continue
            val d = runCatching {
                Instant.parse(s.endedAt.ifBlank { s.startedAt }).atZone(zone).toLocalDate()
            }.getOrNull() ?: continue
            val key = d.toString()
            val sec = maxOf(0, s.elapsedSec)
            byDay[key] = (byDay[key] ?: 0) + sec
            if (!d.isBefore(from) && !d.isAfter(today)) {
                total += sec
            }
        }
        total to byDay
    }
    val recentWrapUps = remember(dailyWrapUps) {
        dailyWrapUps.values.sortedByDescending { it.dateKey }.take(10)
    }
    val offTimerSec = summary.offTimerTotalMin * 60

    GlassCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Итоги дня (7 дней)",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 16.sp,
                modifier = Modifier.weight(1f),
            )
            GlassButton(
                onClick = { onOpenDate(todayKey) },
                variant = GlassButtonVariant.SECONDARY,
                minHeight = 32.dp,
            ) {
                Text(
                    text = if (dailyWrapUps.containsKey(todayKey)) "Изменить" else "Записать",
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                )
            }
        }
        Spacer(Modifier.height(2.dp))
        Text(
            text = "Вне таймера хранится отдельно от точного времени таймера",
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 12.sp,
        )
        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            WrapMiniTile(
                title = "Таймер",
                value = Formatters.formatShortDurationRu(periodTimerSec),
                sub = "подтверждено",
                modifier = Modifier.weight(1f),
            )
            WrapMiniTile(
                title = "Вне таймера",
                value = Formatters.formatShortDurationRu(offTimerSec),
                sub = "по памяти",
                modifier = Modifier.weight(1f),
            )
            WrapMiniTile(
                title = "Итого",
                value = Formatters.formatShortDurationRu(periodTimerSec + offTimerSec),
                sub = "${summary.filledDaysCount}/${summary.totalDaysInRange} дн",
                modifier = Modifier.weight(1f),
            )
        }

        Spacer(Modifier.height(10.dp))
        if (recentWrapUps.isEmpty()) {
            Text(
                text = "Сохранённых итогов дня пока нет.",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                for (w in recentWrapUps) {
                    val tSec = timerByDay[w.dateKey] ?: 0
                    val oMin = w.offTimerEntries.sumOf { it.durationMin }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(innerShape)
                            .background(g.surfaceRaised, innerShape)
                            .border(1.dp, g.hairline, innerShape)
                            .clickable { onOpenDate(w.dateKey) }
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                            Text(
                                text = "${w.dateKey} · ${DailyWrapUpHelpers.formatOutcomeShortLabel(w.dayOutcome)} · ${DailyWrapUpHelpers.formatEnergyLabel(w.energyEvening)}",
                                color = g.text,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            if (w.mainResult.isNotBlank()) {
                                Text(
                                    text = w.mainResult,
                                    color = g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 11.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                        Text(
                            text = Formatters.formatShortDurationRu(tSec) + if (oMin > 0) " +${oMin}м" else "",
                            color = g.textSecondary,
                            fontFamily = GlassFontFamily,
                            fontSize = 11.sp,
                            maxLines = 1,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun WrapMiniTile(
    title: String,
    value: String,
    sub: String,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(10.dp) }
    Column(
        modifier = modifier
            .clip(shape)
            .background(g.surfaceRaised, shape)
            .border(1.dp, g.hairline, shape)
            .padding(8.dp),
    ) {
        Text(text = title, color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 11.sp, maxLines = 1)
        Spacer(Modifier.height(2.dp))
        Text(
            text = value,
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 13.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Text(text = sub, color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 10.sp, maxLines = 1)
    }
}
