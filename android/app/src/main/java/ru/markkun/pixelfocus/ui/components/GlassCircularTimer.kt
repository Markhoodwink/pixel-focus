package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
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

@Composable
fun GlassCircularTimer(
    clockText: String,
    progress: Float,
    isRunning: Boolean,
    isPaused: Boolean,
    subtitle: String,
    modeLabel: String? = null,
    heatTierLabel: String? = null,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val clamped = progress.coerceIn(0f, 1f)
    val statusText = when {
        isRunning && !heatTierLabel.isNullOrBlank() -> "В потоке · $heatTierLabel"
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
            Canvas(modifier = Modifier.size(220.dp)) {
                val cx = size.width / 2f
                val cy = size.height / 2f
                val outerHaloR = size.minDimension * 0.49f

                // Soft ambient radial halo
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            g.ringStart.copy(alpha = if (isRunning) 0.24f else 0.10f),
                            Color.Transparent,
                        ),
                        center = Offset(cx, cy),
                        radius = outerHaloR,
                    ),
                    radius = outerHaloR,
                    center = Offset(cx, cy),
                )

                // Inner frosted dial disc
                val innerR = size.minDimension * 0.365f
                drawCircle(
                    brush = Brush.verticalGradient(listOf(g.ringInnerTop, g.ringInnerBottom)),
                    radius = innerR,
                    center = Offset(cx, cy),
                )
                drawCircle(
                    color = g.borderTop.copy(alpha = if (g.isDark) 0.20f else 0.75f),
                    radius = innerR,
                    center = Offset(cx, cy),
                    style = Stroke(width = 1.dp.toPx()),
                )

                // 60 crisp dial ticks
                val rOuter = size.minDimension * 0.47f
                val rMajor = size.minDimension * 0.436f
                val rMinor = size.minDimension * 0.450f
                for (i in 0 until 60) {
                    val isMajor = i % 5 == 0
                    val angle = ((i * 6.0) - 90.0) * (PI / 180.0)
                    val rIn = if (isMajor) rMajor else rMinor
                    drawLine(
                        color = g.textMuted.copy(alpha = if (isMajor) 0.35f else 0.14f),
                        start = Offset(cx + cos(angle).toFloat() * rIn, cy + sin(angle).toFloat() * rIn),
                        end = Offset(cx + cos(angle).toFloat() * rOuter, cy + sin(angle).toFloat() * rOuter),
                        strokeWidth = (if (isMajor) 1.8.dp else 1.1.dp).toPx(),
                        cap = StrokeCap.Round,
                    )
                }

                // Track ring
                val ringRadius = size.minDimension * 0.408f
                val strokeW = 9.dp.toPx()
                val arcTopLeft = Offset(cx - ringRadius, cy - ringRadius)
                val arcSize = Size(ringRadius * 2f, ringRadius * 2f)

                drawArc(
                    color = g.ringTrack,
                    startAngle = 0f,
                    sweepAngle = 360f,
                    useCenter = false,
                    topLeft = arcTopLeft,
                    size = arcSize,
                    style = Stroke(width = strokeW, cap = StrokeCap.Round),
                )

                // Gradient progress arc
                val sweep = clamped * 360f
                if (sweep > 1f) {
                    drawArc(
                        brush = Brush.sweepGradient(
                            colors = listOf(g.ringStart, g.ringEnd, g.ringStart),
                            center = Offset(cx, cy),
                        ),
                        startAngle = -90f,
                        sweepAngle = sweep,
                        useCenter = false,
                        topLeft = arcTopLeft,
                        size = arcSize,
                        alpha = if (isPaused) 0.65f else 1f,
                        style = Stroke(width = strokeW, cap = StrokeCap.Round),
                    )
                }

                // Luminous tip orb while running
                if (isRunning && clamped > 0.02f) {
                    val tipRad = (-90.0 + sweep) * (PI / 180.0)
                    val tx = cx + cos(tipRad).toFloat() * ringRadius
                    val ty = cy + sin(tipRad).toFloat() * ringRadius
                    drawCircle(
                        color = g.ringStart.copy(alpha = 0.45f),
                        radius = 10.dp.toPx(),
                        center = Offset(tx, ty),
                    )
                    drawCircle(
                        color = Color.White,
                        radius = 5.dp.toPx(),
                        center = Offset(tx, ty),
                    )
                }
            }

            Column(
                modifier = Modifier.padding(horizontal = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                if (!modeLabel.isNullOrBlank()) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(999.dp))
                            .background(g.insetBg)
                            .border(1.dp, g.borderBottom, RoundedCornerShape(999.dp))
                            .padding(horizontal = 10.dp, vertical = 2.dp),
                    ) {
                        Text(
                            text = modeLabel,
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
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
                    color = if (isRunning) g.accent else g.textMuted,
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
    }
}
