package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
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
    isStandaloneBreak: Boolean = false,
    roundBadge: String? = null,
    cycleGoal: String? = null,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val clamped = progress.coerceIn(0f, 1f)
    val isBreakPhase = phase == "break" || phase == "awaiting_next_focus"
    val isAwaitingBreak = phase == "awaiting_break"
    val isFocusOvertime = isOvertime && phase == "focus"

    val strokeColor = when {
        isAwaitingBreak || isBreakPhase -> g.success
        isFocusOvertime -> g.warning
        else -> g.accent
    }

    val statusText = when {
        phase == "awaiting_break" -> "Раунд завершён"
        phase == "break" && isStandaloneBreak && isRunning -> "Свободный отдых"
        phase == "break" && isStandaloneBreak && isPaused -> "Пауза отдыха"
        phase == "break" && isRunning -> "Перерыв"
        phase == "break" && isPaused -> "Пауза перерыва"
        phase == "awaiting_next_focus" -> "Отдых завершён"
        isFocusOvertime && isRunning -> "Доп. время"
        isFocusOvertime && isPaused -> "Пауза · Доп. время"
        isRunning -> "В потоке"
        isPaused -> "На паузе"
        else -> "Готов к фокусу"
    }

    val centerMeta = roundBadge ?: modeLabel

    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Box(
            modifier = Modifier.size(228.dp),
            contentAlignment = Alignment.Center,
        ) {
            Spacer(
                modifier = Modifier
                    .size(228.dp)
                    .drawWithCache {
                        val cx = size.width / 2f
                        val cy = size.height / 2f
                        val center = Offset(cx, cy)

                        val outerRingR = size.minDimension * 0.483f
                        val innerDialR = size.minDimension * 0.368f
                        val hairlineStroke = Stroke(width = 1.dp.toPx())

                        val rOuter = size.minDimension * 0.475f
                        val rMajor = size.minDimension * 0.440f
                        val rMinor = size.minDimension * 0.456f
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
                        val majorW = 1.5.dp.toPx()
                        val minorW = 1.dp.toPx()

                        val ringRadius = size.minDimension * 0.408f
                        val strokeW = 5.dp.toPx()
                        val arcStroke = Stroke(width = strokeW, cap = StrokeCap.Round)
                        val arcTopLeft = Offset(cx - ringRadius, cy - ringRadius)
                        val arcSize = Size(ringRadius * 2f, ringRadius * 2f)

                        val tipRadius = 3.5.dp.toPx()
                        val tipBorderStroke = Stroke(width = 2.2.dp.toPx())

                        val isWinter = g.themeId == "new-year"
                        val snowPath = if (isWinter) {
                            val w = size.width
                            val h = size.height
                            Path().apply {
                                moveTo(w * 0.283f, h * 0.071f)
                                cubicTo(w * 0.338f, h * 0.037f, w * 0.408f, h * 0.012f, w * 0.500f, h * 0.012f)
                                cubicTo(w * 0.592f, h * 0.012f, w * 0.662f, h * 0.037f, w * 0.717f, h * 0.071f)
                                cubicTo(w * 0.704f, h * 0.083f, w * 0.671f, h * 0.083f, w * 0.642f, h * 0.071f)
                                cubicTo(w * 0.612f, h * 0.058f, w * 0.588f, h * 0.050f, w * 0.558f, h * 0.058f)
                                cubicTo(w * 0.529f, h * 0.067f, w * 0.504f, h * 0.062f, w * 0.475f, h * 0.054f)
                                cubicTo(w * 0.446f, h * 0.046f, w * 0.417f, h * 0.054f, w * 0.388f, h * 0.067f)
                                cubicTo(w * 0.358f, h * 0.079f, w * 0.321f, h * 0.079f, w * 0.283f, h * 0.071f)
                                close()
                            }
                        } else {
                            null
                        }
                        val snowFill = if (g.isDark) Color(0xFFE2E8F0) else Color(0xFFFFFFFF)
                        val snowEdge = if (g.isDark) Color(0x7394A3B8) else Color(0xFFCBD5E1)
                        val snowStroke = Stroke(width = 1.dp.toPx(), join = StrokeJoin.Round)

                        onDrawBehind {
                            drawCircle(color = g.bg, radius = innerDialR, center = center)
                            drawCircle(
                                color = g.hairline,
                                radius = innerDialR,
                                center = center,
                                style = hairlineStroke,
                            )
                            drawCircle(
                                color = g.hairline,
                                radius = outerRingR,
                                center = center,
                                style = hairlineStroke,
                            )

                            for (t in ticks) {
                                drawLine(
                                    color = if (t.isMajor) g.tickMajor else g.tickMinor,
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
                                    color = strokeColor,
                                    startAngle = -90f,
                                    sweepAngle = sweep,
                                    useCenter = false,
                                    topLeft = arcTopLeft,
                                    size = arcSize,
                                    alpha = if (isPaused && !isAwaitingBreak) 0.55f else if (isRunning || isAwaitingBreak || isBreakPhase) 1f else 0.72f,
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
                                    color = g.bg,
                                    radius = tipRadius,
                                    center = tipCenter,
                                )
                                drawCircle(
                                    color = strokeColor,
                                    radius = tipRadius,
                                    center = tipCenter,
                                    style = tipBorderStroke,
                                )
                            }

                            if (snowPath != null) {
                                drawPath(path = snowPath, color = snowFill)
                                drawPath(path = snowPath, color = snowEdge, style = snowStroke)
                            }
                        }
                    },
            )

            Column(
                modifier = Modifier.padding(horizontal = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                if (!centerMeta.isNullOrBlank()) {
                    Text(
                        text = centerMeta,
                        color = if (isFocusOvertime) g.warning else g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }

                Text(
                    text = clockText,
                    color = g.text,
                    style = TextStyle(
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 42.sp,
                        fontFeatureSettings = "tnum",
                        letterSpacing = (-1.0).sp,
                    ),
                    maxLines = 1,
                )

                Text(
                    text = statusText,
                    color = if (isRunning || isAwaitingBreak || isBreakPhase || isFocusOvertime) strokeColor else g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                    maxLines = 1,
                )
            }
        }

        if (!cycleGoal.isNullOrBlank()) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .clip(CircleShape)
                        .background(g.accent),
                )
                Text(
                    text = "Цель: $cycleGoal",
                    color = g.textSecondary,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }

        if (subtitle.isNotBlank()) {
            Text(
                text = subtitle,
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Normal,
                fontSize = 12.sp,
                textAlign = TextAlign.Center,
            )
        }
    }
}
