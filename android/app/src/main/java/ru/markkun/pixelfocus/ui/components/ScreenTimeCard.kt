package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.roundToInt
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.domain.ScreenTimeReport
import ru.markkun.pixelfocus.service.PermissionHelper
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun ScreenTimeCard(
    report: ScreenTimeReport?,
    todayFocusSec: Int,
    blockedPackages: Set<String>,
    onRefresh: () -> Unit,
    onAddToShield: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val context = LocalContext.current
    var showAllApps by remember { mutableStateOf(false) }

    GlassCard(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Экранное время (телефон)",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 16.sp,
                modifier = Modifier.weight(1f).padding(end = 8.dp),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (report?.hasPermission == true) {
                val btnShape = remember { RoundedCornerShape(7.dp) }
                Text(
                    text = "Обновить",
                    color = g.textSecondary,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                    modifier = Modifier
                        .clip(btnShape)
                        .background(g.surfaceRaised, btnShape)
                        .border(1.dp, g.hairline, btnShape)
                        .clickable { onRefresh() }
                        .padding(horizontal = 9.dp, vertical = 5.dp),
                )
            }
        }

        Spacer(Modifier.height(10.dp))

        if (report == null) {
            Text(
                text = "Считаем активность экрана за последние 7 дней…",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 13.sp,
            )
            return@GlassCard
        }

        if (!report.hasPermission) {
            Text(
                text = "Выдай доступ к статистике использования, чтобы видеть реальное экранное время и замечать приложения вроде TikTok или YouTube.",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 13.sp,
                lineHeight = 18.sp,
            )
            Spacer(Modifier.height(10.dp))
            GlassButton(
                onClick = { PermissionHelper.openUsageAccessSettings(context) },
                variant = GlassButtonVariant.PRIMARY,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = "Открыть доступ к статистике",
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 13.sp,
                )
            }
            return@GlassCard
        }

        val deltaText = if (report.yesterdayTotalSec >= 60) {
            val pct = (((report.todayTotalSec - report.yesterdayTotalSec).toDouble() / report.yesterdayTotalSec) * 100.0).roundToInt()
            val sign = if (pct > 0) "+" else ""
            "$sign$pct% ко вчера"
        } else {
            null
        }

        val tileShape = remember { RoundedCornerShape(10.dp) }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(tileShape)
                    .background(g.surfaceRaised, tileShape)
                    .border(1.dp, g.hairline, tileShape)
                    .padding(10.dp),
            ) {
                Text("Всего сегодня", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 11.sp)
                Spacer(Modifier.height(2.dp))
                Text(
                    text = Formatters.formatDurationRu(report.todayTotalSec),
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp,
                    maxLines = 1,
                )
                if (deltaText != null) {
                    Text(deltaText, color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 10.sp)
                }
            }

            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(tileShape)
                    .background(g.surfaceRaised, tileShape)
                    .border(1.dp, g.hairline, tileShape)
                    .padding(10.dp),
            ) {
                Text("Отвлекающие", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 11.sp)
                Spacer(Modifier.height(2.dp))
                Text(
                    text = Formatters.formatDurationRu(report.todayDistractingSec),
                    color = if (report.todayDistractingSec > 0) g.danger else g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp,
                    maxLines = 1,
                )
            }

            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(tileShape)
                    .background(g.surfaceRaised, tileShape)
                    .border(1.dp, g.hairline, tileShape)
                    .padding(10.dp),
            ) {
                Text("Фокус / экран", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 11.sp)
                Spacer(Modifier.height(2.dp))
                Text(
                    text = "${Formatters.formatShortDurationRu(todayFocusSec)} / ${Formatters.formatShortDurationRu(report.todayTotalSec)}",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                    maxLines = 1,
                )
            }
        }

        if (report.summaryInsight.isNotBlank()) {
            Spacer(Modifier.height(10.dp))
            Text(
                text = report.summaryInsight,
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
                lineHeight = 17.sp,
            )
        }

        if (report.dailyTotals.isNotEmpty()) {
            Spacer(Modifier.height(12.dp))
            Text("Последние 7 дней", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 11.sp)
            Spacer(Modifier.height(6.dp))
            val maxSec = maxOf(60, report.dailyTotals.maxOfOrNull { it.totalSec } ?: 60)
            val barShape = remember { RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp) }
            Row(
                modifier = Modifier.fillMaxWidth().height(74.dp),
                horizontalArrangement = Arrangement.spacedBy(5.dp),
                verticalAlignment = Alignment.Bottom,
            ) {
                for (day in report.dailyTotals) {
                    val isToday = day.dateKey == report.dateKey
                    val frac = if (day.totalSec > 0) (day.totalSec.toFloat() / maxSec.toFloat()).coerceIn(0.08f, 1f) else 0.05f
                    val distFrac = if (day.totalSec > 0) (day.distractingSec.toFloat() / day.totalSec.toFloat()).coerceIn(0f, 1f) else 0f
                    Column(
                        modifier = Modifier.weight(1f).fillMaxHeight(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Bottom,
                    ) {
                        Box(
                            modifier = Modifier.fillMaxWidth().weight(1f),
                            contentAlignment = Alignment.BottomCenter,
                        ) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .fillMaxHeight(frac)
                                    .clip(barShape)
                                    .background(if (isToday) g.accent.copy(alpha = 0.25f) else g.surfaceRaised, barShape)
                                    .border(1.dp, if (isToday) g.activeBorder else g.hairline, barShape),
                                contentAlignment = Alignment.BottomCenter,
                            ) {
                                if (distFrac > 0f) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .fillMaxHeight(distFrac)
                                            .background(g.danger.copy(alpha = 0.6f)),
                                    )
                                }
                            }
                        }
                        Spacer(Modifier.height(3.dp))
                        Text(
                            text = day.dateKey.takeLast(2),
                            color = if (isToday) g.text else g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 10.sp,
                        )
                    }
                }
            }
        }

        if (report.topApps.isNotEmpty()) {
            Spacer(Modifier.height(12.dp))
            Box(Modifier.fillMaxWidth().height(1.dp).background(g.hairline))
            Spacer(Modifier.height(10.dp))
            Text(
                text = "Топ приложений сегодня",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
            Spacer(Modifier.height(8.dp))

            val displayed = if (showAllApps) report.topApps else report.topApps.take(5)
            val maxAppSec = maxOf(60, displayed.maxOfOrNull { it.durationSec } ?: 60)
            val shieldBtnShape = remember { RoundedCornerShape(6.dp) }
            val trackShape = remember { RoundedCornerShape(999.dp) }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for (app in displayed) {
                    val isBlocked = blockedPackages.contains(app.packageName)
                    val barFrac = (app.durationSec.toFloat() / maxAppSec.toFloat()).coerceIn(0.05f, 1f)
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                modifier = Modifier.weight(1f).padding(end = 8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text(
                                    text = app.appName,
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 13.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f, fill = false),
                                )
                                if (app.isDistracting) {
                                    Text(
                                        text = "Отвлечение",
                                        color = g.danger,
                                        fontFamily = GlassFontFamily,
                                        fontSize = 10.sp,
                                        maxLines = 1,
                                    )
                                }
                            }
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = Formatters.formatShortDurationRu(app.durationSec),
                                    color = g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 12.sp,
                                )
                                if (app.isDistracting && !isBlocked) {
                                    Text(
                                        text = "+ В щит",
                                        color = g.accent,
                                        fontFamily = GlassFontFamily,
                                        fontWeight = FontWeight.Medium,
                                        fontSize = 11.sp,
                                        modifier = Modifier
                                            .clip(shieldBtnShape)
                                            .background(g.chipActiveBg, shieldBtnShape)
                                            .border(1.dp, g.chipActiveBorder, shieldBtnShape)
                                            .clickable { onAddToShield(app.packageName) }
                                            .padding(horizontal = 7.dp, vertical = 3.dp),
                                    )
                                }
                            }
                        }
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(4.dp)
                                .clip(trackShape)
                                .background(g.ringTrack, trackShape),
                        ) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth(barFrac)
                                    .fillMaxHeight()
                                    .background(if (app.isDistracting) g.danger else g.textSecondary),
                            )
                        }
                    }
                }
            }

            if (report.topApps.size > 5) {
                Spacer(Modifier.height(8.dp))
                Text(
                    text = if (showAllApps) "Свернуть" else "Показать все (${report.topApps.size})",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                    modifier = Modifier.clickable { showAllApps = !showAllApps }.padding(vertical = 4.dp),
                )
            }
        }
    }
}
