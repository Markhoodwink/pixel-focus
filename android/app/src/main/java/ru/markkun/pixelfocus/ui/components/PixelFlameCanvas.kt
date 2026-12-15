package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt
import kotlinx.coroutines.delay
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors

enum class MascotMood {
    SLEEPING,
    IDLE,
    FOCUS,
    PAUSED,
    EATING,
    CELEBRATING,
    GLARING,
    SHIVERING,
    TICKLED,
}

enum class MascotMicroScene {
    NONE,
    BOOK,
    MARSHMALLOW,
    SPARK_CATCH,
    WINK,
}

data class FlamePalette(
    val outline: Int,
    val outer: Int,
    val mid: Int,
    val core: Int,
    val glowOuter: Int,
    val glowMid: Int,
    val glowInner: Int,
    val poolOuter: Int,
    val poolInner: Int,
    val showcaseTint: Int,
    val spark: Int,
    val eye: Int,
)

private data class StageGeometry(
    val halfW: Float,
    val bodyH: Int,
    val hasLogs: Boolean = false,
    val hasTorchBase: Boolean = false,
    val hasSideWisps: Boolean = false,
    val hasWings: Boolean = false,
)

private const val GRID_SIZE = 28
private const val GRID_CX = 14
private const val GRID_BASE_Y = 25

object FlamePalettes {
    val CLASSIC = FlamePalette(
        outline = 0xFF1B1224.toInt(),
        outer = 0xFFFF4D1A.toInt(),
        mid = 0xFFFFB703.toInt(),
        core = 0xFFFFF7D6.toInt(),
        glowOuter = 0x29FF5E1A,
        glowMid = 0x3DFFA626,
        glowInner = 0x4DFFE27A,
        poolOuter = 0x3DFF8C2A,
        poolInner = 0x61FFD66E,
        showcaseTint = 0x6BFF7324,
        spark = 0xFFFFE066.toInt(),
        eye = 0xFF151226.toInt(),
    )
    val ICE = FlamePalette(
        outline = 0xFF0F172A.toInt(),
        outer = 0xFF2563EB.toInt(),
        mid = 0xFF60A5FA.toInt(),
        core = 0xFFECFEFF.toInt(),
        glowOuter = 0x292563EB,
        glowMid = 0x3D60A5FA,
        glowInner = 0x52BAE6FD,
        poolOuter = 0x383B82F6,
        poolInner = 0x5C93C5FD,
        showcaseTint = 0x6638BDF8,
        spark = 0xFFBAE6FD.toInt(),
        eye = 0xFF09111F.toInt(),
    )
    val EMERALD = FlamePalette(
        outline = 0xFF0B1F17.toInt(),
        outer = 0xFF059669.toInt(),
        mid = 0xFF34D399.toInt(),
        core = 0xFFECFDF5.toInt(),
        glowOuter = 0x29059669,
        glowMid = 0x3D34D399,
        glowInner = 0x4DA7F3D0,
        poolOuter = 0x3810B981,
        poolInner = 0x5C6EE7B7,
        showcaseTint = 0x6110B981,
        spark = 0xFFA7F3D0.toInt(),
        eye = 0xFF062016.toInt(),
    )
    val NEON = FlamePalette(
        outline = 0xFF180B29.toInt(),
        outer = 0xFF9333EA.toInt(),
        mid = 0xFFE879F9.toInt(),
        core = 0xFFFDF4FF.toInt(),
        glowOuter = 0x2E9333EA,
        glowMid = 0x40E879F9,
        glowInner = 0x52FACCFF,
        poolOuter = 0x3DC026D3,
        poolInner = 0x5CF0ABFC,
        showcaseTint = 0x6BD946EF,
        spark = 0xFFF9A8D4.toInt(),
        eye = 0xFF160726.toInt(),
    )
    val SOLAR = FlamePalette(
        outline = 0xFF241705.toInt(),
        outer = 0xFFF59E0B.toInt(),
        mid = 0xFFFDE047.toInt(),
        core = 0xFFFFFFFF.toInt(),
        glowOuter = 0x2EF59E0B,
        glowMid = 0x47FDE047,
        glowInner = 0x5CFFFFFF,
        poolOuter = 0x40FBBF24,
        poolInner = 0x6BFEF08A,
        showcaseTint = 0x73FACC15,
        spark = 0xFFFFFFFF.toInt(),
        eye = 0xFF1E1B2E.toInt(),
    )

    fun forColor(flameColor: String): FlamePalette = when (flameColor) {
        "ice" -> ICE
        "emerald" -> EMERALD
        "neon" -> NEON
        "solar" -> SOLAR
        else -> CLASSIC
    }
}

private val STAGE_GEOMETRY: Map<String, StageGeometry> = mapOf(
    "spark" to StageGeometry(halfW = 7.0f, bodyH = 17),
    "ember" to StageGeometry(halfW = 7.4f, bodyH = 18),
    "torch" to StageGeometry(halfW = 7.4f, bodyH = 18, hasTorchBase = true),
    "campfire" to StageGeometry(halfW = 7.8f, bodyH = 18, hasLogs = true),
    "keeper" to StageGeometry(halfW = 8.2f, bodyH = 19, hasLogs = true, hasSideWisps = true),
    "solar_spirit" to StageGeometry(
        halfW = 8.6f,
        bodyH = 20,
        hasLogs = true,
        hasSideWisps = true,
        hasWings = true,
    ),
)

private inline fun drawPixelDisc(
    cx: Int,
    cy: Int,
    rx: Float,
    ry: Float,
    color: Int,
    px: (gx: Int, gy: Int, w: Int, h: Int, color: Int) -> Unit,
) {
    val iry = max(1, ry.roundToInt())
    for (dy in -iry..iry) {
        val norm = dy.toFloat() / max(1f, ry)
        val span = (rx * sqrt(max(0f, 1f - norm * norm))).roundToInt()
        if (span > 0) {
            px(cx - span, cy + dy, span * 2 + 1, 1, color)
        }
    }
}

fun drawPixelFlameCore(
    anchorX: Float,
    anchorY: Float,
    scaleX: Float,
    scaleY: Float,
    tick: Int,
    stageId: String,
    heatTier: String,
    flameColor: String,
    accessory: String,
    mood: MascotMood,
    microScene: MascotMicroScene = MascotMicroScene.NONE,
    eyeLookX: Int = 0,
    eyeLookY: Int = 0,
    jumpOffsetUnits: Int = 0,
    showHalo: Boolean = true,
    showGroundPool: Boolean = false,
    drawRect: (left: Float, top: Float, width: Float, height: Float, argb: Int) -> Unit,
) {
    val palette = FlamePalettes.forColor(flameColor)
    val geom = STAGE_GEOMETRY[stageId] ?: STAGE_GEOMETRY.getValue("spark")

    val isPaused = mood == MascotMood.PAUSED
    val isSleeping = mood == MascotMood.SLEEPING
    val isGlaring = mood == MascotMood.GLARING
    val isTickled = mood == MascotMood.TICKLED
    val isCelebrating = mood == MascotMood.CELEBRATING
    val isShivering = mood == MascotMood.SHIVERING
    val isEating = mood == MascotMood.EATING
    val isHyper = !isPaused && !isSleeping && heatTier == "hyperfocus"
    val isSteady = !isPaused && !isSleeping && heatTier == "steady"

    val shiverDx = when {
        isShivering -> if (tick % 2 == 0) -1 else 1
        isGlaring -> when (tick % 4) {
            0 -> -1
            2 -> 1
            else -> 0
        }
        else -> 0
    }
    val hopDy = when {
        isCelebrating -> -abs((sin(tick * 0.7) * 2.0).roundToInt())
        isTickled -> -(tick % 2)
        else -> 0
    }

    val baseX = anchorX + shiverDx * scaleX
    val baseY = anchorY + (hopDy + jumpOffsetUnits) * scaleY

    val px: (Int, Int, Int, Int, Int) -> Unit = { gx, gy, w, h, argb ->
        drawRect(
            baseX + (gx - GRID_CX) * scaleX,
            baseY + (gy - GRID_BASE_Y) * scaleY,
            max(1f, w * scaleX),
            max(1f, h * scaleY),
            argb,
        )
    }

    if (showGroundPool) {
        val pulse = if (!isPaused && !isSleeping && tick % 8 < 4) 1 else 0
        val poolRx = (if (isPaused) 7 else geom.halfW.roundToInt() + 5 + pulse).toFloat()
        drawPixelDisc(GRID_CX, GRID_BASE_Y + 1, poolRx, 2.2f, palette.poolOuter, px)
        drawPixelDisc(GRID_CX, GRID_BASE_Y + 1, max(4f, poolRx - 3f), 1.3f, palette.poolInner, px)
    }

    if (showHalo && !isPaused) {
        val pulse = if (tick % 8 < 4) 1 else 0
        val haloBoost = if (isHyper || stageId == "solar_spirit") 2 else if (isSteady) 1 else 0
        val shrink = if (isSleeping) -2 else 0
        val haloCy = 15
        drawPixelDisc(
            GRID_CX,
            haloCy,
            (12 + haloBoost + pulse + shrink).toFloat(),
            (11 + haloBoost + pulse + shrink).toFloat(),
            palette.glowOuter,
            px,
        )
        drawPixelDisc(
            GRID_CX,
            haloCy + 1,
            (9 + haloBoost + shrink).toFloat(),
            (9 + haloBoost + shrink).toFloat(),
            palette.glowMid,
            px,
        )
        drawPixelDisc(
            GRID_CX,
            haloCy + 2,
            (6 + max(0, haloBoost + shrink)).toFloat(),
            (6 + max(0, haloBoost + shrink)).toFloat(),
            palette.glowInner,
            px,
        )
    }

    val baseLift = if (geom.hasLogs || geom.hasTorchBase) -2 else 0
    val flameBaseY = GRID_BASE_Y + baseLift

    if (geom.hasLogs) {
        val logHalf = geom.halfW.roundToInt()
        px(GRID_CX - logHalf - 1, GRID_BASE_Y - 3, logHalf * 2 + 2, 4, palette.outline)
        px(GRID_CX - logHalf, GRID_BASE_Y - 2, logHalf * 2, 2, 0xFF6C3B1C.toInt())
        px(GRID_CX - logHalf + 1, GRID_BASE_Y - 2, logHalf * 2 - 2, 1, 0xFF9C5A2C.toInt())
    } else if (geom.hasTorchBase) {
        px(GRID_CX - 5, GRID_BASE_Y - 3, 10, 4, palette.outline)
        px(GRID_CX - 4, GRID_BASE_Y - 2, 8, 1, 0xFF6C757D.toInt())
        px(GRID_CX - 2, GRID_BASE_Y - 1, 4, 1, 0xFF3D405B.toInt())
    }

    val grid = IntArray(GRID_SIZE * GRID_SIZE)
    fun setCell(gx: Int, gy: Int, layer: Int) {
        if (gx in 1 until GRID_SIZE - 1 && gy in 1 until GRID_SIZE - 1) {
            val idx = gy * GRID_SIZE + gx
            if (layer > grid[idx]) {
                grid[idx] = layer
            }
        }
    }

    if (isPaused) {
        val emberH = 10
        val emberHalfW = 6.2
        for (r in 0..emberH) {
            val t = r.toDouble() / emberH.toDouble()
            val wFactor = if (t < 0.25) {
                0.72 + (t / 0.25) * 0.28
            } else {
                (1.0 - (t - 0.25) / 0.75).pow(0.78)
            }
            val halfSpan = max(0.5, emberHalfW * wFactor)
            val gy = flameBaseY - r
            val minX = (GRID_CX - halfSpan).roundToInt()
            val maxX = (GRID_CX + halfSpan).roundToInt()
            for (gx in minX..maxX) {
                val dist = abs(gx - GRID_CX) / max(1.0, halfSpan)
                val layer = when {
                    dist < 0.45 && t < 0.65 -> 3
                    dist < 0.75 && t < 0.85 -> 2
                    else -> 1
                }
                setCell(gx, gy, layer)
            }
        }
    } else {
        val tierW = if (isHyper) 1.1f else if (isSteady) 0.6f else 0f
        val tierH = if (isHyper) 2 else if (isSteady) 1 else 0
        val halfW = geom.halfW + tierW + (if (isTickled) 0.8f else 0f) - (if (isSleeping) 0.9f else 0f)
        val totalH = minOf(
            23,
            geom.bodyH +
                tierH +
                (if (isTickled) 1 else 0) -
                (if (isSleeping) 2 else 0) +
                (if (tick % 6 < 3) 0 else 1),
        )
        val swayDir = if (isSleeping) 0.0 else sin(tick * 0.42)
        val tonguePhase = tick * 0.55

        for (r in 0..totalH) {
            val t = r.toDouble() / max(1, totalH).toDouble()
            val gy = flameBaseY - r

            val profile = if (t < 0.26) {
                val bt = t / 0.26
                0.66 + 0.34 * sin((bt * PI) / 2.0)
            } else {
                val tt = (t - 0.26) / 0.74
                max(0.0, 1.0 - tt).pow(0.78)
            }

            var leftExtra = 0.0
            var rightExtra = 0.0
            if (t > 0.3 && t < 0.72) {
                val tongueBell = sin(((t - 0.3) / 0.42) * PI)
                val leftWave = max(0.0, sin(tonguePhase + t * 3.0))
                val rightWave = max(0.0, cos(tonguePhase - t * 2.5))
                val spikeBoost = if (isGlaring || isTickled) 1.5 else 1.0
                leftExtra = tongueBell * (0.8 + leftWave * 1.1) * spikeBoost
                rightExtra = tongueBell * (0.8 + rightWave * 1.1) * spikeBoost
            }

            val tipSway = swayDir * (1.8 * t * t)
            val rowCenter = GRID_CX + tipSway
            val halfSpan = halfW * profile
            val minX = (rowCenter - halfSpan - leftExtra).roundToInt()
            val maxX = (rowCenter + halfSpan + rightExtra).roundToInt()

            for (gx in minX..maxX) {
                val normDist = abs(gx - rowCenter) / max(1.0, halfSpan + 0.4)
                val layer = when {
                    t < 0.6 && normDist < 0.54 -> 3
                    t < 0.84 && normDist < 0.76 -> 2
                    else -> 1
                }
                setCell(gx, gy, layer)
            }
        }

        if (geom.hasWings) {
            val wingY = flameBaseY - (totalH * 0.48).roundToInt() + (if (tick % 4 < 2) 0 else -1)
            for (dy in 0 until 5) {
                setCell(GRID_CX - 10, wingY + dy, 1)
                setCell(GRID_CX - 9, wingY + dy, if (dy in 1..3) 2 else 1)
                setCell(GRID_CX + 10, wingY + dy, 1)
                setCell(GRID_CX + 9, wingY + dy, if (dy in 1..3) 2 else 1)
            }
        }
    }

    // 1px dark contrast contour pass
    for (gy in 0 until GRID_SIZE) {
        for (gx in 0 until GRID_SIZE) {
            if (grid[gy * GRID_SIZE + gx] != 0) continue
            val hasNeighbor =
                (gx > 0 && grid[gy * GRID_SIZE + gx - 1] > 0) ||
                    (gx < GRID_SIZE - 1 && grid[gy * GRID_SIZE + gx + 1] > 0) ||
                    (gy > 0 && grid[(gy - 1) * GRID_SIZE + gx] > 0) ||
                    (gy < GRID_SIZE - 1 && grid[(gy + 1) * GRID_SIZE + gx] > 0)
            if (hasNeighbor) {
                px(gx, gy, 1, 1, palette.outline)
            }
        }
    }

    val coreColor = if (isHyper) 0xFFFFFFFF.toInt() else palette.core
    for (gy in 0 until GRID_SIZE) {
        for (gx in 0 until GRID_SIZE) {
            when (grid[gy * GRID_SIZE + gx]) {
                1 -> px(gx, gy, 1, 1, palette.outer)
                2 -> px(gx, gy, 1, 1, palette.mid)
                3 -> px(gx, gy, 1, 1, coreColor)
            }
        }
    }

    if (!isPaused && geom.hasSideWisps) {
        val wy = flameBaseY - 12 + ((tick % 6) - 2)
        px(GRID_CX - 10, wy, 1, 2, palette.outline)
        px(GRID_CX - 10, wy, 1, 1, palette.spark)
        px(GRID_CX + 10, wy - 1, 1, 2, palette.outline)
        px(GRID_CX + 10, wy - 1, 1, 1, palette.spark)
    }

    if (isPaused) {
        val eyeY = flameBaseY - 5
        px(GRID_CX - 4, eyeY, 3, 1, palette.eye)
        px(GRID_CX + 1, eyeY, 3, 1, palette.eye)
        val smokeY = flameBaseY - 12 - ((tick / 3) % 5)
        val smokeX = GRID_CX + (sin(tick * 0.35) * 1.5).roundToInt()
        px(smokeX, smokeY, 2, 1, 0xD9DCE8F5.toInt())
        return
    }

    val bodyHRef = geom.bodyH + (if (isHyper) 2 else if (isSteady) 1 else 0) - (if (isSleeping) 2 else 0)
    val eyeY = flameBaseY - max(7, (bodyHRef * 0.42).roundToInt()) + eyeLookY
    val leftEyeX = GRID_CX - 4 + eyeLookX
    val rightEyeX = GRID_CX + 1 + eyeLookX
    val white = 0xFFFFFFFF.toInt()
    val isBlink = !isSleeping && !isTickled && !isCelebrating && !isEating && tick % 30 == 0

    when {
        isSleeping || isBlink -> {
            px(leftEyeX, eyeY + 1, 3, 1, palette.eye)
            px(rightEyeX, eyeY + 1, 3, 1, palette.eye)
            if (isSleeping) {
                px(leftEyeX + 1, eyeY + 2, 1, 1, palette.eye)
                px(rightEyeX + 1, eyeY + 2, 1, 1, palette.eye)
            }
        }
        isCelebrating || isEating -> {
            px(leftEyeX, eyeY + 1, 1, 1, palette.eye)
            px(leftEyeX + 1, eyeY, 1, 1, palette.eye)
            px(leftEyeX + 2, eyeY + 1, 1, 1, palette.eye)
            px(rightEyeX, eyeY + 1, 1, 1, palette.eye)
            px(rightEyeX + 1, eyeY, 1, 1, palette.eye)
            px(rightEyeX + 2, eyeY + 1, 1, 1, palette.eye)
        }
        isTickled -> {
            px(leftEyeX, eyeY, 1, 1, palette.eye)
            px(leftEyeX + 1, eyeY + 1, 1, 1, palette.eye)
            px(leftEyeX, eyeY + 2, 1, 1, palette.eye)
            px(rightEyeX + 2, eyeY, 1, 1, palette.eye)
            px(rightEyeX + 1, eyeY + 1, 1, 1, palette.eye)
            px(rightEyeX + 2, eyeY + 2, 1, 1, palette.eye)
        }
        isGlaring -> {
            px(leftEyeX - 1, eyeY - 2, 2, 1, palette.outline)
            px(leftEyeX + 1, eyeY - 1, 2, 1, palette.outline)
            px(rightEyeX + 2, eyeY - 2, 2, 1, palette.outline)
            px(rightEyeX, eyeY - 1, 2, 1, palette.outline)

            px(leftEyeX, eyeY, 3, 2, palette.eye)
            px(rightEyeX, eyeY, 3, 2, palette.eye)
            px(leftEyeX + 1, eyeY, 1, 1, white)
            px(rightEyeX + 1, eyeY, 1, 1, white)
            px(GRID_CX - 2, eyeY + 4, 4, 1, palette.outline)
        }
        microScene == MascotMicroScene.WINK -> {
            px(leftEyeX, eyeY, 3, 4, palette.eye)
            px(leftEyeX, eyeY, 1, 1, white)
            px(rightEyeX, eyeY + 2, 3, 1, palette.eye)
        }
        else -> {
            px(leftEyeX, eyeY, 3, 4, palette.eye)
            px(rightEyeX, eyeY, 3, 4, palette.eye)
            px(leftEyeX, eyeY, 1, 1, white)
            px(rightEyeX, eyeY, 1, 1, white)

            if (mood == MascotMood.FOCUS) {
                px(leftEyeX, eyeY - 2, 3, 1, palette.eye)
                px(rightEyeX, eyeY - 2, 3, 1, palette.eye)
            }
            if (isShivering) {
                px(GRID_CX - 2, eyeY + 5, 1, 1, palette.eye)
                px(GRID_CX - 1, eyeY + 4, 2, 1, palette.eye)
                px(GRID_CX + 1, eyeY + 5, 1, 1, palette.eye)
            }
        }
    }

    if (isEating) {
        val open = tick % 4 < 2
        px(GRID_CX - 1, eyeY + 3, 3, if (open) 2 else 1, palette.outline)
        val treatX = if (tick % 4 < 2) GRID_CX + 3 else GRID_CX + 4
        px(treatX - 1, eyeY + 1, 5, 4, palette.outline)
        px(treatX, eyeY + 2, 3, 2, white)
        px(treatX + 3, eyeY + 3, 4, 1, 0xFF8D5524.toInt())
    } else if (isCelebrating || isTickled) {
        px(GRID_CX - 1, eyeY + 4, 3, 1, palette.eye)
        px(GRID_CX, eyeY + 5, 1, 1, palette.eye)
    }

    when (accessory) {
        "scarf" -> {
            val sy = flameBaseY - 2
            px(GRID_CX - 6, sy - 1, 12, 4, palette.outline)
            px(GRID_CX - 5, sy, 10, 2, 0xFFE63946.toInt())
            px(GRID_CX - 4, sy, 2, 2, 0xFFF1FAEE.toInt())
            px(GRID_CX + 1, sy, 2, 2, 0xFFF1FAEE.toInt())
            px(GRID_CX + 2, sy + 2, 4, 3, palette.outline)
            px(GRID_CX + 3, sy + 2, 2, 2, 0xFFC62835.toInt())
        }
        "glasses" -> {
            val gy = eyeY - 1
            px(leftEyeX - 1, gy, 5, 5, 0xFF111827.toInt())
            px(rightEyeX - 1, gy, 5, 5, 0xFF111827.toInt())
            px(leftEyeX + 4, gy + 1, 1, 1, 0xFF111827.toInt())
            px(leftEyeX, gy + 1, 3, 3, 0xFF38BDF8.toInt())
            px(rightEyeX, gy + 1, 3, 3, 0xFF38BDF8.toInt())
            px(leftEyeX, gy + 1, 1, 1, 0xFFE0F2FE.toInt())
            px(rightEyeX, gy + 1, 1, 1, 0xFFE0F2FE.toInt())
        }
        "headphones" -> {
            val bandY = max(2, flameBaseY - bodyHRef + 1)
            px(GRID_CX - 8, bandY, 16, 2, palette.outline)
            px(GRID_CX - 7, bandY, 14, 1, 0xFF64748B.toInt())
            px(GRID_CX - 8, bandY + 1, 1, max(2, eyeY - bandY), palette.outline)
            px(GRID_CX + 7, bandY + 1, 1, max(2, eyeY - bandY), palette.outline)
            px(GRID_CX - 10, eyeY - 1, 3, 6, palette.outline)
            px(GRID_CX - 9, eyeY, 2, 4, 0xFF38BDF8.toInt())
            px(GRID_CX + 7, eyeY - 1, 3, 6, palette.outline)
            px(GRID_CX + 7, eyeY, 2, 4, 0xFF38BDF8.toInt())
        }
        "helmet" -> {
            val hy = max(2, flameBaseY - bodyHRef)
            px(GRID_CX - 7, hy, 14, 4, palette.outline)
            px(GRID_CX - 6, hy + 1, 12, 2, 0xFF64748B.toInt())
            px(GRID_CX - 4, hy, 8, 1, 0xFFCBD5E1.toInt())
            px(GRID_CX - 1, hy - 1, 2, 2, 0xFFFBBF24.toInt())
        }
        "crown" -> {
            val cy = max(2, flameBaseY - bodyHRef - 1)
            px(GRID_CX - 5, cy, 10, 4, palette.outline)
            px(GRID_CX - 4, cy + 2, 8, 1, 0xFFF59E0B.toInt())
            px(GRID_CX - 4, cy + 1, 2, 1, 0xFFFDE047.toInt())
            px(GRID_CX - 1, cy, 2, 2, 0xFFFDE047.toInt())
            px(GRID_CX + 2, cy + 1, 2, 1, 0xFFFDE047.toInt())
        }
    }

    when (microScene) {
        MascotMicroScene.BOOK -> {
            px(GRID_CX - 12, eyeY + 1, 6, 5, palette.outline)
            px(GRID_CX - 11, eyeY + 2, 4, 3, 0xFFF8FAFC.toInt())
            px(GRID_CX - 10, eyeY + 3, 2, 1, 0xFF94A3B8.toInt())
        }
        MascotMicroScene.MARSHMALLOW -> {
            px(GRID_CX + 7, eyeY + 1, 5, 4, palette.outline)
            px(GRID_CX + 8, eyeY + 2, 3, 2, white)
            px(GRID_CX + 5, eyeY + 3, 3, 1, 0xFF8D5524.toInt())
        }
        MascotMicroScene.SPARK_CATCH -> {
            val bob = if (tick % 4 < 2) 0 else -1
            px(GRID_CX + 8, eyeY - 3 + bob, 3, 3, palette.outline)
            px(GRID_CX + 9, eyeY - 2 + bob, 1, 1, palette.spark)
        }
        else -> Unit
    }

    if (isSleeping) {
        val zPhase = (tick / 4) % 4
        val zx = GRID_CX + 7
        val zy = flameBaseY - 16 - zPhase
        px(zx - 1, zy - 1, 5, 5, palette.outline)
        px(zx, zy, 3, 1, 0xFFBAE6FD.toInt())
        px(zx + 1, zy + 1, 1, 1, 0xFFBAE6FD.toInt())
        px(zx, zy + 2, 3, 1, 0xFFBAE6FD.toInt())
    }

    val sparkCount = when {
        isTickled || isCelebrating || isHyper -> 6
        isEating || isSteady -> 4
        isSleeping -> 1
        else -> 2
    }
    for (i in 0 until sparkCount) {
        val age = (tick + i * 3) % 10
        val sy = max(1, flameBaseY - bodyHRef + 1 - age)
        val sx =
            GRID_CX +
                (if (i % 2 == 0) -1 else 1) * (2 + (i % 4)) +
                (sin(tick * 0.4 + i) * 2.0).roundToInt()
        val color = when {
            isEating && i % 2 == 1 -> 0xFFFFD166.toInt()
            isCelebrating && i % 2 == 0 -> 0xFFA8DADC.toInt()
            else -> palette.spark
        }
        px(sx, sy, 1, 1, color)
    }
}

fun DrawScope.drawPixelFlame(
    anchorX: Float,
    anchorY: Float,
    scaleX: Float,
    scaleY: Float = scaleX,
    tick: Int,
    stageId: String,
    heatTier: String,
    flameColor: String,
    accessory: String,
    mood: MascotMood,
    microScene: MascotMicroScene = MascotMicroScene.NONE,
    eyeLookX: Int = 0,
    eyeLookY: Int = 0,
    jumpOffsetUnits: Int = 0,
    showHalo: Boolean = true,
    showGroundPool: Boolean = false,
) {
    drawPixelFlameCore(
        anchorX = anchorX,
        anchorY = anchorY,
        scaleX = scaleX,
        scaleY = scaleY,
        tick = tick,
        stageId = stageId,
        heatTier = heatTier,
        flameColor = flameColor,
        accessory = accessory,
        mood = mood,
        microScene = microScene,
        eyeLookX = eyeLookX,
        eyeLookY = eyeLookY,
        jumpOffsetUnits = jumpOffsetUnits,
        showHalo = showHalo,
        showGroundPool = showGroundPool,
    ) { left, top, width, height, argb ->
        drawRect(
            color = Color(argb),
            topLeft = Offset(left, top),
            size = Size(width, height),
        )
    }
}

fun drawPixelFlameOnAndroidCanvas(
    canvas: android.graphics.Canvas,
    paint: android.graphics.Paint,
    anchorX: Float,
    anchorY: Float,
    scale: Float,
    tick: Int,
    stageId: String,
    heatTier: String,
    flameColor: String,
    accessory: String,
    mood: MascotMood,
) {
    drawPixelFlameCore(
        anchorX = anchorX,
        anchorY = anchorY,
        scaleX = scale,
        scaleY = scale,
        tick = tick,
        stageId = stageId,
        heatTier = heatTier,
        flameColor = flameColor,
        accessory = accessory,
        mood = mood,
        showHalo = true,
        showGroundPool = false,
    ) { left, top, width, height, argb ->
        paint.color = argb
        canvas.drawRect(left, top, left + width, top + height, paint)
    }
}

@Composable
fun MascotShowcaseFrame(
    flameColor: String,
    sizeDp: Dp = 84.dp,
    onClick: (() -> Unit)? = null,
    contentDescriptionLabel: String? = null,
    content: @Composable BoxScope.() -> Unit,
) {
    val c = LocalPixelColors.current
    val tintColor = Color(FlamePalettes.forColor(flameColor).showcaseTint)
    val baseModifier = Modifier
        .size(sizeDp)
        .background(
            Brush.radialGradient(
                colors = listOf(tintColor, Color(0xFF181424)),
            ),
        )
        .border(2.dp, c.border)
        .let { m ->
            if (contentDescriptionLabel != null) {
                m.semantics { contentDescription = contentDescriptionLabel }
            } else {
                m
            }
        }
        .let { m ->
            if (onClick != null) m.clickable(onClick = onClick) else m
        }

    Box(
        modifier = baseModifier,
        contentAlignment = Alignment.Center,
        content = content,
    )
}

@Composable
fun PixelFlameCanvas(
    stageId: String,
    heatTier: String,
    flameColor: String,
    accessory: String,
    mood: MascotMood,
    microScene: MascotMicroScene = MascotMicroScene.NONE,
    pokeTick: Int = 0,
    modifier: Modifier = Modifier,
) {
    var tick by remember { mutableIntStateOf(0) }
    var jumpUnits by remember { mutableIntStateOf(0) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(80L)
            tick += 1
        }
    }

    LaunchedEffect(pokeTick) {
        if (pokeTick > 0) {
            jumpUnits = -2
            delay(180L)
            jumpUnits = 0
        }
    }

    Canvas(modifier = modifier.fillMaxSize()) {
        val scale = max(1f, minOf(size.width, size.height) / GRID_SIZE.toFloat())
        drawPixelFlame(
            anchorX = size.width / 2f,
            anchorY = size.height - max(4f, scale * 2.5f),
            scaleX = scale,
            scaleY = scale,
            tick = tick,
            stageId = stageId,
            heatTier = heatTier,
            flameColor = flameColor,
            accessory = accessory,
            mood = mood,
            microScene = microScene,
            jumpOffsetUnits = jumpUnits,
            showHalo = true,
            showGroundPool = false,
        )
    }
}
