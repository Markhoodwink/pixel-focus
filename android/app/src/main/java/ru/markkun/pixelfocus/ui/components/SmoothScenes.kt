package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin
import kotlinx.coroutines.delay
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun SmoothSceneBanner(
    themeId: String,
    colorScheme: String,
    isActive: Boolean,
    mascot: SceneMascotConfig,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    var phase by remember { mutableFloatStateOf(0f) }
    var jumpPx by remember { mutableFloatStateOf(0f) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(64L)
            phase += 0.11f
        }
    }

    LaunchedEffect(mascot.pokeTick) {
        if (mascot.pokeTick > 0) {
            jumpPx = -6f
            delay(200L)
            jumpPx = 0f
        }
    }

    val shape = RoundedCornerShape(18.dp)
    BoxWithConstraints(
        modifier = modifier
            .fillMaxWidth()
            .height(198.dp)
            .clip(shape)
            .border(1.dp, if (isActive) g.activeBorder else g.borderBottom, shape),
    ) {
        val isDark = colorScheme == "dark"
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val bottomMargin = max(36f, h * 0.19f)
            val topHeadroom = max(52f, h * 0.27f)
            val mascotSize = ((h - bottomMargin - topHeadroom) / 1.18f).coerceIn(36f, 92f * density)
            val mx = w * 0.5f
            val my = h - bottomMargin
            val groundY = minOf(h - 40f, my - 8f)

            when (themeId) {
                "tropical-forest" -> drawSmoothTropicalScene(w, h, groundY, isDark, isActive, phase)
                "midnight-aurora" -> drawSmoothAuroraScene(w, h, groundY, isDark, isActive, phase)
                else -> drawSmoothNewYearScene(w, h, groundY, isDark, isActive, phase)
            }

            drawSmoothFlame(
                anchorX = mx,
                anchorY = my,
                flameSize = mascotSize,
                phase = phase,
                stageId = mascot.stageId,
                heatTier = mascot.heatTier,
                flameColor = mascot.flameColor,
                accessory = mascot.accessory,
                mood = mascot.mood,
                jumpOffsetPx = jumpPx,
                showHalo = true,
            )
        }

        if (mascot.onPoke != null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .semantics { contentDescription = "Погладить маскота ${mascot.name}" }
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = mascot.onPoke,
                    ),
            )
        }

        if (!mascot.speechText.isNullOrBlank()) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 10.dp, start = 14.dp, end = 14.dp)
                    .widthIn(max = maxWidth * 0.9f)
                    .clip(RoundedCornerShape(999.dp))
                    .background(g.speechBg, RoundedCornerShape(999.dp))
                    .border(1.dp, g.activeBorder, RoundedCornerShape(999.dp))
                    .padding(horizontal = 14.dp, vertical = 6.dp),
            ) {
                Text(
                    text = buildAnnotatedString {
                        withStyle(SpanStyle(color = g.accent, fontWeight = FontWeight.Bold)) {
                            append("${mascot.name}: ")
                        }
                        withStyle(SpanStyle(color = g.text, fontWeight = FontWeight.SemiBold)) {
                            append(mascot.speechText)
                        }
                    },
                    fontFamily = GlassFontFamily,
                    fontSize = 12.sp,
                    lineHeight = 16.sp,
                    textAlign = TextAlign.Center,
                )
            }
        }
    }
}

private fun DrawScope.drawSmoothNewYearScene(
    w: Float,
    h: Float,
    groundY: Float,
    isDark: Boolean,
    isActive: Boolean,
    phase: Float,
) {
    drawRect(
        brush = Brush.verticalGradient(
            if (isDark) listOf(Color(0xFF040818), Color(0xFF0D1A3A), Color(0xFF172B58))
            else listOf(Color(0xFF7FB3E8), Color(0xFFB7D7F6), Color(0xFFE2EFFB)),
        ),
    )

    // Crescent moon
    val moonX = w * 0.82f
    val moonY = h * 0.18f
    drawCircle(color = Color(0xFFFFF9E6), radius = 11.dp.toPx(), center = Offset(moonX, moonY))
    drawCircle(
        color = if (isDark) Color(0xFF060D23) else Color(0xFF96C2ED),
        radius = 9.2.dp.toPx(),
        center = Offset(moonX + 4.5.dp.toPx(), moonY - 1.5.dp.toPx()),
    )

    // Snow hills
    val mountain = Path().apply {
        moveTo(0f, groundY)
        lineTo(w * 0.18f, groundY - 40.dp.toPx())
        lineTo(w * 0.36f, groundY - 14.dp.toPx())
        lineTo(w * 0.58f, groundY - 46.dp.toPx())
        lineTo(w * 0.80f, groundY - 16.dp.toPx())
        lineTo(w, groundY - 26.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(mountain, color = if (isDark) Color(0xB01A2E5E) else Color(0x8C7498C6))

    // Foreground snowbank
    drawRect(
        brush = Brush.verticalGradient(
            listOf(Color(0xFFDBE6F2), Color(0xFFA4B8D0), Color(0xFF3B4E70)),
            startY = groundY,
            endY = h,
        ),
        topLeft = Offset(0f, groundY),
        size = Size(w, h - groundY),
    )

    // Cozy cabin on the left
    val cw = minOf(82.dp.toPx(), w * 0.21f)
    val ch = 36.dp.toPx()
    val cx = w * 0.06f
    val cy = groundY - ch * 0.94f
    drawRect(color = Color(0xFF3A4F73), topLeft = Offset(cx + 3f, cy + ch * 0.3f), size = Size(cw - 6f, ch * 0.72f))
    val roof = Path().apply {
        moveTo(cx - 4f, cy + ch * 0.32f)
        lineTo(cx + cw / 2f, cy - ch * 0.16f)
        lineTo(cx + cw + 4f, cy + ch * 0.32f)
        close()
    }
    drawPath(roof, color = Color(0xFFB91C1C))
    drawRect(
        color = if (isActive) Color(0xFFFFD166) else Color(0xFFF4B942),
        topLeft = Offset(cx + cw * 0.18f, cy + ch * 0.48f),
        size = Size(cw * 0.24f, ch * 0.32f),
    )

    // Decorated pine on the right
    val tx = w * 0.85f
    val ty = groundY
    val tree = Path().apply {
        moveTo(tx, ty - 62.dp.toPx())
        lineTo(tx + 24.dp.toPx(), ty - 6.dp.toPx())
        lineTo(tx - 24.dp.toPx(), ty - 6.dp.toPx())
        close()
    }
    drawPath(tree, color = Color(0xFF114B3E))
    drawCircle(color = Color(0xFFFDE047), radius = 3.5.dp.toPx(), center = Offset(tx, ty - 64.dp.toPx()))

    // Drifting snow
    for (i in 0 until 24) {
        val sx = ((i * 53f + phase * 14f) % w)
        val sy = ((i * 31f + phase * 22f * (0.8f + (i % 3) * 0.2f)) % h)
        drawCircle(
            color = Color.White.copy(alpha = 0.55f),
            radius = if (i % 4 == 0) 2.2f else 1.4f,
            center = Offset(sx, sy),
        )
    }
}

private fun DrawScope.drawSmoothTropicalScene(
    w: Float,
    h: Float,
    groundY: Float,
    isDark: Boolean,
    isActive: Boolean,
    phase: Float,
) {
    drawRect(
        brush = Brush.verticalGradient(
            if (isDark) listOf(Color(0xFF030810), Color(0xFF071822), Color(0xFF0C262D))
            else listOf(Color(0xFF7BC4B6), Color(0xFFB2DFD2), Color(0xFFDFF2E6)),
        ),
    )

    val moonX = w * 0.82f
    val moonY = h * 0.18f
    drawCircle(
        brush = Brush.radialGradient(
            listOf(Color(0x55CFFAFE), Color.Transparent),
            center = Offset(moonX, moonY),
            radius = 30.dp.toPx(),
        ),
        radius = 30.dp.toPx(),
        center = Offset(moonX, moonY),
    )
    drawCircle(color = Color(0xFFECFEFF), radius = 10.dp.toPx(), center = Offset(moonX, moonY))

    // Canopy silhouette
    val canopy = Path().apply {
        moveTo(0f, groundY)
        quadraticTo(w * 0.18f, groundY - 40.dp.toPx(), w * 0.36f, groundY - 8f)
        quadraticTo(w * 0.54f, groundY - 22.dp.toPx(), w * 0.72f, groundY - 10f)
        quadraticTo(w * 0.88f, groundY - 44.dp.toPx(), w, groundY - 6f)
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(canopy, color = if (isDark) Color(0xD6081D22) else Color(0x6B387662))

    // Palms
    val sway = sin(phase * 0.9f) * (if (isActive) 4f else 2f)
    listOf(w * 0.10f to 14f, w * 0.90f to -14f).forEach { (px, lean) ->
        val topX = px + lean + sway
        val topY = groundY - groundY * 0.56f
        drawLine(
            color = Color(0xFF1B3D3A),
            start = Offset(px, groundY),
            end = Offset(topX, topY),
            strokeWidth = 5.dp.toPx(),
            cap = StrokeCap.Round,
        )
        listOf(-2.5f, -1.7f, -0.9f, -0.2f).forEach { ang ->
            val len = 34.dp.toPx()
            drawLine(
                color = Color(0xFF23574F),
                start = Offset(topX, topY),
                end = Offset(topX + cos(ang) * len, topY + sin(ang) * len + 8f),
                strokeWidth = 3.5.dp.toPx(),
                cap = StrokeCap.Round,
            )
        }
    }

    // Mossy clearing
    drawRect(
        brush = Brush.verticalGradient(
            listOf(Color(0xFF183C38), Color(0xFF0E2422)),
            startY = groundY,
            endY = h,
        ),
        topLeft = Offset(0f, groundY),
        size = Size(w, h - groundY),
    )

    // Fireflies
    for (i in 0 until 12) {
        val fx = ((i * 71f) % (w - 32f)) + 16f + cos(phase * 0.8f + i) * 10f
        val fy = ((i * 29f) % (groundY - 24f)) + 14f + sin(phase * 1.1f + i) * 8f
        val alpha = 0.4f + 0.5f * sin(phase * 2f + i)
        drawCircle(
            color = Color(0xFFFFE082).copy(alpha = alpha.coerceIn(0.15f, 0.9f)),
            radius = 3.dp.toPx(),
            center = Offset(fx, fy),
        )
    }
}

private fun DrawScope.drawSmoothAuroraScene(
    w: Float,
    h: Float,
    groundY: Float,
    isDark: Boolean,
    isActive: Boolean,
    phase: Float,
) {
    drawRect(
        brush = Brush.verticalGradient(
            if (isDark) listOf(Color(0xFF050817), Color(0xFF090D1F), Color(0xFF161F47))
            else listOf(Color(0xFF739CE0), Color(0xFFA8C6F5), Color(0xFFDBEAFE)),
        ),
    )

    // Undulating aurora ribbons
    val wave = sin(phase * 0.7f) * 10.dp.toPx()
    val wave2 = cos(phase * 0.55f) * 8.dp.toPx()
    val ribbon = Path().apply {
        moveTo(0f, h * 0.22f + wave)
        cubicTo(w * 0.32f, h * 0.12f + wave2, w * 0.66f, h * 0.34f - wave, w, h * 0.18f - wave2)
        lineTo(w, h * 0.42f)
        cubicTo(w * 0.66f, h * 0.52f - wave, w * 0.32f, h * 0.30f + wave2, 0f, h * 0.40f + wave)
        close()
    }
    drawPath(
        path = ribbon,
        brush = Brush.horizontalGradient(
            listOf(
                Color.Transparent,
                Color(0xFF2DD4BF).copy(alpha = if (isActive) 0.36f else 0.25f),
                Color(0xFFA78BFA).copy(alpha = 0.24f),
                Color.Transparent,
            ),
        ),
    )

    // Arctic stars
    for (i in 0 until 10) {
        val sx = w * (0.08f + i * 0.09f)
        val sy = h * (0.11f + (i % 3) * 0.06f)
        val a = (0.45f + 0.5f * sin(phase * 1.5f + i)).coerceIn(0.2f, 0.95f)
        drawCircle(color = Color(0xFFE2F1FF).copy(alpha = a), radius = 1.6.dp.toPx(), center = Offset(sx, sy))
    }

    // Arctic ridge
    val ridge = Path().apply {
        moveTo(0f, groundY)
        lineTo(w * 0.15f, groundY - 38.dp.toPx())
        lineTo(w * 0.32f, groundY - 12.dp.toPx())
        lineTo(w * 0.52f, groundY - 46.dp.toPx())
        lineTo(w * 0.72f, groundY - 16.dp.toPx())
        lineTo(w * 0.88f, groundY - 40.dp.toPx())
        lineTo(w, groundY - 10.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(ridge, color = if (isDark) Color(0xD6121C42) else Color(0x8C6380BA))

    // Frost snow foreground
    drawRect(
        brush = Brush.verticalGradient(
            if (isDark) listOf(Color(0xFFCFE2FF), Color(0xFF8BA7D9), Color(0xFF2B3D70))
            else listOf(Color(0xFFEEF5FF), Color(0xFFC7DBF9), Color(0xFF94B3E5)),
            startY = groundY,
            endY = h,
        ),
        topLeft = Offset(0f, groundY),
        size = Size(w, h - groundY),
    )

    // Glowing lantern on left
    val lx = w * 0.14f
    val postTop = groundY - 26.dp.toPx()
    drawLine(color = Color(0xFF334155), start = Offset(lx, groundY), end = Offset(lx, postTop), strokeWidth = 2.5.dp.toPx())
    drawLine(color = Color(0xFF334155), start = Offset(lx, postTop), end = Offset(lx + 9.dp.toPx(), postTop), strokeWidth = 2.5.dp.toPx())
    val lampCenter = Offset(lx + 9.dp.toPx(), postTop + 5.dp.toPx())
    drawCircle(
        brush = Brush.radialGradient(listOf(Color(0xB8F59E0B), Color.Transparent), center = lampCenter, radius = 22.dp.toPx()),
        radius = 22.dp.toPx(),
        center = lampCenter,
    )
    drawCircle(color = Color(0xFFFBBF24), radius = 3.5.dp.toPx(), center = lampCenter)

    // Drifting aurora frost motes
    for (i in 0 until 18) {
        val fx = ((i * 61f + phase * 10f) % w)
        val fy = ((i * 27f + phase * 18f) % h)
        drawCircle(color = Color(0xFFE2F1FF).copy(alpha = 0.45f), radius = 1.5f, center = Offset(fx, fy))
    }
}
