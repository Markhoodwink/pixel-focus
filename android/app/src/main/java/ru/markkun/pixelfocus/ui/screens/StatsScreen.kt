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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelCard
import ru.markkun.pixelfocus.ui.components.PixelIcon
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@Composable
fun StatsScreen(uiState: MainUiState) {
    val c = LocalPixelColors.current
    val stats = uiState.stats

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
                Column {
                    Text(
                        text = "Текущая серия",
                        color = c.textMuted,
                        fontFamily = PixelifyFontFamily,
                        fontSize = 13.sp,
                    )
                    Text(
                        text = "${stats.currentStreakDays} ${Formatters.pluralizeRu(stats.currentStreakDays, "день", "дня", "дней")}",
                        color = c.text,
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = "Лучшая серия",
                        color = c.textMuted,
                        fontFamily = PixelifyFontFamily,
                        fontSize = 13.sp,
                    )
                    Text(
                        text = "${stats.bestStreakDays} ${Formatters.pluralizeRu(stats.bestStreakDays, "день", "дня", "дней")}",
                        color = c.text,
                        fontFamily = PixelifyFontFamily,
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
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                )
                Text(
                    text = "${stats.totalCompletedSessions} сессий",
                    color = c.textMuted,
                    fontFamily = PixelifyFontFamily,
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

        // График за 14 дней
        PixelCard(alt = true) {
            Text(
                text = "Последние 14 дней",
                color = c.text,
                fontFamily = PixelifyFontFamily,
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
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .fillMaxHeight(if (point.totalSec > 0) fraction else 0.06f)
                                    .background(if (point.totalSec > 0) c.accent else c.heatmap0)
                                    .border(1.dp, c.border),
                            )
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = point.label,
                            color = c.textMuted,
                            fontFamily = PixelifyFontFamily,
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
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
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
                DisciplineTile("Отбито", stats.discipline.resistedCount, c.success, Modifier.weight(1f))
                DisciplineTile("Отложено", stats.discipline.snoozedCount, c.warning, Modifier.weight(1f))
                DisciplineTile("Сорвано", stats.discipline.brokenCount, c.danger, Modifier.weight(1f))
            }
        }

        // Разбивка по режимам
        PixelCard(alt = true) {
            Text(
                text = "По пользовательским режимам",
                color = c.text,
                fontFamily = PixelifyFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp,
            )
            Spacer(Modifier.height(8.dp))
            if (stats.modeBreakdown.isEmpty()) {
                Text(
                    text = "Завершённых сессий длительностью от 1 минуты пока нет.",
                    color = c.textMuted,
                    fontFamily = PixelifyFontFamily,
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
                                color = c.text,
                                fontFamily = PixelifyFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                        }
                        Text(
                            text = "${Formatters.formatShortDurationRu(item.totalSec)} · ${item.percent}%",
                            color = c.textMuted,
                            fontFamily = PixelifyFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun KpiCard(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
) {
    val c = LocalPixelColors.current
    PixelCard(alt = true, modifier = modifier) {
        Text(
            text = label,
            color = c.textMuted,
            fontFamily = PixelifyFontFamily,
            fontSize = 13.sp,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = value,
            color = c.text,
            fontFamily = PixelifyFontFamily,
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
    val c = LocalPixelColors.current
    Column(
        modifier = modifier
            .background(c.surface)
            .border(2.dp, c.border)
            .padding(10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = count.toString(),
            color = accentColor,
            fontFamily = PixelifyFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 20.sp,
        )
        Text(
            text = label,
            color = c.textMuted,
            fontFamily = PixelifyFontFamily,
            fontSize = 13.sp,
        )
    }
}
