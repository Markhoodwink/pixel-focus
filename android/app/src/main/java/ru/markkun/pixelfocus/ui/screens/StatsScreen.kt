package ru.markkun.pixelfocus.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.AchievementsSection
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelCard
import ru.markkun.pixelfocus.ui.components.PixelIcon
import ru.markkun.pixelfocus.ui.components.SessionJournalSection
import ru.markkun.pixelfocus.ui.components.rememberIsGlassStyle
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@Composable
fun StatsScreen(uiState: MainUiState) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val stats = uiState.stats
    val dailyGoal = uiState.dailyGoal

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            KpiCard(
                label = "Сегодня",
                value = Formatters.formatDurationRu(stats.todaySec),
                modifier = Modifier.weight(1f),
            )
            KpiCard(
                label = "За 7 дней",
                value = Formatters.formatDurationRu(stats.last7DaysSec),
                modifier = Modifier.weight(1f),
            )
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            KpiCard(
                label = "За 30 дней",
                value = Formatters.formatDurationRu(stats.last30DaysSec),
                modifier = Modifier.weight(1f),
            )
            KpiCard(
                label = "Всё время",
                value = Formatters.formatDurationRu(stats.allTimeSec),
                modifier = Modifier.weight(1f),
            )
        }

        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Цель дня: ${dailyGoal.todayMinutes} из ${dailyGoal.goalMinutes} мин",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    Text(
                        text = if (dailyGoal.todayGoalCompleted) {
                            "Дневная цель выполнена!"
                        } else {
                            "Осталось ${maxOf(0, dailyGoal.goalMinutes - dailyGoal.todayMinutes)} мин до цели"
                        },
                        color = if (isGlass) g.textMuted else c.textMuted,
                        fontFamily = font,
                        fontSize = 12.sp,
                    )
                }
                PixelBadge(
                    text = "${dailyGoal.todayGoalPercent}%",
                    tone = if (dailyGoal.todayGoalCompleted) PixelBadgeTone.SUCCESS else PixelBadgeTone.ACCENT,
                )
            }
            Spacer(Modifier.height(8.dp))
            val goalShape = RoundedCornerShape(if (isGlass) 999.dp else 0.dp)
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(10.dp)
                    .clip(goalShape)
                    .background(if (isGlass) g.ringTrack else c.surface, goalShape)
                    .border(if (isGlass) 1.dp else 1.5.dp, if (isGlass) g.borderBottom else c.border, goalShape),
            ) {
                val frac = (dailyGoal.todayGoalPercent / 100f).coerceIn(0f, 1f)
                if (frac > 0f) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(frac)
                            .fillMaxHeight()
                            .background(
                                brush = Brush.horizontalGradient(
                                    if (isGlass) listOf(g.ringStart, g.ringEnd) else listOf(c.accent, c.accent),
                                ),
                            ),
                    )
                }
            }
        }

        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        text = "Текущая серия",
                        color = if (isGlass) g.textMuted else c.textMuted,
                        fontFamily = font,
                        fontSize = 13.sp,
                    )
                    Text(
                        text = "${stats.currentStreakDays} ${Formatters.pluralizeRu(stats.currentStreakDays, "день", "дня", "дней")}",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = "Лучшая серия",
                        color = if (isGlass) g.textMuted else c.textMuted,
                        fontFamily = font,
                        fontSize = 13.sp,
                    )
                    Text(
                        text = "${stats.bestStreakDays} ${Formatters.pluralizeRu(stats.bestStreakDays, "день", "дня", "дней")}",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                    )
                }
            }
        }

        // Тепловая карта 12 недель (12 столбцов × 7 строк)
        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Календарь активности (12 недель)",
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                )
                Text(
                    text = "${stats.totalCompletedSessions} сессий",
                    color = if (isGlass) g.textMuted else c.textMuted,
                    fontFamily = font,
                    fontSize = 13.sp,
                )
            }
            Spacer(Modifier.height(10.dp))

            val weeks = stats.heatmapDays.chunked(7)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                for (week in weeks) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        for (day in week) {
                            if (isGlass) {
                                val cellColor = when (day.level) {
                                    1 -> g.accent.copy(alpha = 0.26f)
                                    2 -> g.accent.copy(alpha = 0.50f)
                                    3 -> g.accent.copy(alpha = 0.76f)
                                    4 -> g.accent
                                    else -> g.insetBg
                                }
                                val cellShape = RoundedCornerShape(4.dp)
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(14.dp)
                                        .clip(cellShape)
                                        .background(cellColor, cellShape)
                                        .then(
                                            if (day.level == 0) {
                                                Modifier.border(
                                                    0.5.dp,
                                                    g.borderBottom.copy(alpha = 0.28f),
                                                    cellShape,
                                                )
                                            } else {
                                                Modifier
                                            },
                                        ),
                                )
                            } else {
                                val cellColor = when (day.level) {
                                    1 -> c.heatmap1
                                    2 -> c.heatmap2
                                    3 -> c.heatmap3
                                    4 -> c.heatmap4
                                    else -> c.heatmap0
                                }
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(14.dp)
                                        .background(cellColor)
                                        .border(1.dp, c.border),
                                )
                            }
                        }
                    }
                }
            }
        }

        // График за 14 дней
        PixelCard(alt = true) {
            Text(
                text = "Последние 14 дней",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp,
            )
            Spacer(Modifier.height(10.dp))

            val maxSec = maxOf(60, stats.dailyBars.maxOfOrNull { it.totalSec } ?: 60)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(110.dp),
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                verticalAlignment = Alignment.Bottom,
            ) {
                for (point in stats.dailyBars) {
                    val fraction = (point.totalSec.toFloat() / maxSec.toFloat()).coerceIn(0.05f, 1f)
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Bottom,
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .weight(1f),
                            contentAlignment = Alignment.BottomCenter,
                        ) {
                            if (isGlass) {
                                val barShape = RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp)
                                val barBrush = if (point.totalSec > 0) {
                                    Brush.verticalGradient(listOf(g.ringStart, g.ringEnd))
                                } else {
                                    Brush.verticalGradient(listOf(g.insetBg, g.insetBg))
                                }
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .fillMaxHeight(if (point.totalSec > 0) fraction else 0.06f)
                                        .clip(barShape)
                                        .background(barBrush, barShape),
                                )
                            } else {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .fillMaxHeight(if (point.totalSec > 0) fraction else 0.06f)
                                        .background(if (point.totalSec > 0) c.accent else c.heatmap0)
                                        .border(1.dp, c.border),
                                )
                            }
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = point.label,
                            color = if (isGlass) g.textMuted else c.textMuted,
                            fontFamily = font,
                            fontSize = 10.sp,
                        )
                    }
                }
            }
        }

        // Дисциплина и анти-отвлечения
        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Дисциплина и анти-отвлечения",
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                )
                PixelBadge(
                    text = "${stats.discipline.cleanPercent}% чистых",
                    tone = if (stats.discipline.cleanPercent >= 80) PixelBadgeTone.SUCCESS else PixelBadgeTone.WARNING,
                )
            }
            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                DisciplineTile("Отбито", stats.discipline.resistedCount, if (isGlass) g.success else c.success, Modifier.weight(1f))
                DisciplineTile("Отложено", stats.discipline.snoozedCount, if (isGlass) g.warning else c.warning, Modifier.weight(1f))
                DisciplineTile("Сорвано", stats.discipline.brokenCount, if (isGlass) g.danger else c.danger, Modifier.weight(1f))
            }
        }

        // Разбивка по режимам
        PixelCard(alt = true) {
            Text(
                text = "По пользовательским режимам",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp,
            )
            Spacer(Modifier.height(8.dp))
            if (stats.modeBreakdown.isEmpty()) {
                Text(
                    text = "Завершённых сессий длительностью от 1 минуты пока нет.",
                    color = if (isGlass) g.textMuted else c.textMuted,
                    fontFamily = font,
                    fontSize = 14.sp,
                )
            } else {
                for (item in stats.modeBreakdown) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            PixelIcon(id = item.modeIcon, sizeDp = 18.dp)
                            Text(
                                text = "${item.modeName} (${item.sessionCount})",
                                color = if (isGlass) g.text else c.text,
                                fontFamily = font,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                        }
                        Text(
                            text = "${Formatters.formatShortDurationRu(item.totalSec)} · ${item.percent}%",
                            color = if (isGlass) g.textMuted else c.textMuted,
                            fontFamily = font,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                        )
                    }
                }
            }
        }

        AchievementsSection(achievements = uiState.achievements)

        SessionJournalSection(recentSessions = uiState.recentSessions)
    }
}

@Composable
private fun KpiCard(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    PixelCard(alt = true, modifier = modifier) {
        Text(
            text = label,
            color = if (isGlass) g.textMuted else c.textMuted,
            fontFamily = font,
            fontSize = 13.sp,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = value,
            color = if (isGlass) g.text else c.text,
            fontFamily = font,
            fontWeight = FontWeight.Bold,
            fontSize = 18.sp,
        )
    }
}

@Composable
private fun DisciplineTile(
    label: String,
    count: Int,
    accentColor: androidx.compose.ui.graphics.Color,
    modifier: Modifier = Modifier,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val shape = RoundedCornerShape(if (isGlass) 14.dp else 0.dp)
    Column(
        modifier = modifier
            .clip(shape)
            .background(if (isGlass) g.insetBg else c.surface, shape)
            .border(if (isGlass) 1.dp else 2.dp, if (isGlass) g.borderBottom else c.border, shape)
            .padding(10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = count.toString(),
            color = accentColor,
            fontFamily = font,
            fontWeight = FontWeight.Bold,
            fontSize = 20.sp,
        )
        Text(
            text = label,
            color = if (isGlass) g.textMuted else c.textMuted,
            fontFamily = font,
            fontSize = 13.sp,
        )
    }
}
