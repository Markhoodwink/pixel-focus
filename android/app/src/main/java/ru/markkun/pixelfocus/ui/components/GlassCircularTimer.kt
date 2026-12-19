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
import androidx.compose.ui.graphics.Brush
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
                        val w = size.width
                        val h = size.height
                        val snowPath = if (isWinter) {
                            Path().apply {
                                moveTo(w * 0.125f, h * 0.200f)
                                cubicTo(w * 0.179f, h * 0.112f, w * 0.267f, h * 0.054f, w * 0.367f, h * 0.025f)
                                cubicTo(w * 0.412f, h * 0.010f, w * 0.450f, h * 0.000f, w * 0.500f, h * 0.000f)
                                cubicTo(w * 0.550f, h * 0.000f, w * 0.592f, h * 0.012f, w * 0.633f, h * 0.025f)
                                cubicTo(w * 0.733f, h * 0.054f, w * 0.821f, h * 0.112f, w * 0.875f, h * 0.200f)
                                cubicTo(w * 0.862f, h * 0.217f, w * 0.829f, h * 0.208f, w * 0.800f, h * 0.179f)
                                cubicTo(w * 0.767f, h * 0.146f, w * 0.725f, h * 0.117f, w * 0.675f, h * 0.096f)
                                cubicTo(w * 0.642f, h * 0.083f, w * 0.612f, h * 0.088f, w * 0.583f, h * 0.079f)
                                cubicTo(w * 0.554f, h * 0.071f, w * 0.529f, h * 0.058f, w * 0.500f, h * 0.062f)
                                cubicTo(w * 0.471f, h * 0.067f, w * 0.442f, h * 0.079f, w * 0.408f, h * 0.075f)
                                cubicTo(w * 0.375f, h * 0.071f, w * 0.346f, h * 0.083f, w * 0.308f, h * 0.100f)
                                cubicTo(w * 0.262f, h * 0.121f, w * 0.229f, h * 0.150f, w * 0.200f, h * 0.179f)
                                cubicTo(w * 0.171f, h * 0.208f, w * 0.138f, h * 0.217f, w * 0.125f, h * 0.200f)
                                close()
                            }
                        } else {
                            null
                        }
                        val snowShadowPath = if (isWinter) {
                            Path().apply {
                                moveTo(w * 0.133f, h * 0.214f)
                                cubicTo(w * 0.192f, h * 0.130f, w * 0.283f, h * 0.072f, w * 0.392f, h * 0.046f)
                                cubicTo(w * 0.446f, h * 0.034f, w * 0.554f, h * 0.034f, w * 0.608f, h * 0.046f)
                                cubicTo(w * 0.717f, h * 0.072f, w * 0.808f, h * 0.130f, w * 0.867f, h * 0.214f)
                                cubicTo(w * 0.846f, h * 0.230f, w * 0.812f, h * 0.218f, w * 0.779f, h * 0.184f)
                                cubicTo(w * 0.725f, h * 0.130f, w * 0.658f, h * 0.096f, w * 0.588f, h * 0.080f)
                                cubicTo(w * 0.529f, h * 0.068f, w * 0.471f, h * 0.068f, w * 0.412f, h * 0.080f)
                                cubicTo(w * 0.342f, h * 0.096f, w * 0.275f, h * 0.130f, w * 0.221f, h * 0.184f)
                                cubicTo(w * 0.188f, h * 0.218f, w * 0.154f, h * 0.230f, w * 0.133f, h * 0.214f)
                                close()
                            }
                        } else {
                            null
                        }
                        val frostWispTopRight = if (isWinter) {
                            Path().apply {
                                moveTo(w * 0.762f, h * 0.242f)
                                cubicTo(w * 0.808f, h * 0.288f, w * 0.842f, h * 0.346f, w * 0.854f, h * 0.408f)
                                cubicTo(w * 0.838f, h * 0.388f, w * 0.825f, h * 0.358f, w * 0.804f, h * 0.329f)
                                cubicTo(w * 0.812f, h * 0.354f, w * 0.817f, h * 0.375f, w * 0.817f, h * 0.396f)
                                cubicTo(w * 0.800f, h * 0.358f, w * 0.779f, h * 0.321f, w * 0.750f, h * 0.283f)
                                cubicTo(w * 0.762f, h * 0.304f, w * 0.767f, h * 0.321f, w * 0.767f, h * 0.338f)
                                cubicTo(w * 0.746f, h * 0.308f, w * 0.729f, h * 0.283f, w * 0.708f, h * 0.262f)
                                close()
                            }
                        } else {
                            null
                        }
                        val frostWispBottomLeft = if (isWinter) {
                            Path().apply {
                                moveTo(w * 0.229f, h * 0.758f)
                                cubicTo(w * 0.183f, h * 0.712f, w * 0.150f, h * 0.654f, w * 0.138f, h * 0.592f)
                                cubicTo(w * 0.154f, h * 0.617f, w * 0.171f, h * 0.646f, w * 0.188f, h * 0.675f)
                                cubicTo(w * 0.179f, h * 0.650f, w * 0.175f, h * 0.629f, w * 0.175f, h * 0.608f)
                                cubicTo(w * 0.192f, h * 0.646f, w * 0.212f, h * 0.683f, w * 0.242f, h * 0.721f)
                                cubicTo(w * 0.229f, h * 0.700f, w * 0.225f, h * 0.683f, w * 0.225f, h * 0.667f)
                                cubicTo(w * 0.246f, h * 0.696f, w * 0.262f, h * 0.717f, w * 0.283f, h * 0.738f)
                                close()
                            }
                        } else {
                            null
                        }
                        val snowBrush = Brush.verticalGradient(
                            colors = listOf(
                                Color(0xFFFFFFFF),
                                if (g.isDark) Color(0xFFDCE9F7) else Color(0xFFE6EFF8),
                                if (g.isDark) Color(0xFF8DA2BC) else Color(0xFF9FB4CC),
                            ),
                            startY = 0f,
                            endY = h * 0.22f,
                        )
                        val snowEdge = if (g.isDark) Color(0x3DFFFFFF) else Color(0x7A94A3B8)
                        val snowShadowColor = if (g.isDark) Color(0x52000000) else Color(0x220F172A)
                        val frostColor = if (g.isDark) Color(0x4ADCE9F7) else Color(0x3D94A3B8)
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

                            if (frostWispTopRight != null) {
                                drawPath(path = frostWispTopRight, color = frostColor)
                            }
                            if (frostWispBottomLeft != null) {
                                drawPath(path = frostWispBottomLeft, color = frostColor)
                            }
                            if (snowShadowPath != null) {
                                drawPath(path = snowShadowPath, color = snowShadowColor)
                            }
                            if (snowPath != null) {
                                drawPath(path = snowPath, brush = snowBrush)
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
