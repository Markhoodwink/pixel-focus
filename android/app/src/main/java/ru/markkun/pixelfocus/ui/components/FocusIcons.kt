package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun FocusIcon(
    id: String,
    modifier: Modifier = Modifier,
    sizeDp: Dp = 20.dp,
    tint: Color? = null,
) {
    val g = LocalGlassColors.current
    val fg = tint ?: g.text

    Canvas(modifier = modifier.size(sizeDp)) {
        val w = size.width
        val h = size.height
        val sw = max(1.6.dp.toPx(), size.minDimension * 0.092f)
        val stroke = Stroke(width = sw, cap = StrokeCap.Round, join = StrokeJoin.Round)

        when (id) {
            "target" -> {
                val c = Offset(w * 0.5f, h * 0.5f)
                drawCircle(color = fg, radius = w * 0.39f, center = c, style = stroke)
                drawCircle(color = fg.copy(alpha = 0.72f), radius = w * 0.22f, center = c, style = stroke)
                drawCircle(color = fg, radius = w * 0.075f, center = c)
            }
            "repeat" -> {
                val top = Path().apply {
                    moveTo(w * 0.70f, h * 0.14f)
                    lineTo(w * 0.86f, h * 0.30f)
                    lineTo(w * 0.70f, h * 0.46f)
                }
                val topLine = Path().apply {
                    moveTo(w * 0.16f, h * 0.48f)
                    lineTo(w * 0.16f, h * 0.40f)
                    quadraticTo(w * 0.16f, h * 0.30f, w * 0.28f, h * 0.30f)
                    lineTo(w * 0.84f, h * 0.30f)
                }
                val bot = Path().apply {
                    moveTo(w * 0.30f, h * 0.86f)
                    lineTo(w * 0.14f, h * 0.70f)
                    lineTo(w * 0.30f, h * 0.54f)
                }
                val botLine = Path().apply {
                    moveTo(w * 0.84f, h * 0.52f)
                    lineTo(w * 0.84f, h * 0.60f)
                    quadraticTo(w * 0.84f, h * 0.70f, w * 0.72f, h * 0.70f)
                    lineTo(w * 0.16f, h * 0.70f)
                }
                drawPath(topLine, color = fg, style = stroke)
                drawPath(top, color = fg, style = stroke)
                drawPath(botLine, color = fg, style = stroke)
                drawPath(bot, color = fg, style = stroke)
            }
            "stats" -> {
                val baseY = h * 0.84f
                drawLine(color = fg.copy(alpha = 0.55f), start = Offset(w * 0.14f, baseY), end = Offset(w * 0.86f, baseY), strokeWidth = sw, cap = StrokeCap.Round)
                drawLine(color = fg, start = Offset(w * 0.27f, baseY - sw * 0.8f), end = Offset(w * 0.27f, h * 0.54f), strokeWidth = sw * 1.45f, cap = StrokeCap.Round)
                drawLine(color = fg, start = Offset(w * 0.50f, baseY - sw * 0.8f), end = Offset(w * 0.50f, h * 0.32f), strokeWidth = sw * 1.45f, cap = StrokeCap.Round)
                drawLine(color = fg, start = Offset(w * 0.73f, baseY - sw * 0.8f), end = Offset(w * 0.73f, h * 0.20f), strokeWidth = sw * 1.45f, cap = StrokeCap.Round)
            }
            "book" -> {
                val left = Path().apply {
                    moveTo(w * 0.50f, h * 0.27f)
                    quadraticTo(w * 0.30f, h * 0.18f, w * 0.14f, h * 0.25f)
                    lineTo(w * 0.14f, h * 0.77f)
                    quadraticTo(w * 0.30f, h * 0.70f, w * 0.50f, h * 0.80f)
                }
                val right = Path().apply {
                    moveTo(w * 0.50f, h * 0.27f)
                    quadraticTo(w * 0.70f, h * 0.18f, w * 0.86f, h * 0.25f)
                    lineTo(w * 0.86f, h * 0.77f)
                    quadraticTo(w * 0.70f, h * 0.70f, w * 0.50f, h * 0.80f)
                }
                drawPath(left, color = fg, style = stroke)
                drawPath(right, color = fg, style = stroke)
                drawLine(color = fg.copy(alpha = 0.78f), start = Offset(w * 0.50f, h * 0.27f), end = Offset(w * 0.50f, h * 0.80f), strokeWidth = sw, cap = StrokeCap.Round)
            }
            "settings" -> {
                val c = Offset(w * 0.5f, h * 0.5f)
                drawCircle(color = fg, radius = w * 0.24f, center = c, style = stroke)
                drawCircle(color = fg, radius = w * 0.085f, center = c, style = stroke)
                for (i in 0 until 6) {
                    val ang = i * (PI / 3.0)
                    val r1 = w * 0.28f
                    val r2 = w * 0.40f
                    drawLine(
                        color = fg,
                        start = Offset(c.x + cos(ang).toFloat() * r1, c.y + sin(ang).toFloat() * r1),
                        end = Offset(c.x + cos(ang).toFloat() * r2, c.y + sin(ang).toFloat() * r2),
                        strokeWidth = sw * 1.15f,
                        cap = StrokeCap.Round,
                    )
                }
            }
            "shield" -> {
                val p = Path().apply {
                    moveTo(w * 0.50f, h * 0.12f)
                    lineTo(w * 0.84f, h * 0.24f)
                    lineTo(w * 0.84f, h * 0.52f)
                    cubicTo(w * 0.84f, h * 0.74f, w * 0.64f, h * 0.86f, w * 0.50f, h * 0.90f)
                    cubicTo(w * 0.36f, h * 0.86f, w * 0.16f, h * 0.74f, w * 0.16f, h * 0.52f)
                    lineTo(w * 0.16f, h * 0.24f)
                    close()
                }
                drawPath(p, color = fg, style = stroke)
                val check = Path().apply {
                    moveTo(w * 0.36f, h * 0.52f)
                    lineTo(w * 0.46f, h * 0.62f)
                    lineTo(w * 0.66f, h * 0.42f)
                }
                drawPath(check, color = fg, style = stroke)
            }
            "code" -> {
                val p = Path().apply {
                    moveTo(w * 0.34f, h * 0.28f)
                    lineTo(w * 0.14f, h * 0.50f)
                    lineTo(w * 0.34f, h * 0.72f)
                    moveTo(w * 0.66f, h * 0.28f)
                    lineTo(w * 0.86f, h * 0.50f)
                    lineTo(w * 0.66f, h * 0.72f)
                    moveTo(w * 0.56f, h * 0.22f)
                    lineTo(w * 0.44f, h * 0.78f)
                }
                drawPath(p, color = fg, style = stroke)
            }
            "lightning" -> {
                val bolt = Path().apply {
                    moveTo(w * 0.56f, h * 0.12f)
                    lineTo(w * 0.24f, h * 0.54f)
                    lineTo(w * 0.50f, h * 0.54f)
                    lineTo(w * 0.42f, h * 0.88f)
                    lineTo(w * 0.78f, h * 0.44f)
                    lineTo(w * 0.52f, h * 0.44f)
                    close()
                }
                drawPath(bolt, color = fg, style = stroke)
            }
            "flame" -> {
                val outer = Path().apply {
                    moveTo(w * 0.52f, h * 0.12f)
                    cubicTo(w * 0.78f, h * 0.34f, w * 0.84f, h * 0.62f, w * 0.68f, h * 0.80f)
                    cubicTo(w * 0.58f, h * 0.90f, w * 0.40f, h * 0.90f, w * 0.30f, h * 0.78f)
                    cubicTo(w * 0.16f, h * 0.60f, w * 0.26f, h * 0.34f, w * 0.52f, h * 0.12f)
                    close()
                }
                drawPath(outer, color = fg, style = stroke)
                val inner = Path().apply {
                    moveTo(w * 0.51f, h * 0.46f)
                    cubicTo(w * 0.62f, h * 0.56f, w * 0.62f, h * 0.74f, w * 0.50f, h * 0.78f)
                    cubicTo(w * 0.38f, h * 0.74f, w * 0.40f, h * 0.56f, w * 0.51f, h * 0.46f)
                    close()
                }
                drawPath(inner, color = fg.copy(alpha = 0.42f))
            }
            "gamepad-off" -> {
                drawRoundRect(
                    color = fg,
                    topLeft = Offset(w * 0.14f, h * 0.32f),
                    size = Size(w * 0.72f, h * 0.40f),
                    cornerRadius = CornerRadius(w * 0.16f, w * 0.16f),
                    style = stroke,
                )
                drawLine(color = fg, start = Offset(w * 0.28f, h * 0.52f), end = Offset(w * 0.40f, h * 0.52f), strokeWidth = sw, cap = StrokeCap.Round)
                drawLine(color = fg, start = Offset(w * 0.34f, h * 0.46f), end = Offset(w * 0.34f, h * 0.58f), strokeWidth = sw, cap = StrokeCap.Round)
                drawCircle(color = fg, radius = sw * 0.6f, center = Offset(w * 0.68f, h * 0.48f))
                drawLine(color = g.danger, start = Offset(w * 0.18f, h * 0.18f), end = Offset(w * 0.82f, h * 0.82f), strokeWidth = sw * 1.15f, cap = StrokeCap.Round)
            }
            "music" -> {
                drawCircle(color = fg, radius = w * 0.12f, center = Offset(w * 0.30f, h * 0.74f), style = stroke)
                drawCircle(color = fg, radius = w * 0.12f, center = Offset(w * 0.70f, h * 0.68f), style = stroke)
                val stem = Path().apply {
                    moveTo(w * 0.41f, h * 0.71f)
                    lineTo(w * 0.41f, h * 0.24f)
                    lineTo(w * 0.81f, h * 0.18f)
                    lineTo(w * 0.81f, h * 0.65f)
                }
                drawPath(stem, color = fg, style = stroke)
            }
            "chess-knight" -> {
                val p = Path().apply {
                    moveTo(w * 0.28f, h * 0.84f)
                    lineTo(w * 0.74f, h * 0.84f)
                    lineTo(w * 0.68f, h * 0.48f)
                    quadraticTo(w * 0.74f, h * 0.22f, w * 0.48f, h * 0.16f)
                    lineTo(w * 0.26f, h * 0.38f)
                    lineTo(w * 0.36f, h * 0.48f)
                    lineTo(w * 0.48f, h * 0.44f)
                    quadraticTo(w * 0.44f, h * 0.64f, w * 0.28f, h * 0.84f)
                    close()
                }
                drawPath(p, color = fg, style = stroke)
            }
            "star" -> {
                val cx = w * 0.5f
                val cy = h * 0.52f
                val outerR = w * 0.40f
                val innerR = w * 0.18f
                val p = Path()
                for (i in 0 until 10) {
                    val r = if (i % 2 == 0) outerR else innerR
                    val ang = (-90.0 + i * 36.0) * (PI / 180.0)
                    val x = cx + cos(ang).toFloat() * r
                    val y = cy + sin(ang).toFloat() * r
                    if (i == 0) p.moveTo(x, y) else p.lineTo(x, y)
                }
                p.close()
                drawPath(p, color = fg, style = stroke)
            }
            "flask" -> {
                val p = Path().apply {
                    moveTo(w * 0.38f, h * 0.16f)
                    lineTo(w * 0.62f, h * 0.16f)
                    moveTo(w * 0.44f, h * 0.16f)
                    lineTo(w * 0.44f, h * 0.40f)
                    lineTo(w * 0.20f, h * 0.78f)
                    quadraticTo(w * 0.18f, h * 0.84f, w * 0.26f, h * 0.84f)
                    lineTo(w * 0.74f, h * 0.84f)
                    quadraticTo(w * 0.82f, h * 0.84f, w * 0.80f, h * 0.78f)
                    lineTo(w * 0.56f, h * 0.40f)
                    lineTo(w * 0.56f, h * 0.16f)
                }
                drawPath(p, color = fg, style = stroke)
                drawLine(color = fg.copy(alpha = 0.65f), start = Offset(w * 0.30f, h * 0.68f), end = Offset(w * 0.70f, h * 0.68f), strokeWidth = sw, cap = StrokeCap.Round)
            }
            "pencil" -> {
                val p = Path().apply {
                    moveTo(w * 0.68f, h * 0.16f)
                    lineTo(w * 0.84f, h * 0.32f)
                    lineTo(w * 0.34f, h * 0.82f)
                    lineTo(w * 0.16f, h * 0.84f)
                    lineTo(w * 0.18f, h * 0.66f)
                    close()
                }
                drawPath(p, color = fg, style = stroke)
                drawLine(color = fg, start = Offset(w * 0.58f, h * 0.26f), end = Offset(w * 0.74f, h * 0.42f), strokeWidth = sw, cap = StrokeCap.Round)
            }
            "clock" -> {
                val c = Offset(w * 0.5f, h * 0.5f)
                drawCircle(color = fg, radius = w * 0.38f, center = c, style = stroke)
                drawLine(color = fg, start = c, end = Offset(w * 0.50f, h * 0.28f), strokeWidth = sw, cap = StrokeCap.Round)
                drawLine(color = fg, start = c, end = Offset(w * 0.66f, h * 0.54f), strokeWidth = sw, cap = StrokeCap.Round)
            }
            else -> {
                val c = Offset(w * 0.5f, h * 0.5f)
                drawCircle(color = fg, radius = w * 0.36f, center = c, style = stroke)
                drawCircle(color = fg, radius = w * 0.10f, center = c)
            }
        }
    }
}

@Composable
fun SunMoonIcon(
    isDark: Boolean,
    sizeDp: Dp = 18.dp,
) {
    val g = LocalGlassColors.current
    val fg = g.text
    Canvas(modifier = Modifier.size(sizeDp)) {
        val w = size.width
        val h = size.height
        val sw = max(1.5.dp.toPx(), size.minDimension * 0.095f)
        val stroke = Stroke(width = sw, cap = StrokeCap.Round, join = StrokeJoin.Round)
        val c = Offset(w * 0.5f, h * 0.5f)
        if (isDark) {
            val moon = Path().apply {
                moveTo(w * 0.62f, h * 0.16f)
                cubicTo(w * 0.34f, h * 0.18f, w * 0.20f, h * 0.42f, w * 0.26f, h * 0.66f)
                cubicTo(w * 0.34f, h * 0.86f, w * 0.62f, h * 0.90f, w * 0.80f, h * 0.72f)
                cubicTo(w * 0.54f, h * 0.72f, w * 0.44f, h * 0.44f, w * 0.62f, h * 0.16f)
                close()
            }
            drawPath(moon, color = fg, style = stroke)
        } else {
            drawCircle(color = fg, radius = w * 0.20f, center = c, style = stroke)
            for (i in 0 until 8) {
                val ang = i * (PI / 4.0)
                val r1 = w * 0.30f
                val r2 = w * 0.42f
                drawLine(
                    color = fg,
                    start = Offset(c.x + cos(ang).toFloat() * r1, c.y + sin(ang).toFloat() * r1),
                    end = Offset(c.x + cos(ang).toFloat() * r2, c.y + sin(ang).toFloat() * r2),
                    strokeWidth = sw,
                    cap = StrokeCap.Round,
                )
            }
        }
    }
}
