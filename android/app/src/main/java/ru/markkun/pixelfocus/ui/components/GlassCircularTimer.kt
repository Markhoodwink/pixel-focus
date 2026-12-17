package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private data class DialTick(
    val start: Offset,
    val end: Offset,
    val isMajor: Boolean,
)

@Composable
fun GlassCircularTimer(
    clockText: String,
    progress: Float,
    isRunning: Boolean,
    isPaused: Boolean,
    subtitle: String,
    modeLabel: String? = null,
    phase: String = "focus",
    isOvertime: Boolean = false,
    roundBadge: String? = null,
    cycleGoal: String? = null,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val clamped = progress.coerceIn(0f, 1f)
    val isBreakPhase = phase == "break"
    val isAwaitingPhase = phase == "awaiting_break" || phase == "awaiting_next_focus"
    val isFocusOvertime = isOvertime && phase == "focus"

    val phasePrimaryColor = when {
        isAwaitingPhase -> g.success
        isBreakPhase -> g.secondary
        isFocusOvertime -> g.secondary
        else -> g.accent
    }
    val ringStartColor = when {
        isAwaitingPhase -> g.success
        isBreakPhase -> g.secondary
        else -> g.ringStart
    }
    val ringEndColor = when {
        isAwaitingPhase -> g.secondary
        isBreakPhase -> g.success
        else -> g.ringEnd
    }

    val statusText = when {
        phase == "awaiting_break" -> "Раунд завершён"
        phase == "break" && isRunning -> "Перерыв"
        phase == "break" && isPaused -> "Перерыв (пауза)"
        phase == "awaiting_next_focus" -> "Перерыв завершён"
        isFocusOvertime && isRunning -> "Доп. время"
        isFocusOvertime && isPaused -> "Пауза · Доп. время"
        isRunning -> "В потоке"
        isPaused -> "На паузе"
        else -> "Готов к фокусу"
    }

    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Box(
            modifier = Modifier.size(220.dp),
            contentAlignment = Alignment.Center,
        ) {
            Spacer(
                modifier = Modifier
                    .size(220.dp)
                    .drawWithCache {
                        val cx = size.width / 2f
                        val cy = size.height / 2f
                        val center = Offset(cx, cy)
                        val outerHaloR = size.minDimension * 0.49f
                        val haloBrush = Brush.radialGradient(
                            colors = listOf(
                                phasePrimaryColor.copy(alpha = if (isRunning || isAwaitingPhase) 0.24f else 0.10f),
                                Color.Transparent,
                            ),
                            center = center,
                            radius = outerHaloR,
                        )

                        val innerR = size.minDimension * 0.365f
                        val innerBrush = Brush.verticalGradient(listOf(g.ringInnerTop, g.ringInnerBottom))
                        val innerStroke = Stroke(width = 1.dp.toPx())
                        val innerBorderColor = g.borderTop.copy(alpha = if (g.isDark) 0.20f else 0.75f)

                        val rOuter = size.minDimension * 0.47f
                        val rMajor = size.minDimension * 0.436f
                        val rMinor = size.minDimension * 0.450f
                        val ticks = List(60) { i ->
                            val isMajor = i % 5 == 0
                            val angle = ((i * 6.0) - 90.0) * (PI / 180.0)
                            val rIn = if (isMajor) rMajor else rMinor
                            val cosA = cos(angle).toFloat()
                            val sinA = sin(angle).toFloat()
                            DialTick(
                                start = Offset(cx + cosA * rIn, cy + sinA * rIn),
                                end = Offset(cx + cosA * rOuter, cy + sinA * rOuter),
                                isMajor = isMajor,
                            )
                        }
                        val majorColor = g.textMuted.copy(alpha = 0.35f)
                        val minorColor = g.textMuted.copy(alpha = 0.14f)
                        val majorW = 1.8.dp.toPx()
                        val minorW = 1.1.dp.toPx()

                        val ringRadius = size.minDimension * 0.408f
                        val strokeW = 9.dp.toPx()
                        val arcStroke = Stroke(width = strokeW, cap = StrokeCap.Round)
                        val arcTopLeft = Offset(cx - ringRadius, cy - ringRadius)
                        val arcSize = Size(ringRadius * 2f, ringRadius * 2f)
                        val arcBrush = Brush.sweepGradient(
                            colors = listOf(ringStartColor, ringEndColor, ringStartColor),
                            center = center,
                        )
                        val tipGlowRadius = 10.dp.toPx()
                        val tipCoreRadius = 5.dp.toPx()

                        onDrawBehind {
                            drawCircle(brush = haloBrush, radius = outerHaloR, center = center)
                            drawCircle(brush = innerBrush, radius = innerR, center = center)
                            drawCircle(
                                color = innerBorderColor,
                                radius = innerR,
                                center = center,
                                style = innerStroke,
                            )

                            for (t in ticks) {
                                drawLine(
                                    color = if (t.isMajor) majorColor else minorColor,
                                    start = t.start,
                                    end = t.end,
                                    strokeWidth = if (t.isMajor) majorW else minorW,
                                    cap = StrokeCap.Round,
                                )
                            }

                            drawArc(
                                color = g.ringTrack,
                                startAngle = 0f,
                                sweepAngle = 360f,
                                useCenter = false,
                                topLeft = arcTopLeft,
                                size = arcSize,
                                style = arcStroke,
                            )

                            val sweep = clamped * 360f
                            if (sweep > 1f) {
                                drawArc(
                                    brush = arcBrush,
                                    startAngle = -90f,
                                    sweepAngle = sweep,
                                    useCenter = false,
                                    topLeft = arcTopLeft,
                                    size = arcSize,
                                    alpha = if (isPaused && !isAwaitingPhase) 0.65f else 1f,
                                    style = arcStroke,
                                )
                            }

                            if (isRunning && clamped > 0.02f) {
                                val tipRad = (-90.0 + sweep) * (PI / 180.0)
                                val tipCenter = Offset(
                                    cx + cos(tipRad).toFloat() * ringRadius,
                                    cy + sin(tipRad).toFloat() * ringRadius,
                                )
                                drawCircle(
                                    color = phasePrimaryColor.copy(alpha = 0.45f),
                                    radius = tipGlowRadius,
                                    center = tipCenter,
                                )
                                drawCircle(
                                    color = Color.White,
                                    radius = tipCoreRadius,
                                    center = tipCenter,
                                )
                            }
                        }
                    },
            )

            Column(
                modifier = Modifier.padding(horizontal = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                if (!modeLabel.isNullOrBlank() || !roundBadge.isNullOrBlank()) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        if (!modeLabel.isNullOrBlank()) {
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(999.dp))
                                    .background(g.insetBg)
                                    .border(1.dp, g.borderBottom, RoundedCornerShape(999.dp))
                                    .padding(horizontal = 8.dp, vertical = 2.dp),
                            ) {
                                Text(
                                    text = modeLabel,
                                    color = g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 10.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                        if (!roundBadge.isNullOrBlank()) {
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(999.dp))
                                    .background(phasePrimaryColor.copy(alpha = if (g.isDark) 0.22f else 0.14f))
                                    .border(1.dp, phasePrimaryColor.copy(alpha = 0.42f), RoundedCornerShape(999.dp))
                                    .padding(horizontal = 7.dp, vertical = 2.dp),
                            ) {
                                Text(
                                    text = roundBadge,
                                    color = if (g.isDark) g.text else phasePrimaryColor,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    maxLines = 1,
                                )
                            }
                        }
                    }
                }

                Text(
                    text = clockText,
                    color = g.text,
                    style = TextStyle(
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 38.sp,
                        fontFeatureSettings = "tnum",
                        letterSpacing = (-0.8).sp,
                    ),
                )

                Text(
                    text = statusText,
                    color = if (isRunning || isAwaitingPhase) phasePrimaryColor else g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 12.sp,
                )
            }
        }

        if (subtitle.isNotBlank()) {
            Text(
                text = subtitle,
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
        }

        if (!cycleGoal.isNullOrBlank()) {
            Text(
                text = "Цель: $cycleGoal",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 12.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}
