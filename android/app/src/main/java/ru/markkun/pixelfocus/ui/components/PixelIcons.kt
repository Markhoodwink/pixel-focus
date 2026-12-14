package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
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
fun SunMoonPixelIcon(
    isDark: Boolean,
    sizeDp: Dp = 18.dp,
) {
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
