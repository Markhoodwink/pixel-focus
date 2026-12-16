package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalInterfaceStyle
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors

private fun DrawScope.px(x: Int, y: Int, w: Int, h: Int, color: Color) {
    val unit = size.width / 16f
    drawRect(
        color = color,
        topLeft = Offset(x * unit, y * unit),
        size = Size(w * unit, h * unit),
    )
}

@Composable
fun PixelIcon(
    id: String,
    modifier: Modifier = Modifier,
    sizeDp: Dp = 20.dp,
    tint: Color? = null,
) {
    if (LocalInterfaceStyle.current != "pixel") {
        SmoothVectorIcon(
            id = id,
            modifier = modifier,
            sizeDp = sizeDp,
            tint = tint,
        )
        return
    }

    val c = LocalPixelColors.current
    val fg = tint ?: c.text
    val bg = c.bg
    val accent = c.accent

    Canvas(modifier = modifier.size(sizeDp)) {
        when (id) {
            "book" -> {
                px(2, 2, 5, 12, fg)
                px(9, 2, 5, 12, fg)
                px(7, 3, 2, 11, fg.copy(alpha = 0.65f))
                px(3, 4, 3, 1, bg)
                px(3, 6, 3, 1, bg)
                px(10, 4, 3, 1, bg)
                px(10, 6, 3, 1, bg)
            }
            "code" -> {
                px(4, 4, 2, 2, fg)
                px(2, 6, 2, 4, fg)
                px(4, 10, 2, 2, fg)
                px(10, 4, 2, 2, fg)
                px(12, 6, 2, 4, fg)
                px(10, 10, 2, 2, fg)
                px(8, 4, 2, 3, fg.copy(alpha = 0.8f))
                px(7, 7, 2, 3, fg.copy(alpha = 0.8f))
                px(6, 10, 2, 2, fg.copy(alpha = 0.8f))
            }
            "lightning" -> {
                px(8, 1, 4, 2, fg)
                px(6, 3, 4, 2, fg)
                px(4, 5, 5, 2, fg)
                px(3, 7, 9, 2, fg)
                px(7, 9, 4, 2, fg)
                px(5, 11, 4, 2, fg)
                px(4, 13, 3, 2, fg)
            }
            "flame" -> {
                px(7, 1, 2, 2, fg)
                px(6, 3, 4, 2, fg)
                px(4, 5, 8, 3, fg)
                px(3, 8, 10, 4, fg)
                px(5, 12, 6, 3, fg)
                px(6, 8, 4, 4, bg)
            }
            "gamepad-off" -> {
                px(2, 5, 12, 6, fg)
                px(1, 7, 2, 5, fg)
                px(13, 7, 2, 5, fg)
                px(4, 7, 3, 1, bg)
                px(5, 6, 1, 3, bg)
                px(10, 7, 1, 1, bg)
                px(11, 8, 1, 1, bg)
                px(2, 2, 2, 2, accent)
                px(4, 4, 2, 2, accent)
                px(10, 10, 2, 2, accent)
                px(12, 12, 2, 2, accent)
            }
            "music" -> {
                px(6, 2, 8, 2, fg)
                px(6, 4, 2, 7, fg)
                px(12, 4, 2, 6, fg)
                px(3, 10, 4, 3, fg)
                px(9, 9, 4, 3, fg)
            }
            "chess-knight" -> {
                px(6, 2, 5, 2, fg)
                px(4, 4, 8, 3, fg)
                px(3, 6, 4, 2, fg)
                px(7, 7, 5, 3, fg)
                px(5, 10, 7, 2, fg)
                px(4, 12, 9, 2, fg)
                px(7, 4, 1, 1, bg)
            }
            "star" -> {
                px(7, 1, 2, 3, fg)
                px(5, 4, 6, 2, fg)
                px(1, 6, 14, 2, fg)
                px(3, 8, 10, 2, fg)
                px(4, 10, 3, 2, fg)
                px(9, 10, 3, 2, fg)
                px(3, 12, 2, 2, fg)
                px(11, 12, 2, 2, fg)
            }
            "flask" -> {
                px(6, 1, 4, 2, fg)
                px(7, 3, 2, 4, fg)
                px(5, 7, 6, 2, fg)
                px(3, 9, 10, 5, fg)
                px(5, 10, 6, 2, bg)
            }
            "pencil" -> {
                px(11, 2, 3, 3, fg)
                px(9, 4, 3, 3, fg)
                px(7, 6, 3, 3, fg)
                px(5, 8, 3, 3, fg)
                px(3, 10, 3, 3, fg)
                px(2, 12, 2, 2, fg)
            }
            "clock" -> {
                px(4, 2, 8, 2, fg)
                px(4, 12, 8, 2, fg)
                px(2, 4, 2, 8, fg)
                px(12, 4, 2, 8, fg)
                px(7, 4, 2, 5, fg)
                px(7, 7, 4, 2, fg)
            }
            "stats" -> {
                px(2, 12, 12, 2, fg)
                px(3, 8, 2, 4, fg)
                px(7, 5, 2, 7, fg)
                px(11, 3, 2, 9, accent)
            }
            "settings" -> {
                px(6, 2, 4, 2, fg)
                px(6, 12, 4, 2, fg)
                px(2, 6, 2, 4, fg)
                px(12, 6, 2, 4, fg)
                px(4, 4, 8, 8, fg)
                px(6, 6, 4, 4, bg)
            }
            else -> {
                px(4, 1, 8, 2, fg)
                px(4, 13, 8, 2, fg)
                px(1, 4, 2, 8, fg)
                px(13, 4, 2, 8, fg)
                px(5, 5, 6, 2, fg)
                px(5, 9, 6, 2, fg)
                px(5, 5, 2, 6, fg)
                px(9, 5, 2, 6, fg)
                px(7, 7, 2, 2, accent)
            }
        }
    }
}

@Composable
fun SmoothVectorIcon(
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
        val sw = max(1.6.dp.toPx(), size.minDimension * 0.095f)
        val stroke = Stroke(width = sw, cap = StrokeCap.Round, join = StrokeJoin.Round)

        when (id) {
            "target" -> {
                val c = Offset(w * 0.5f, h * 0.5f)
                drawCircle(color = fg, radius = w * 0.39f, center = c, style = stroke)
                drawCircle(color = fg.copy(alpha = 0.72f), radius = w * 0.22f, center = c, style = stroke)
                drawCircle(color = fg, radius = w * 0.075f, center = c)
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
fun SunMoonPixelIcon(
    isDark: Boolean,
    sizeDp: Dp = 18.dp,
) {
    if (LocalInterfaceStyle.current != "pixel") {
        SmoothSunMoonIcon(isDark = isDark, sizeDp = sizeDp)
        return
    }

    val c = LocalPixelColors.current
    val fg = c.text
    Canvas(modifier = Modifier.size(sizeDp)) {
        if (isDark) {
            px(5, 2, 6, 2, fg)
            px(3, 4, 4, 8, fg)
            px(5, 12, 6, 2, fg)
            px(11, 4, 2, 2, fg)
        } else {
            px(7, 1, 2, 2, fg)
            px(7, 13, 2, 2, fg)
            px(1, 7, 2, 2, fg)
            px(13, 7, 2, 2, fg)
            px(5, 5, 6, 6, fg)
            px(3, 3, 2, 2, fg)
            px(11, 3, 2, 2, fg)
            px(3, 11, 2, 2, fg)
            px(11, 11, 2, 2, fg)
        }
    }
}

@Composable
fun SmoothSunMoonIcon(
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
