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
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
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
import kotlin.math.abs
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
            .height(210.dp)
            .clip(shape)
            .border(1.dp, if (isActive) g.activeBorder else g.borderBottom, shape),
    ) {
        val isDark = colorScheme == "dark"
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val bottomMargin = max(36.dp.toPx(), h * 0.19f)
            val topHeadroom = max(52.dp.toPx(), h * 0.27f)
            val mascotSize = ((h - bottomMargin - topHeadroom) / 1.18f).coerceIn(36.dp.toPx(), 92.dp.toPx())
            val mx = w * 0.5f
            val my = h - bottomMargin
            val groundY = minOf(h - 38.dp.toPx(), my - 8.dp.toPx())

            when (themeId) {
                "tropical-forest" -> drawSmoothTropicalScene(w, h, groundY, mx, my, mascotSize, isDark, isActive, phase)
                "midnight-aurora" -> drawSmoothAuroraScene(w, h, groundY, mx, my, isDark, isActive, phase)
                else -> drawSmoothNewYearScene(w, h, groundY, mx, my, isDark, isActive, phase)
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
                microScene = mascot.microScene,
                jumpOffsetPx = jumpPx,
                showHalo = true,
                showGroundPool = true,
            )

            if (themeId != "tropical-forest" && themeId != "midnight-aurora") {
                drawNewYearSnowAndSteam(w, h, mx, my, mascotSize, mascot.mood != MascotMood.PAUSED, isActive, phase)
            } else if (themeId == "tropical-forest") {
                drawTropicalForegroundAndFireflies(w, h, groundY, isDark, isActive, phase)
            }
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

private fun DrawScope.drawSmoothPine(
    x: Float,
    baseY: Float,
    h: Float,
    color: Color,
    snowTint: Color? = null,
) {
    val halfW = h * 0.42f
    val pine = Path().apply {
        moveTo(x, baseY - h)
        quadraticTo(x + halfW * 0.65f, baseY - h * 0.35f, x + halfW, baseY)
        lineTo(x - halfW, baseY)
        quadraticTo(x - halfW * 0.65f, baseY - h * 0.35f, x, baseY - h)
        close()
    }
    drawPath(pine, color = color)
    if (snowTint != null) {
        val snow = Path().apply {
            moveTo(x, baseY - h)
            quadraticTo(x - halfW * 0.28f, baseY - h * 0.55f, x - halfW * 0.52f, baseY - h * 0.34f)
            quadraticTo(x - halfW * 0.10f, baseY - h * 0.42f, x + halfW * 0.12f, baseY - h * 0.52f)
            close()
        }
        drawPath(snow, color = snowTint)
    }
}

private fun DrawScope.drawSmoothNewYearScene(
    w: Float,
    h: Float,
    groundY: Float,
    mx: Float,
    my: Float,
    isDark: Boolean,
    isActive: Boolean,
    phase: Float,
) {
    // Twilight winter sky gradient
    drawRect(
        brush = Brush.verticalGradient(
            if (isDark) listOf(Color(0xFF040818), Color(0xFF0D1A3A), Color(0xFF172B58))
            else listOf(Color(0xFF7FB3E8), Color(0xFFB7D7F6), Color(0xFFE2EFFB)),
        ),
    )

    // Subtle polar aurora glow band
    drawCircle(
        brush = Brush.radialGradient(
            colors = listOf(
                if (isActive) Color(0x2900F0FF) else Color(0x1C38BDF8),
                Color(0x126366F1),
                Color.Transparent,
            ),
            center = Offset(w * 0.48f, h * 0.20f),
            radius = w * 0.56f,
        ),
        radius = w * 0.56f,
        center = Offset(w * 0.48f, h * 0.20f),
    )

    // Crescent moon with soft radial glow halo
    val moonR = 11.dp.toPx()
    val moonX = w * 0.82f
    val moonY = max(moonR + 10.dp.toPx(), h * 0.17f)
    drawCircle(
        brush = Brush.radialGradient(
            listOf(Color(0x5CFFFAEB), Color.Transparent),
            center = Offset(moonX, moonY),
            radius = moonR * 3.1f,
        ),
        radius = moonR * 3.1f,
        center = Offset(moonX, moonY),
    )
    drawCircle(color = Color(0xFFFFF9E6), radius = moonR, center = Offset(moonX, moonY))
    drawCircle(
        color = if (isDark) Color(0xFF060D23) else Color(0xFF96C2ED),
        radius = moonR * 0.84f,
        center = Offset(moonX + moonR * 0.42f, moonY - moonR * 0.16f),
    )

    // Twinkling stars
    val stars = listOf(
        Triple(0.09f, 0.12f, 1.2f),
        Triple(0.21f, 0.21f, 1.4f),
        Triple(0.34f, 0.11f, 1.0f),
        Triple(0.48f, 0.18f, 1.3f),
        Triple(0.61f, 0.10f, 1.1f),
        Triple(0.71f, 0.22f, 1.4f),
        Triple(0.92f, 0.15f, 1.2f),
    )
    for ((rx, ry, sr) in stars) {
        val sx = w * rx
        val sy = max(10.dp.toPx(), h * ry)
        val twinkle = (0.4f + 0.6f * sin(phase * 1.4f + sx * 0.04f)).coerceIn(0.2f, 1f)
        drawCircle(color = Color(0xFFF8FAFC).copy(alpha = twinkle), radius = sr.dp.toPx(), center = Offset(sx, sy))
    }

    // Distant snow-capped mountain range
    val mountain = Path().apply {
        moveTo(0f, groundY)
        lineTo(w * 0.16f, groundY - 46.dp.toPx())
        lineTo(w * 0.34f, groundY - 16.dp.toPx())
        lineTo(w * 0.54f, groundY - 54.dp.toPx())
        lineTo(w * 0.74f, groundY - 20.dp.toPx())
        lineTo(w * 0.90f, groundY - 42.dp.toPx())
        lineTo(w, groundY - 10.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(mountain, color = if (isDark) Color(0xAD1A2E5E) else Color(0x8C7498C6))

    // Atmospheric ridge mist band
    drawRect(
        brush = Brush.verticalGradient(
            listOf(Color.Transparent, Color(0x24BAD6F8)),
            startY = groundY - 36.dp.toPx(),
            endY = groundY + 6.dp.toPx(),
        ),
        topLeft = Offset(0f, groundY - 36.dp.toPx()),
        size = Size(w, 42.dp.toPx()),
    )

    // Far & mid snow-dusted pine silhouettes
    listOf(0.04f, 0.10f, 0.16f, 0.84f, 0.90f, 0.96f).forEachIndexed { idx, rx ->
        drawSmoothPine(w * rx, groundY + 2.dp.toPx(), (26 + (idx % 3) * 8).dp.toPx(), Color(0xFF152750))
    }
    listOf(0.06f, 0.13f, 0.87f, 0.94f).forEachIndexed { idx, rx ->
        drawSmoothPine(
            w * rx,
            groundY + 4.dp.toPx(),
            (36 + (idx % 2) * 10).dp.toPx(),
            Color(0xFF1B365D),
            Color(0x57E2E8F0),
        )
    }

    // Curved foreground snowdrift
    val snowBank = Path().apply {
        moveTo(0f, groundY + 4.dp.toPx())
        quadraticTo(w * 0.25f, groundY - 6.dp.toPx(), w * 0.5f, groundY)
        quadraticTo(w * 0.78f, groundY + 6.dp.toPx(), w, groundY - 3.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(
        snowBank,
        brush = Brush.verticalGradient(
            listOf(Color(0xFFDBE6F2), Color(0xFFA4B8D0), Color(0xFF3B4E70)),
            startY = groundY - 6.dp.toPx(),
            endY = h,
        ),
    )

    // Cozy cabin on the left
    val cw = minOf(84.dp.toPx(), w * 0.21f)
    val ch = 38.dp.toPx()
    val cx = max(10.dp.toPx(), w * 0.065f)
    val cy = groundY - ch * 0.96f

    // Stone chimney + curling smoke puffs
    val chimX = cx + cw * 0.70f
    val chimY = cy - 12.dp.toPx()
    drawRect(color = Color(0xFF334155), topLeft = Offset(chimX, chimY), size = Size(11.dp.toPx(), 22.dp.toPx()))
    val puffCount = if (isActive) 5 else 3
    for (p in 0 until puffCount) {
        val life = ((phase * 0.24f + p.toFloat() / puffCount) % 1f)
        val py = chimY - 4.dp.toPx() - life * 36.dp.toPx()
        val px = chimX + 4.dp.toPx() + sin(phase * 1.4f + p * 2f) * 6.dp.toPx() + life * 7.dp.toPx()
        val pr = (4f + life * 6f).dp.toPx()
        drawCircle(color = Color(0xFFE2E8F0).copy(alpha = (1f - life) * 0.36f), radius = pr, center = Offset(px, py))
    }

    // Wood-plank wall with vertical shading
    drawRect(
        brush = Brush.verticalGradient(listOf(Color(0xFF445C85), Color(0xFF243554)), startY = cy, endY = groundY),
        topLeft = Offset(cx + 3.dp.toPx(), cy + ch * 0.30f),
        size = Size(cw - 6.dp.toPx(), ch * 0.72f),
    )
    for (row in 1..3) {
        val plankY = cy + ch * (0.30f + row * 0.17f)
        drawLine(
            color = Color(0x330F172A),
            start = Offset(cx + 3.dp.toPx(), plankY),
            end = Offset(cx + cw - 3.dp.toPx(), plankY),
            strokeWidth = 1.dp.toPx(),
        )
    }

    // Pitched red roof + thick rounded snow cap
    val roof = Path().apply {
        moveTo(cx - 3.dp.toPx(), cy + ch * 0.34f)
        lineTo(cx + cw / 2f, cy - ch * 0.16f)
        lineTo(cx + cw + 3.dp.toPx(), cy + ch * 0.34f)
        close()
    }
    drawPath(roof, color = Color(0xFFB91C1C))
    val snowCap = Path().apply {
        moveTo(cx - 3.dp.toPx(), cy + ch * 0.32f)
        lineTo(cx + cw / 2f, cy - ch * 0.18f)
        lineTo(cx + cw + 3.dp.toPx(), cy + ch * 0.32f)
    }
    drawPath(
        snowCap,
        color = Color(0xFFF8FAFC),
        style = Stroke(width = 4.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round),
    )

    // Warm 4-pane glowing golden window + light spill on snow
    val winX = cx + cw * 0.16f
    val winY = cy + ch * 0.48f
    val winW = cw * 0.25f
    val winH = ch * 0.32f
    val winCenter = Offset(winX + winW / 2f, winY + winH / 2f)
    drawCircle(
        brush = Brush.radialGradient(
            listOf(if (isActive) Color(0x8FFFB840) else Color(0x61FFD166), Color.Transparent),
            center = winCenter,
            radius = 32.dp.toPx(),
        ),
        radius = 32.dp.toPx(),
        center = winCenter,
    )
    drawRect(
        color = if (isActive) Color(0xFFFFD166) else Color(0xFFF4B942),
        topLeft = Offset(winX, winY),
        size = Size(winW, winH),
    )
    drawRect(
        color = Color(0xFF1E293B),
        topLeft = Offset(winX, winY),
        size = Size(winW, winH),
        style = Stroke(width = 1.6.dp.toPx()),
    )
    drawLine(color = Color(0xFF1E293B), start = Offset(winX + winW / 2f, winY), end = Offset(winX + winW / 2f, winY + winH), strokeWidth = 1.4.dp.toPx())
    drawLine(color = Color(0xFF1E293B), start = Offset(winX, winY + winH / 2f), end = Offset(winX + winW, winY + winH / 2f), strokeWidth = 1.4.dp.toPx())

    val spillCenter = Offset(winX + winW / 2f, groundY + 4.dp.toPx())
    scale(scaleX = 1f, scaleY = 0.22f, pivot = spillCenter) {
        drawCircle(
            brush = Brush.radialGradient(
                listOf(if (isActive) Color(0x57FFBE40) else Color(0x33FFBE40), Color.Transparent),
                center = spillCenter,
                radius = 34.dp.toPx(),
            ),
            radius = 34.dp.toPx(),
            center = spillCenter,
        )
    }

    // Wooden door with brass handle
    val doorX = cx + cw * 0.64f
    val doorW = cw * 0.20f
    val doorH = ch * 0.44f
    drawRect(color = Color(0xFF7F1D1D), topLeft = Offset(doorX, groundY - doorH), size = Size(doorW, doorH))
    drawCircle(color = Color(0xFFFDE047), radius = 1.3.dp.toPx(), center = Offset(doorX + doorW * 0.76f, groundY - doorH * 0.46f))

    // Decorated 4-tier Christmas tree on the right
    val tx = w * 0.84f
    val ty = groundY + 2.dp.toPx()
    drawRect(color = Color(0xFF452719), topLeft = Offset(tx - 5.dp.toPx(), ty - 14.dp.toPx()), size = Size(10.dp.toPx(), 14.dp.toPx()))
    val tiers = listOf(
        Triple(64.dp.toPx(), 23.dp.toPx(), ty - 12.dp.toPx()),
        Triple(50.dp.toPx(), 21.dp.toPx(), ty - 29.dp.toPx()),
        Triple(36.dp.toPx(), 19.dp.toPx(), ty - 45.dp.toPx()),
        Triple(22.dp.toPx(), 17.dp.toPx(), ty - 59.dp.toPx()),
    )
    tiers.forEachIndexed { idx, (tw, th, tierY) ->
        val bough = Path().apply {
            moveTo(tx, tierY - th)
            quadraticTo(tx + tw * 0.45f, tierY - th * 0.25f, tx + tw / 2f, tierY)
            quadraticTo(tx, tierY + 3.dp.toPx(), tx - tw / 2f, tierY)
            quadraticTo(tx - tw * 0.45f, tierY - th * 0.25f, tx, tierY - th)
            close()
        }
        drawPath(bough, color = if (idx % 2 == 0) Color(0xFF114B3E) else Color(0xFF166552))
    }

    // Star topper + glowing bokeh fairy lights
    val starY = tiers.last().third - tiers.last().second - 2.dp.toPx()
    val starPulse = 0.75f + 0.25f * sin(phase * 2.5f)
    drawCircle(
        brush = Brush.radialGradient(
            listOf(Color(0xFFFDE047).copy(alpha = 0.8f * starPulse), Color.Transparent),
            center = Offset(tx, starY),
            radius = 17.dp.toPx(),
        ),
        radius = 17.dp.toPx(),
        center = Offset(tx, starY),
    )
    drawCircle(color = Color(0xFFFDE047), radius = 4.dp.toPx(), center = Offset(tx, starY))

    val lights = listOf(
        Triple(-15f, -19f, Color(0xFFFF6B6B)),
        Triple(14f, -18f, Color(0xFFFFD166)),
        Triple(-2f, -22f, Color(0xFF00F0FF)),
        Triple(-10f, -36f, Color(0xFFFF9E00)),
        Triple(10f, -34f, Color(0xFFFF6B6B)),
        Triple(-6f, -49f, Color(0xFFFFD166)),
        Triple(6f, -47f, Color(0xFF00F0FF)),
        Triple(0f, -59f, Color(0xFFFF9E00)),
    )
    lights.forEachIndexed { idx, (ox, oy, col) ->
        val alpha = (0.45f + 0.55f * sin(phase * (if (isActive) 3.2f else 1.8f) + idx * 1.1f)).coerceIn(0.2f, 1f)
        val pos = Offset(tx + ox.dp.toPx(), ty + oy.dp.toPx())
        drawCircle(color = col.copy(alpha = alpha), radius = 4.2.dp.toPx(), center = pos)
        drawCircle(color = Color.White, radius = 1.5.dp.toPx(), center = pos)
    }

    // Warm golden pool on snow directly under Искорка
    val mascotPool = Offset(mx, my + 2.dp.toPx())
    scale(scaleX = 1f, scaleY = 0.25f, pivot = mascotPool) {
        drawCircle(
            brush = Brush.radialGradient(
                listOf(Color(0x52FFBE40), Color.Transparent),
                center = mascotPool,
                radius = 56.dp.toPx(),
            ),
            radius = 56.dp.toPx(),
            center = mascotPool,
        )
    }
}

private fun DrawScope.drawNewYearSnowAndSteam(
    w: Float,
    h: Float,
    mx: Float,
    my: Float,
    mascotSize: Float,
    emitSteam: Boolean,
    isActive: Boolean,
    phase: Float,
) {
    val speedMul = if (isActive) 1.15f else 0.85f
    for (i in 0 until 36) {
        val baseX = ((i * 53f + sin(phase * 0.7f + i) * 14f) % w + w) % w
        val baseY = ((i * 31f + phase * 22f * speedMul * (0.7f + (i % 4) * 0.18f)) % h)
        val nearMascot = emitSteam &&
            abs(baseX - mx) <= mascotSize * 0.42f &&
            baseY >= my - mascotSize * 0.85f &&
            baseY <= my - mascotSize * 0.15f
        if (!nearMascot) {
            val r = if (i % 5 == 0) 2.2f else if (i % 3 == 0) 1.6f else 1.1f
            drawCircle(
                color = Color(0xFFF8FAFC).copy(alpha = 0.45f + (i % 4) * 0.13f),
                radius = r.dp.toPx() * 0.65f,
                center = Offset(baseX, baseY),
            )
        }
    }
    if (emitSteam) {
        for (s in 0 until 4) {
            val life = ((phase * 0.55f + s * 0.25f) % 1f)
            val sx = mx + sin(phase * 2.1f + s * 1.7f) * mascotSize * 0.22f
            val sy = my - mascotSize * 0.78f - life * 20.dp.toPx()
            drawCircle(
                color = Color(0xFFF1F5F9).copy(alpha = (1f - life) * 0.42f),
                radius = (1.6f + life * 1.8f).dp.toPx(),
                center = Offset(sx, sy),
            )
        }
    }
}

private fun DrawScope.drawSmoothPalm(
    baseX: Float,
    groundY: Float,
    palmH: Float,
    leanX: Float,
    sway: Float,
    trunkColor: Color,
    frondColor: Color,
    highlightColor: Color,
) {
    val topX = baseX + leanX + sway
    val topY = groundY - palmH
    val trunk = Path().apply {
        moveTo(baseX, groundY + 4.dp.toPx())
        quadraticTo(baseX + leanX * 0.45f, groundY - palmH * 0.55f, topX, topY)
    }
    drawPath(trunk, color = trunkColor, style = Stroke(width = max(3.5f, palmH * 0.08f), cap = StrokeCap.Round))

    val angles = listOf(-2.75f, -2.18f, -1.5f, -0.82f, -0.25f, 0.35f)
    angles.forEachIndexed { idx, ang ->
        val len = palmH * (0.42f + (idx % 2) * 0.09f)
        val tipX = topX + cos(ang + sway * 0.008f) * len
        val tipY = topY + sin(ang + sway * 0.008f) * len + len * 0.26f
        val ctrlX = (topX + tipX) / 2f
        val ctrlY = minOf(topY, tipY) - len * 0.24f
        val frond = Path().apply {
            moveTo(topX, topY)
            quadraticTo(ctrlX, ctrlY, tipX, tipY)
        }
        drawPath(
            frond,
            color = if (idx % 2 == 0) frondColor else highlightColor,
            style = Stroke(width = max(2.6f, palmH * 0.055f), cap = StrokeCap.Round),
        )
    }
}

private fun DrawScope.drawSmoothTropicalScene(
    w: Float,
    h: Float,
    groundY: Float,
    fx: Float,
    fy: Float,
    mascotSize: Float,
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

    val moonR = 11.dp.toPx()
    val moonX = w * 0.82f
    val moonY = max(moonR + 10.dp.toPx(), h * 0.17f)
    drawCircle(
        brush = Brush.radialGradient(listOf(Color(0x4DCFFAFE), Color.Transparent), center = Offset(moonX, moonY), radius = moonR * 3.2f),
        radius = moonR * 3.2f,
        center = Offset(moonX, moonY),
    )
    drawCircle(color = Color(0xFFECFEFF), radius = moonR, center = Offset(moonX, moonY))

    listOf(0.11f to 0.14f, 0.26f to 0.10f, 0.42f to 0.17f, 0.59f to 0.11f, 0.70f to 0.21f, 0.92f to 0.14f).forEach { (rx, ry) ->
        val sx = w * rx
        val sy = max(10.dp.toPx(), h * ry)
        val a = (0.4f + 0.5f * sin(phase * 1.5f + sx * 0.03f)).coerceIn(0.2f, 0.95f)
        drawCircle(color = Color(0xFFECFEFF).copy(alpha = a), radius = 1.3.dp.toPx(), center = Offset(sx, sy))
    }

    val canopy = Path().apply {
        moveTo(0f, groundY)
        quadraticTo(w * 0.16f, groundY - 44.dp.toPx(), w * 0.34f, groundY - 8.dp.toPx())
        quadraticTo(w * 0.50f, groundY - 24.dp.toPx(), w * 0.68f, groundY - 10.dp.toPx())
        quadraticTo(w * 0.84f, groundY - 48.dp.toPx(), w, groundY - 6.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(canopy, color = if (isDark) Color(0xD6081D22) else Color(0x6B387662))

    val sway = sin(phase * 0.9f) * (if (isActive) 4.2.dp.toPx() else 2.1.dp.toPx())
    drawSmoothPalm(w * 0.09f, groundY, 72.dp.toPx(), 16.dp.toPx(), sway, Color(0xFF132A2E), Color(0xFF193D3D), Color(0xFF255A51))
    drawSmoothPalm(w * 0.24f, groundY, 88.dp.toPx(), 12.dp.toPx(), sway * 0.8f, Color(0xFF132A2E), Color(0xFF1D4845), Color(0xFF2A665B))
    drawSmoothPalm(w * 0.76f, groundY, 84.dp.toPx(), -12.dp.toPx(), -sway * 0.8f, Color(0xFF132A2E), Color(0xFF1D4845), Color(0xFF2A665B))
    drawSmoothPalm(w * 0.91f, groundY, 70.dp.toPx(), -16.dp.toPx(), -sway, Color(0xFF132A2E), Color(0xFF193D3D), Color(0xFF255A51))

    // Curved mossy clearing
    val clearing = Path().apply {
        moveTo(0f, groundY + 3.dp.toPx())
        quadraticTo(w * 0.28f, groundY - 4.dp.toPx(), w * 0.5f, groundY)
        quadraticTo(w * 0.75f, groundY + 4.dp.toPx(), w, groundY - 2.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(
        clearing,
        brush = Brush.verticalGradient(
            listOf(Color(0xFF183C38), Color(0xFF102826), Color(0xFF081616)),
            startY = groundY - 4.dp.toPx(),
            endY = h,
        ),
    )

    // Campfire light pool + stones + crossed logs
    val poolCenter = Offset(fx, fy + 2.dp.toPx())
    scale(scaleX = 1f, scaleY = 0.22f, pivot = poolCenter) {
        drawCircle(
            brush = Brush.radialGradient(
                listOf(
                    if (isActive) Color(0x5CFF9E00) else Color(0x38FF9E00),
                    Color(0x1AFF6B00),
                    Color.Transparent,
                ),
                center = poolCenter,
                radius = 120.dp.toPx(),
            ),
            radius = 120.dp.toPx(),
            center = poolCenter,
        )
    }
    for (i in -3..3) {
        val sx = fx + i * 8.dp.toPx()
        val sy = fy + 2.dp.toPx() + abs(i) * 0.5.dp.toPx()
        drawOval(
            color = Color(0xFF1E293B),
            topLeft = Offset(sx - 5.5.dp.toPx(), sy - 3.dp.toPx()),
            size = Size(11.dp.toPx(), 6.dp.toPx()),
        )
    }
    drawLine(
        color = Color(0xFF5D3A24),
        start = Offset(fx - 18.dp.toPx(), fy + 1.dp.toPx()),
        end = Offset(fx + 18.dp.toPx(), fy - 5.dp.toPx()),
        strokeWidth = 4.dp.toPx(),
        cap = StrokeCap.Round,
    )
    drawLine(
        color = Color(0xFF422717),
        start = Offset(fx + 18.dp.toPx(), fy + 1.dp.toPx()),
        end = Offset(fx - 18.dp.toPx(), fy - 5.dp.toPx()),
        strokeWidth = 4.dp.toPx(),
        cap = StrokeCap.Round,
    )

    // Rising glowing embers
    for (i in 0 until 10) {
        val rise = ((phase * 0.55f + i * 0.1f) % 1f) * mascotSize * 0.9f
        val ey = fy - 12.dp.toPx() - rise
        val ex = fx + ((i % 7) - 3) * 5.dp.toPx() + sin(phase * 1.6f + i * 0.85f) * 8.dp.toPx()
        if (ey > 8.dp.toPx()) {
            drawCircle(
                color = Color(0xFFFFC85C).copy(alpha = (1f - rise / (mascotSize * 0.9f)).coerceIn(0f, 0.85f)),
                radius = 1.9.dp.toPx(),
                center = Offset(ex, ey),
            )
        }
    }
}

private fun DrawScope.drawTropicalForegroundAndFireflies(
    w: Float,
    h: Float,
    groundY: Float,
    isDark: Boolean,
    isActive: Boolean,
    phase: Float,
) {
    // Foreground framing fern tufts
    drawOval(
        color = Color(0xFF0D2624),
        topLeft = Offset(-12.dp.toPx(), groundY - 8.dp.toPx()),
        size = Size(72.dp.toPx(), 30.dp.toPx()),
    )
    drawOval(
        color = Color(0xFF0D2624),
        topLeft = Offset(w - 60.dp.toPx(), groundY - 8.dp.toPx()),
        size = Size(72.dp.toPx(), 30.dp.toPx()),
    )

    // Drifting fireflies with light halos and trails
    for (i in 0 until 16) {
        val sp = 0.7f + (i % 3) * 0.25f
        val ph = i * 1.1f
        val baseX = 24.dp.toPx() + ((i * 57.dp.toPx()) % max(48.dp.toPx(), w - 48.dp.toPx()))
        val baseY = 18.dp.toPx() + ((i * 23.dp.toPx()) % max(36.dp.toPx(), groundY - 26.dp.toPx()))
        val px = baseX + cos(phase * 0.8f * sp + ph) * 11.dp.toPx()
        val py = baseY + sin(phase * 1.1f * sp + ph) * 8.dp.toPx()
        val prevX = baseX + cos((phase - 0.35f) * 0.8f * sp + ph) * 11.dp.toPx()
        val prevY = baseY + sin((phase - 0.35f) * 1.1f * sp + ph) * 8.dp.toPx()
        val pulse = 0.5f + 0.5f * sin(phase * 1.9f + ph)
        val alpha = ((if (isDark || isActive) 0.95f else 0.72f) * (0.35f + pulse * 0.65f)).coerceIn(0.1f, 1f)

        drawLine(
            color = Color(0xFFFFE082).copy(alpha = alpha * 0.4f),
            start = Offset(prevX, prevY),
            end = Offset(px, py),
            strokeWidth = 1.6.dp.toPx(),
            cap = StrokeCap.Round,
        )
        drawCircle(
            brush = Brush.radialGradient(
                listOf(Color(0xFFFFF2CC).copy(alpha = alpha), Color(0xA6FFD166).copy(alpha = alpha * 0.65f), Color.Transparent),
                center = Offset(px, py),
                radius = 8.dp.toPx(),
            ),
            radius = 8.dp.toPx(),
            center = Offset(px, py),
        )
    }
}

private fun DrawScope.drawSmoothAuroraScene(
    w: Float,
    h: Float,
    groundY: Float,
    mx: Float,
    my: Float,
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

    // Two undulating semi-transparent aurora curtains
    for (r in 0..1) {
        val baseRibbonY = h * (if (r == 0) 0.22f else 0.32f)
        val wave = sin(phase * 0.7f + r * 1.9f) * 11.dp.toPx()
        val wave2 = cos(phase * 0.55f + r * 2.4f) * 9.dp.toPx()
        val ribbon = Path().apply {
            moveTo(0f, baseRibbonY + wave)
            cubicTo(
                w * 0.30f,
                baseRibbonY - 24.dp.toPx() + wave2,
                w * 0.65f,
                baseRibbonY + 20.dp.toPx() - wave,
                w,
                baseRibbonY - wave2,
            )
            lineTo(w, baseRibbonY + 40.dp.toPx())
            cubicTo(
                w * 0.65f,
                baseRibbonY + 52.dp.toPx() - wave,
                w * 0.30f,
                baseRibbonY + 18.dp.toPx() + wave2,
                0f,
                baseRibbonY + 38.dp.toPx() + wave,
            )
            close()
        }
        val colors = if (r == 0) {
            listOf(
                Color.Transparent,
                Color(0xFF2DD4BF).copy(alpha = if (isActive) 0.36f else 0.25f),
                Color(0xFFA78BFA).copy(alpha = 0.22f),
                Color.Transparent,
            )
        } else {
            listOf(
                Color.Transparent,
                Color(0xFFA78BFA).copy(alpha = 0.22f),
                Color(0xFF5EEAD4).copy(alpha = 0.18f),
                Color.Transparent,
            )
        }
        drawPath(path = ribbon, brush = Brush.horizontalGradient(colors))
    }

    // Twinkling arctic stars
    listOf(
        Triple(0.08f, 0.14f, 1.3f),
        Triple(0.19f, 0.24f, 1.0f),
        Triple(0.31f, 0.11f, 1.4f),
        Triple(0.44f, 0.19f, 1.1f),
        Triple(0.58f, 0.12f, 1.4f),
        Triple(0.72f, 0.21f, 1.1f),
        Triple(0.83f, 0.14f, 1.5f),
        Triple(0.92f, 0.24f, 1.2f),
    ).forEach { (rx, ry, sr) ->
        val sx = w * rx
        val sy = max(8.dp.toPx(), h * ry)
        val twinkle = (0.45f + 0.55f * sin(phase * 1.6f + sx * 0.05f)).coerceIn(0.2f, 1f)
        drawCircle(color = Color(0xFFE2F1FF).copy(alpha = twinkle), radius = sr.dp.toPx(), center = Offset(sx, sy))
    }

    // Arctic mountain ridge silhouette
    val ridge = Path().apply {
        moveTo(0f, groundY + 2.dp.toPx())
        lineTo(w * 0.14f, groundY - 42.dp.toPx())
        lineTo(w * 0.30f, groundY - 16.dp.toPx())
        lineTo(w * 0.48f, groundY - 48.dp.toPx())
        lineTo(w * 0.66f, groundY - 20.dp.toPx())
        lineTo(w * 0.85f, groundY - 44.dp.toPx())
        lineTo(w, groundY - 6.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(ridge, color = if (isDark) Color(0xD6121C42) else Color(0x8C6380BA))

    // Curved frosted snow foreground
    val frost = Path().apply {
        moveTo(0f, groundY + 4.dp.toPx())
        quadraticTo(w * 0.25f, groundY - 5.dp.toPx(), w * 0.5f, groundY)
        quadraticTo(w * 0.78f, groundY + 5.dp.toPx(), w, groundY - 2.dp.toPx())
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(
        frost,
        brush = Brush.verticalGradient(
            if (isDark) listOf(Color(0xFFCFE2FF), Color(0xFF8BA7D9), Color(0xFF2B3D70))
            else listOf(Color(0xFFEEF5FF), Color(0xFFC7DBF9), Color(0xFF94B3E5)),
            startY = groundY - 5.dp.toPx(),
            endY = h,
        ),
    )

    // Warm golden pool under Искорка
    val mascotPool = Offset(mx, my + 2.dp.toPx())
    scale(scaleX = 1f, scaleY = 0.24f, pivot = mascotPool) {
        drawCircle(
            brush = Brush.radialGradient(listOf(Color(0x4DFFBE40), Color.Transparent), center = mascotPool, radius = 56.dp.toPx()),
            radius = 56.dp.toPx(),
            center = mascotPool,
        )
    }

    // Stargazing amber lantern on left
    val lx = w * 0.15f
    val ly = groundY + 1.dp.toPx()
    val postH = 28.dp.toPx()
    val postColor = if (isDark) Color(0xFF334155) else Color(0xFF475569)
    drawLine(color = postColor, start = Offset(lx, ly), end = Offset(lx, ly - postH), strokeWidth = 2.6.dp.toPx(), cap = StrokeCap.Round)
    drawLine(color = postColor, start = Offset(lx, ly - postH), end = Offset(lx + 10.dp.toPx(), ly - postH), strokeWidth = 2.6.dp.toPx(), cap = StrokeCap.Round)

    val lampCenter = Offset(lx + 10.dp.toPx(), ly - postH + 6.dp.toPx())
    drawCircle(
        brush = Brush.radialGradient(listOf(Color(0xBFF59E0B), Color.Transparent), center = lampCenter, radius = 24.dp.toPx()),
        radius = 24.dp.toPx(),
        center = lampCenter,
    )
    drawCircle(color = Color(0xFFFBBF24), radius = 3.8.dp.toPx(), center = lampCenter)

    // Drifting frost motes
    for (i in 0 until 24) {
        val fx = ((i * 43f + sin(phase * 0.8f + i * 0.9f) * 12f) % w + w) % w
        val fy = ((i * 29f + phase * 16f * (0.6f + (i % 4) * 0.15f)) % h)
        drawCircle(
            color = Color(0xFFE2F1FF).copy(alpha = 0.35f + (i % 3) * 0.16f),
            radius = 1.5.dp.toPx(),
            center = Offset(fx, fy),
        )
    }
}
