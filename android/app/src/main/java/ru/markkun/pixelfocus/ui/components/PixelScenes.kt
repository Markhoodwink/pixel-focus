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
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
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
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlinx.coroutines.delay
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

data class SceneMascotConfig(
    val name: String,
    val stageId: String,
    val heatTier: String,
    val flameColor: String,
    val accessory: String,
    val mood: MascotMood,
    val microScene: MascotMicroScene = MascotMicroScene.NONE,
    val speechText: String? = null,
    val pokeTick: Int = 0,
    val onPoke: (() -> Unit)? = null,
)

private data class Flake(
    var x: Float,
    var y: Float,
    val speed: Float,
    val phase: Float,
    val size: Int,
)

private data class SteamPuff(
    var x: Float,
    var y: Float,
    var life: Int,
)

private data class Ember(
    val x: Int,
    var y: Float,
    val speed: Float,
    val phase: Float,
)

private data class Firefly(
    val x: Int,
    val y: Int,
    val phase: Float,
)

private fun DrawScope.gridRect(
    gridW: Float,
    gridH: Float,
    x: Float,
    y: Float,
    w: Float,
    h: Float,
    color: Color,
) {
    val sx = size.width / gridW
    val sy = size.height / gridH
    drawRect(
        color = color,
        topLeft = Offset(x * sx, y * sy),
        size = Size(w * sx + 0.5f, h * sy + 0.5f),
    )
}

private fun DrawScope.drawPineSilhouette(
    gridW: Float,
    gridH: Float,
    x: Int,
    baseY: Int,
    height: Int,
    color: Color,
    snowCapColor: Color? = null,
) {
    for (row in 0 until height) {
        val progress = row.toFloat() / height.toFloat()
        val halfW = max(1, (progress * (height * 0.45f)).roundToInt())
        gridRect(gridW, gridH, (x - halfW).toFloat(), (baseY - height + row).toFloat(), (halfW * 2 + 1).toFloat(), 1f, color)
        if (snowCapColor != null && row % 4 == 0 && row < height - 2) {
            gridRect(gridW, gridH, (x - halfW).toFloat(), (baseY - height + row).toFloat(), max(1, halfW).toFloat(), 1f, snowCapColor)
        }
    }
}

@Composable
fun PixelSceneBanner(
    themeId: String,
    colorScheme: String,
    isActive: Boolean,
    mascot: SceneMascotConfig? = null,
    modifier: Modifier = Modifier,
) {
    val c = LocalPixelColors.current
    var tick by remember { mutableIntStateOf(0) }
    var jumpTicks by remember { mutableIntStateOf(0) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(84L)
            tick += 1
            if (jumpTicks > 0) {
                jumpTicks -= 1
            }
        }
    }

    LaunchedEffect(mascot?.pokeTick) {
        if ((mascot?.pokeTick ?: 0) > 0) {
            jumpTicks = 3
        }
    }

    BoxWithConstraints(
        modifier = modifier
            .fillMaxWidth()
            .height(186.dp)
            .padding(end = 3.dp, bottom = 3.dp)
            .drawBehind {
                val s = 3.dp.toPx()
                drawRect(color = c.shadow, topLeft = Offset(s, s), size = size)
            }
            .border(2.dp, c.border),
    ) {
        val bannerWidth = maxWidth
        if (themeId == "tropical-forest") {
            TropicalForestSceneCanvas(
                colorScheme = colorScheme,
                isActive = isActive,
                tick = tick,
                mascot = mascot,
                jumpOffsetUnits = if (jumpTicks > 0) -2 else 0,
            )
        } else if (themeId == "midnight-aurora") {
            AuroraSceneCanvas(
                colorScheme = colorScheme,
                tick = tick,
                mascot = mascot,
                jumpOffsetUnits = if (jumpTicks > 0) -2 else 0,
            )
        } else {
            NewYearSceneCanvas(
                colorScheme = colorScheme,
                isActive = isActive,
                tick = tick,
                mascot = mascot,
                jumpOffsetUnits = if (jumpTicks > 0) -2 else 0,
            )
        }

        if (mascot?.onPoke != null) {
            val leftFraction = if (themeId == "new-year") 0.538f else 0.50f
            val hitW = 84.dp
            val hitX = (bannerWidth * leftFraction) - (hitW / 2)
            Box(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .offset(x = hitX, y = (-4).dp)
                    .size(width = hitW, height = 96.dp)
                    .semantics { contentDescription = "Погладить или ткнуть маскота ${mascot.name}" }
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                    ) {
                        mascot.onPoke.invoke()
                    },
            )
        }

        if (!mascot?.speechText.isNullOrBlank()) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 8.dp, start = 12.dp, end = 12.dp)
                    .widthIn(max = 300.dp)
                    .background(c.surface)
                    .border(2.dp, c.border)
                    .padding(horizontal = 10.dp, vertical = 6.dp),
            ) {
                Text(
                    text = buildAnnotatedString {
                        withStyle(SpanStyle(color = c.accent, fontWeight = FontWeight.Bold)) {
                            append("${mascot?.name}: ")
                        }
                        append(mascot?.speechText.orEmpty())
                    },
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 13.sp,
                    textAlign = TextAlign.Center,
                )
            }
        }
    }
}

@Composable
private fun NewYearSceneCanvas(
    colorScheme: String,
    isActive: Boolean,
    tick: Int,
    mascot: SceneMascotConfig?,
    jumpOffsetUnits: Int,
) {
    val gridW = 320f
    val gridH = 80f
    val flakes = remember {
        List(46) { idx ->
            Flake(
                x = ((idx * 23 + 7) % 320).toFloat(),
                y = ((idx * 13) % 80).toFloat(),
                speed = 0.25f + (idx % 4) * 0.16f,
                phase = idx * 0.8f,
                size = if (idx % 5 == 0) 2 else 1,
            )
        }
    }
    val steamPuffs = remember { mutableStateListOf<SteamPuff>() }

    LaunchedEffect(tick, isActive, mascot?.mood) {
        val groundY = 63f
        val mx = 172f
        val my = groundY + 8f
        for (flake in flakes) {
            flake.y += flake.speed * if (isActive) 1.2f else 0.8f
            flake.x += sin(tick * 0.08f + flake.phase) * 0.22f
            if (
                mascot != null &&
                mascot.mood != MascotMood.PAUSED &&
                abs(flake.x - mx) <= 18f &&
                flake.y >= my - 42f &&
                flake.y <= my - 8f
            ) {
                if (steamPuffs.size < 10) {
                    steamPuffs.add(SteamPuff(x = flake.x, y = flake.y - 2f, life = 6))
                }
                flake.y = 0f
                flake.x = (flake.x + 53f) % 320f
            } else if (flake.y >= groundY + 3f) {
                flake.y = 0f
                flake.x = (flake.x + 37f) % 320f
            }
            if (flake.x < 0f) flake.x += 320f
            if (flake.x >= 320f) flake.x -= 320f
        }
        for (i in steamPuffs.lastIndex downTo 0) {
            val puff = steamPuffs[i]
            puff.y -= 0.45f
            puff.x += if (tick % 2 == 0) 0.2f else -0.2f
            puff.life -= 1
            if (puff.life <= 0) {
                steamPuffs.removeAt(i)
            }
        }
    }

    Canvas(modifier = Modifier.fillMaxSize()) {
        val isDark = colorScheme == "dark"
        val skyBands = if (isDark) {
            listOf(Color(0xFF0E1D36), Color(0xFF162A49), Color(0xFF1D3557), Color(0xFF294A73), Color(0xFF3A658F))
        } else {
            listOf(Color(0xFF4A7FA1), Color(0xFF71A7BE), Color(0xFFA8DADC), Color(0xFFD9F0EE), Color(0xFFF7E6E4))
        }
        val farPine = if (isDark) Color(0xFF1B3252) else Color(0xFF7EA9BE)
        val midHill = if (isDark) Color(0xFF244166) else Color(0xFFC6E4E3)
        val midPine = if (isDark) Color(0xFF27486E) else Color(0xFF457B9D)
        val snowLight = Color.White
        val snowMain = Color(0xFFF1FAEE)
        val snowSoft = if (isDark) Color(0xFFA8DADC) else Color(0xFFD6ECEE)
        val snowShade = if (isDark) Color(0xFF457B9D) else Color(0xFFB7D9DE)
        val cabinWood = if (isDark) Color(0xFF547AA5) else Color(0xFF2A4B72)
        val cabinTrim = if (isDark) Color(0xFF34557A) else Color(0xFF1D3557)
        val roofRed = Color(0xFFE63946)
        val roofRedShade = Color(0xFFC62835)
        val winGlow = if (isActive) Color(0xFFFFCF5C) else if (isDark) Color(0xFFF5C76B) else Color(0xFFFFE18C)
        val winWarm = if (isActive) Color(0xFFFF9F43) else Color(0xFFF4A261)

        val bandH = 16f
        skyBands.forEachIndexed { idx, col ->
            gridRect(gridW, gridH, 0f, idx * bandH, gridW, bandH + 1f, col)
        }

        // Луна и мерцающие звёзды
        gridRect(gridW, gridH, 244f, 9f, 6f, 6f, if (isDark) Color(0xFFFEFAE0) else Color(0xFFF1FAEE))
        gridRect(gridW, gridH, 247f, 9f, 3f, 4f, skyBands[0])
        val stars = listOf(26 to 7, 68 to 11, 108 to 6, 148 to 12, 188 to 7, 218 to 13, 284 to 8)
        for ((sx, sy) in stars) {
            if ((tick + sx) % 14 < 10) {
                gridRect(gridW, gridH, sx.toFloat(), sy.toFloat(), 1f, 1f, if (isDark) Color(0xFFF1FAEE) else Color(0xBFF1FAEE))
            }
        }

        val groundY = 63
        gridRect(gridW, gridH, 0f, (groundY - 8).toFloat(), gridW, 9f, farPine)
        listOf(12, 28, 46, 266, 286, 306).forEachIndexed { idx, px ->
            drawPineSilhouette(gridW, gridH, px, groundY - 4, 8 + (idx % 3) * 3, farPine)
        }

        gridRect(gridW, gridH, 0f, (groundY - 5).toFloat(), 96f, 6f, midHill)
        gridRect(gridW, gridH, 228f, (groundY - 6).toFloat(), 92f, 7f, midHill)
        listOf(18, 36, 280, 300).forEachIndexed { idx, px ->
            drawPineSilhouette(gridW, gridH, px, groundY - 1, 10 + (idx % 2) * 4, midPine, snowMain)
        }

        gridRect(gridW, gridH, 0f, groundY.toFloat(), gridW, gridH - groundY, snowSoft)
        gridRect(gridW, gridH, 0f, (groundY + 1).toFloat(), gridW, gridH - groundY, snowMain)
        gridRect(gridW, gridH, 0f, groundY.toFloat(), gridW, 1f, snowLight)
        gridRect(gridW, gridH, 0f, (groundY + 9).toFloat(), gridW, 2f, snowShade)

        // Уютная хижина слева
        val cx = 62
        val cy = groundY - 29
        val cw = 44
        val ch = 20
        val chimX = cx + 31
        val chimY = cy - 8
        gridRect(gridW, gridH, chimX.toFloat(), chimY.toFloat(), 5f, 11f, cabinTrim)
        gridRect(gridW, gridH, (chimX - 1).toFloat(), chimY.toFloat(), 7f, 1f, snowMain)

        val smokeStep = tick / 3
        val puffCount = if (isActive) 4 else 3
        for (p in 0 until puffCount) {
            val age = (smokeStep + p * 3) % 12
            val py = chimY - 2 - age
            val px = chimX + 1 + sin((age + tick * 0.2f) * 0.5f).roundToInt() * 2 + (age / 4)
            val sz = if (age < 5) 2 else if (age < 9) 3 else 2
            if (py > 1) {
                gridRect(
                    gridW,
                    gridH,
                    px.toFloat(),
                    py.toFloat(),
                    sz.toFloat(),
                    2f,
                    if (isDark) Color(0xB8F1FAEE) else Color(0xCCFFFFFF),
                )
            }
        }

        gridRect(gridW, gridH, (cx + 1).toFloat(), (groundY + 1).toFloat(), (cw - 2).toFloat(), 2f, snowShade)
        gridRect(
            gridW,
            gridH,
            (cx + 4).toFloat(),
            (groundY + 1).toFloat(),
            16f,
            3f,
            if (isActive) Color(0x59FFCF5C) else Color(0x38FFE18C),
        )

        gridRect(gridW, gridH, (cx + 2).toFloat(), (cy + 6).toFloat(), (cw - 4).toFloat(), (ch - 4).toFloat(), cabinWood)
        for (ly in (cy + 9) until groundY step 3) {
            gridRect(gridW, gridH, (cx + 2).toFloat(), ly.toFloat(), (cw - 4).toFloat(), 1f, cabinTrim)
        }

        for (r in 0 until 9) {
            val rw = cw - r * 4
            if (rw <= 2) break
            val rx = cx + r * 2
            val ry = cy + 6 - r
            gridRect(gridW, gridH, rx.toFloat(), ry.toFloat(), rw.toFloat(), 2f, if (r % 2 == 0) roofRed else roofRedShade)
            gridRect(gridW, gridH, rx.toFloat(), (ry - 1).toFloat(), rw.toFloat(), 1f, snowMain)
        }

        val winX = cx + 8
        val winY = cy + 12
        gridRect(gridW, gridH, (winX - 1).toFloat(), (winY - 1).toFloat(), 12f, 10f, cabinTrim)
        gridRect(gridW, gridH, winX.toFloat(), winY.toFloat(), 10f, 8f, winGlow)
        gridRect(gridW, gridH, winX.toFloat(), (winY + 4).toFloat(), 10f, 4f, winWarm)
        gridRect(gridW, gridH, (winX + 5).toFloat(), winY.toFloat(), 1f, 8f, snowMain)
        gridRect(gridW, gridH, winX.toFloat(), (winY + 4).toFloat(), 10f, 1f, snowMain)

        val doorX = cx + cw - 14
        val doorY = groundY - 12
        gridRect(gridW, gridH, doorX.toFloat(), doorY.toFloat(), 8f, 12f, roofRedShade)
        gridRect(gridW, gridH, (doorX + 2).toFloat(), (doorY + 2).toFloat(), 3f, 3f, Color(0xFF2A7F62))
        gridRect(gridW, gridH, (doorX + 3).toFloat(), (doorY + 3).toFloat(), 1f, 1f, roofRed)

        // Фонарный столб
        gridRect(gridW, gridH, 122f, (groundY - 14).toFloat(), 1f, 14f, cabinTrim)
        gridRect(gridW, gridH, 121f, (groundY - 14).toFloat(), 3f, 1f, cabinTrim)
        gridRect(gridW, gridH, 121f, (groundY - 13).toFloat(), 3f, 3f, Color(0xFFFFD166))

        // Наряженная ёлка справа
        val tx = 242
        gridRect(gridW, gridH, (tx - 14).toFloat(), (groundY + 1).toFloat(), 28f, 2f, snowShade)
        gridRect(gridW, gridH, (tx - 2).toFloat(), (groundY - 5).toFloat(), 4f, 5f, Color(0xFF5C3A21))
        val tiers = listOf(
            Triple(32, 8, groundY - 12),
            Triple(26, 7, groundY - 18),
            Triple(20, 7, groundY - 24),
            Triple(14, 6, groundY - 29),
            Triple(8, 5, groundY - 33),
        )
        tiers.forEachIndexed { idx, (tw, th, ty) ->
            val left = tx - tw / 2
            gridRect(gridW, gridH, left.toFloat(), ty.toFloat(), tw.toFloat(), th.toFloat(), if (idx % 2 == 0) Color(0xFF1D5B4C) else Color(0xFF2A7F62))
            gridRect(gridW, gridH, left.toFloat(), (ty + th - 1).toFloat(), tw.toFloat(), 1f, Color(0xFF154237))
            gridRect(gridW, gridH, left.toFloat(), ty.toFloat(), max(2, (tw * 0.7f).toInt()).toFloat(), 1f, snowMain)
        }

        val starY = tiers.last().third - 4
        val starPulse = isActive || tick % 6 < 4
        if (starPulse) {
            gridRect(gridW, gridH, (tx - 3).toFloat(), (starY - 1).toFloat(), 6f, 5f, Color(0x59FFD166))
        }
        gridRect(gridW, gridH, (tx - 1).toFloat(), starY.toFloat(), 2f, 4f, if (starPulse) Color(0xFFFFD166) else snowMain)
        gridRect(gridW, gridH, (tx - 2).toFloat(), (starY + 1).toFloat(), 4f, 2f, if (starPulse) Color(0xFFFFD166) else snowMain)

        val ornaments = listOf(
            listOf(tx - 10, groundY - 9, 0xFFE63946.toInt(), 0),
            listOf(tx + 8, groundY - 8, 0xFFFFD166.toInt(), 1),
            listOf(tx - 1, groundY - 10, 0xFFA8DADC.toInt(), 2),
            listOf(tx - 7, groundY - 15, 0xFFFFD166.toInt(), 3),
            listOf(tx + 5, groundY - 14, 0xFFE63946.toInt(), 4),
            listOf(tx - 4, groundY - 21, 0xFFF1FAEE.toInt(), 1),
            listOf(tx + 3, groundY - 20, 0xFFFFD166.toInt(), 2),
            listOf(tx - 1, groundY - 26, 0xFFE63946.toInt(), 0),
        )
        for (o in ornaments) {
            val speed = if (isActive) 3 else 6
            val lit = ((tick + o[3] * 2) / speed) % 2 == 0
            gridRect(gridW, gridH, o[0].toFloat(), o[1].toFloat(), 2f, 2f, if (lit) Color(o[2]) else snowMain)
        }

        gridRect(gridW, gridH, (tx - 9).toFloat(), (groundY - 3).toFloat(), 5f, 4f, roofRed)
        gridRect(gridW, gridH, (tx - 7).toFloat(), (groundY - 3).toFloat(), 1f, 4f, Color(0xFFFFD166))
        gridRect(gridW, gridH, (tx + 5).toFloat(), (groundY - 3).toFloat(), 4f, 4f, Color(0xFF457B9D))
        gridRect(gridW, gridH, (tx + 6).toFloat(), (groundY - 3).toFloat(), 1f, 4f, snowMain)

        // Крупный светящийся Огонёк на переднем плане
        if (mascot != null) {
            val mx = 172f
            val my = (groundY + 8).toFloat()
            if (!isDark) {
                gridRect(gridW, gridH, mx - 22f, my - 42f, 44f, 42f, Color(0x241D3557))
            }
            val sx = size.width / gridW
            val sy = size.height / gridH
            drawPixelFlame(
                anchorX = mx * sx,
                anchorY = my * sy,
                scaleX = 2f * sx,
                scaleY = 2f * sy,
                tick = tick,
                stageId = mascot.stageId,
                heatTier = mascot.heatTier,
                flameColor = mascot.flameColor,
                accessory = mascot.accessory,
                mood = mascot.mood,
                microScene = mascot.microScene,
                jumpOffsetUnits = jumpOffsetUnits,
                showHalo = true,
                showGroundPool = true,
            )
        }

        // Снежинки и пар от растаявших снежинок
        for (flake in flakes) {
            gridRect(
                gridW,
                gridH,
                flake.x.roundToInt().toFloat(),
                flake.y.roundToInt().toFloat(),
                flake.size.toFloat(),
                flake.size.toFloat(),
                if (flake.size == 2) snowLight else snowMain,
            )
        }
        for (puff in steamPuffs) {
            gridRect(
                gridW,
                gridH,
                puff.x.roundToInt().toFloat(),
                puff.y.roundToInt().toFloat(),
                if (puff.life > 3) 2f else 1f,
                1f,
                if (puff.life > 3) Color(0xCCF1FAEE) else Color(0x66F1FAEE),
            )
        }
    }
}

@Composable
private fun TropicalForestSceneCanvas(
    colorScheme: String,
    isActive: Boolean,
    tick: Int,
    mascot: SceneMascotConfig?,
    jumpOffsetUnits: Int,
) {
    val gridW = 320f
    val gridH = 80f
    val fireflies = remember {
        List(18) { idx ->
            Firefly(
                x = 16 + ((idx * 29) % (320 - 32)),
                y = 12 + ((idx * 11) % (80 - 26)),
                phase = idx * 1.1f,
            )
        }
    }
    val embers = remember {
        List(10) { idx ->
            Ember(
                x = (idx % 5) - 2,
                y = idx * 2.5f,
                speed = 0.35f + (idx % 3) * 0.14f,
                phase = idx * 0.9f,
            )
        }
    }

    LaunchedEffect(tick, isActive) {
        for (ember in embers) {
            ember.y += ember.speed * if (isActive) 1.3f else 0.7f
            if (ember.y > 34f) {
                ember.y = 0f
            }
        }
    }

    Canvas(modifier = Modifier.fillMaxSize()) {
        val isDark = colorScheme == "dark"
        val skyBands = if (isDark) {
            listOf(Color(0xFF131D0C), Color(0xFF1C2B12), Color(0xFF283618), Color(0xFF33451F), Color(0xFF415727))
        } else {
            listOf(Color(0xFFD89D58), Color(0xFFE8BE80), Color(0xFFF5DDA6), Color(0xFFFBF0CC), Color(0xFFFEFAE0))
        }
        val farCanopy = if (isDark) Color(0xFF1D2A11) else Color(0xFF748244)
        val midFoliage = if (isDark) Color(0xFF283618) else Color(0xFF606C38)
        val deepFoliage = if (isDark) Color(0xFF151E0C) else Color(0xFF283618)
        val leafHighlight = if (isDark) Color(0xFF606C38) else Color(0xFF7B8A49)
        val groundTop = if (isDark) Color(0xFF354720) else Color(0xFF606C38)
        val groundDeep = if (isDark) Color(0xFF1C2710) else Color(0xFF465127)

        val bandH = 16f
        skyBands.forEachIndexed { idx, col ->
            gridRect(gridW, gridH, 0f, idx * bandH, gridW, bandH + 1f, col)
        }

        if (isDark) {
            gridRect(gridW, gridH, 254f, 7f, 6f, 6f, Color(0xFFFEFAE0))
            gridRect(gridW, gridH, 257f, 7f, 3f, 4f, skyBands[0])
            for ((sx, sy) in listOf(34 to 8, 84 to 6, 142 to 9, 194 to 5, 224 to 11, 290 to 7)) {
                if ((tick + sx) % 10 < 7) {
                    gridRect(gridW, gridH, sx.toFloat(), sy.toFloat(), 1f, 1f, Color(0xFFFEFAE0))
                }
            }
        } else {
            gridRect(gridW, gridH, 244f, 6f, 12f, 12f, Color(0x8CFEFAE0))
            gridRect(gridW, gridH, 246f, 8f, 8f, 8f, Color(0xFFFEFAE0))
        }

        val groundY = 64
        gridRect(gridW, gridH, 0f, (groundY - 12).toFloat(), 104f, 12f, farCanopy)
        gridRect(gridW, gridH, 216f, (groundY - 14).toFloat(), 104f, 14f, farCanopy)
        gridRect(gridW, gridH, 104f, (groundY - 4).toFloat(), 112f, 4f, farCanopy)

        val sway = (sin(tick / 6f) * if (isActive) 1.5f else 0.8f).roundToInt()
        fun drawPalm(baseX: Int, trunkH: Int, palmSway: Int) {
            for (i in 0 until trunkH step 2) {
                val ox = ((i.toFloat() / trunkH.toFloat()) * palmSway).roundToInt()
                gridRect(gridW, gridH, (baseX + ox).toFloat(), (groundY - i - 2).toFloat(), 2f, 2f, Color(0xFF283618))
            }
            val topX = baseX + palmSway
            val topY = groundY - trunkH - 1
            gridRect(gridW, gridH, (topX - 12).toFloat(), (topY + 1).toFloat(), 11f, 2f, midFoliage)
            gridRect(gridW, gridH, (topX - 14).toFloat(), (topY + 3).toFloat(), 6f, 2f, midFoliage)
            gridRect(gridW, gridH, (topX + 2).toFloat(), (topY + 1).toFloat(), 11f, 2f, midFoliage)
            gridRect(gridW, gridH, (topX + 8).toFloat(), (topY + 3).toFloat(), 6f, 2f, midFoliage)
            gridRect(gridW, gridH, (topX - 9).toFloat(), (topY - 1).toFloat(), 9f, 2f, leafHighlight)
            gridRect(gridW, gridH, (topX + 1).toFloat(), (topY - 1).toFloat(), 9f, 2f, leafHighlight)
            gridRect(gridW, gridH, (topX - 4).toFloat(), (topY - 3).toFloat(), 9f, 2f, leafHighlight)
        }

        drawPalm(28, 28, sway)
        drawPalm(88, 34, sway)
        drawPalm(232, 33, -sway)
        drawPalm(290, 27, -sway)

        // Кусты
        gridRect(gridW, gridH, 0f, (groundY - 13).toFloat(), 62f, 13f, deepFoliage)
        gridRect(gridW, gridH, 3f, (groundY - 16).toFloat(), 56f, 3f, deepFoliage)
        gridRect(gridW, gridH, 2f, (groundY - 8).toFloat(), 58f, 8f, midFoliage)
        gridRect(gridW, gridH, 254f, (groundY - 14).toFloat(), 66f, 14f, deepFoliage)
        gridRect(gridW, gridH, 257f, (groundY - 17).toFloat(), 60f, 3f, deepFoliage)
        gridRect(gridW, gridH, 256f, (groundY - 9).toFloat(), 62f, 9f, midFoliage)

        // Поляна и костёр
        gridRect(gridW, gridH, 0f, groundY.toFloat(), gridW, gridH - groundY, groundTop)
        gridRect(gridW, gridH, 0f, groundY.toFloat(), gridW, 1f, deepFoliage)
        gridRect(gridW, gridH, 0f, (groundY + 9).toFloat(), gridW, gridH - groundY, groundDeep)

        val fx = 160
        val fy = groundY + 7
        gridRect(gridW, gridH, (fx - 26).toFloat(), (fy - 1).toFloat(), 52f, 6f, if (isActive) Color(0x59DDA15E) else Color(0x33DDA15E))
        gridRect(gridW, gridH, (fx - 16).toFloat(), (fy - 2).toFloat(), 32f, 3f, deepFoliage)
        gridRect(gridW, gridH, (fx - 10).toFloat(), (fy - 3).toFloat(), 20f, 2f, Color(0xFFBC6C25))

        // Светлячки и трекинг взгляда маскота
        var nearestDx = 0f
        var nearestDy = 0f
        var bestDist = Float.MAX_VALUE
        val fireflyPoints = mutableListOf<Triple<Float, Float, Boolean>>()
        val eyeTargetY = (fy - 18).toFloat()
        for (ff in fireflies) {
            val visible = (tick + floor(ff.phase).toInt()) % 9 < 6 && (isDark || isActive)
            val dy = (sin(tick * 0.25f + ff.phase) * 1.5f).roundToInt()
            val dx = (cos(tick * 0.18f + ff.phase) * 1f).roundToInt()
            val px = (ff.x + dx).toFloat()
            val py = (ff.y + dy).toFloat()
            fireflyPoints.add(Triple(px, py, visible))
            if (visible) {
                val dist = hypot(px - fx.toFloat(), py - eyeTargetY)
                if (dist < bestDist) {
                    bestDist = dist
                    nearestDx = px - fx.toFloat()
                    nearestDy = py - eyeTargetY
                }
            }
        }

        if (mascot != null) {
            val sx = size.width / gridW
            val sy = size.height / gridH
            val eyeLookX = when {
                nearestDx > 10f -> 1
                nearestDx < -10f -> -1
                else -> 0
            }
            val eyeLookY = when {
                nearestDy > 8f -> 1
                nearestDy < -8f -> -1
                else -> 0
            }
            drawPixelFlame(
                anchorX = fx.toFloat() * sx,
                anchorY = (fy - 1).toFloat() * sy,
                scaleX = 2f * sx,
                scaleY = 2f * sy,
                tick = tick,
                stageId = mascot.stageId,
                heatTier = mascot.heatTier,
                flameColor = mascot.flameColor,
                accessory = mascot.accessory,
                mood = mascot.mood,
                microScene = mascot.microScene,
                eyeLookX = eyeLookX,
                eyeLookY = eyeLookY,
                jumpOffsetUnits = jumpOffsetUnits,
                showHalo = true,
                showGroundPool = true,
            )
        } else {
            val flameH = if (isActive) 8 + (tick % 4) else 5 + (tick % 2)
            gridRect(gridW, gridH, (fx - 4).toFloat(), (fy - 3 - flameH).toFloat(), 8f, flameH.toFloat(), Color(0xFFBC6C25))
            gridRect(gridW, gridH, (fx - 3).toFloat(), (fy - 2 - max(3, flameH - 2)).toFloat(), 6f, max(3, flameH - 2).toFloat(), Color(0xFFDDA15E))
            gridRect(gridW, gridH, (fx - 1).toFloat(), (fy - 5).toFloat(), 2f, 3f, Color(0xFFFEFAE0))
        }

        for (ember in embers) {
            val ey = fy - 5 - ember.y
            val ex = fx + ember.x + sin(tick * 0.2f + ember.phase).roundToInt() * 2
            if (ey > 4f) {
                gridRect(gridW, gridH, ex.toFloat(), ey.roundToInt().toFloat(), 1f, 1f, if (ember.y < 10f) Color(0xFFFEFAE0) else Color(0xFFDDA15E))
            }
        }

        for ((px, py, visible) in fireflyPoints) {
            if (visible) {
                gridRect(gridW, gridH, px, py, 1f, 1f, if (isDark) Color(0xFFFEFAE0) else Color(0xFFDDA15E))
            }
        }
    }
}

@Composable
private fun AuroraSceneCanvas(
    colorScheme: String,
    tick: Int,
    mascot: SceneMascotConfig?,
    jumpOffsetUnits: Int,
) {
    val isDark = colorScheme == "dark"
    Canvas(modifier = Modifier.fillMaxSize()) {
        val gridW = 320f
        val gridH = 80f
        gridRect(gridW, gridH, 0f, 0f, gridW, 36f, if (isDark) Color(0xFF090D1F) else Color(0xFF93C5FD))
        gridRect(gridW, gridH, 0f, 36f, gridW, 44f, if (isDark) Color(0xFF121A3A) else Color(0xFFBFDBFE))

        for (x in 0 until 320 step 4) {
            val wave = sin(tick * 0.18f + x * 0.06f) * 5f
            val bandY = 18f + wave
            gridRect(gridW, gridH, x.toFloat(), bandY, 4f, 6f, if (isDark) Color(0x8C2DD4BF) else Color(0x730D9488))
            gridRect(gridW, gridH, x.toFloat(), bandY + 6f, 4f, 4f, if (isDark) Color(0x66A78BFA) else Color(0x4D7C3AED))
        }

        val groundY = 58
        drawPineSilhouette(gridW, gridH, 48, groundY, 26, if (isDark) Color(0xFF1C2754) else Color(0xFF6488C7))
        drawPineSilhouette(gridW, gridH, 264, groundY, 24, if (isDark) Color(0xFF1C2754) else Color(0xFF6488C7))

        gridRect(gridW, gridH, 0f, groundY.toFloat(), gridW, 22f, if (isDark) Color(0xFFBFD7FF) else Color(0xFFEFF6FF))
        gridRect(gridW, gridH, 0f, (groundY + 5).toFloat(), gridW, 17f, if (isDark) Color(0xFF7090C8) else Color(0xFFBFDBFE))

        if (mascot != null) {
            val sx = size.width / gridW
            val sy = size.height / gridH
            drawPixelFlame(
                anchorX = 160f * sx,
                anchorY = 66f * sy,
                scaleX = 2f * sx,
                scaleY = 2f * sy,
                tick = tick,
                stageId = mascot.stageId,
                heatTier = mascot.heatTier,
                flameColor = mascot.flameColor,
                accessory = mascot.accessory,
                mood = mascot.mood,
                microScene = mascot.microScene,
                jumpOffsetUnits = jumpOffsetUnits,
                showHalo = true,
                showGroundPool = true,
            )
        }
    }
}
