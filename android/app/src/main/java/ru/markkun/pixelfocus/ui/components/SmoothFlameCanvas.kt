package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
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
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin
import kotlinx.coroutines.delay

internal data class SmoothStageSpec(
    val widthRatio: Float,
    val heightRatio: Float,
    val hasLogs: Boolean = false,
    val hasTorchBase: Boolean = false,
    val hasSideWisps: Boolean = false,
    val hasWings: Boolean = false,
)

internal val SMOOTH_STAGE_SPECS = mapOf(
    "spark" to SmoothStageSpec(widthRatio = 0.94f, heightRatio = 0.92f),
    "ember" to SmoothStageSpec(widthRatio = 1.00f, heightRatio = 0.98f),
    "torch" to SmoothStageSpec(widthRatio = 1.00f, heightRatio = 1.00f, hasTorchBase = true),
    "campfire" to SmoothStageSpec(widthRatio = 1.06f, heightRatio = 1.04f, hasLogs = true),
    "keeper" to SmoothStageSpec(widthRatio = 1.10f, heightRatio = 1.08f, hasLogs = true, hasSideWisps = true),
    "solar_spirit" to SmoothStageSpec(widthRatio = 1.14f, heightRatio = 1.14f, hasLogs = true, hasSideWisps = true, hasWings = true),
)

private fun buildFlamePath(
    cx: Float,
    baseY: Float,
    halfW: Float,
    height: Float,
    tipSwayX: Float,
    lickL: Float,
    lickR: Float,
): Path {
    val tipX = cx + tipSwayX
    val tipY = baseY - height
    return Path().apply {
        moveTo(cx, baseY)
        cubicTo(
            cx + halfW * 0.92f,
            baseY,
            cx + halfW * (1.16f + lickR * 0.16f),
            baseY - height * 0.34f,
            cx + halfW * (0.76f + lickR * 0.20f),
            baseY - height * 0.62f,
        )
        cubicTo(
            cx + halfW * 0.44f + tipSwayX * 0.4f,
            baseY - height * 0.80f,
            tipX + halfW * 0.14f,
            tipY + height * 0.12f,
            tipX,
            tipY,
        )
        cubicTo(
            tipX - halfW * 0.16f,
            tipY + height * 0.14f,
            cx - halfW * 0.46f + tipSwayX * 0.3f,
            baseY - height * 0.78f,
            cx - halfW * (0.78f + lickL * 0.20f),
            baseY - height * 0.60f,
        )
        cubicTo(
            cx - halfW * (1.16f + lickL * 0.16f),
            baseY - height * 0.32f,
            cx - halfW * 0.92f,
            baseY,
            cx,
            baseY,
        )
        close()
    }
}

fun DrawScope.drawSmoothFlame(
    anchorX: Float,
    anchorY: Float,
    flameSize: Float,
    phase: Float,
    stageId: String,
    heatTier: String,
    flameColor: String,
    accessory: String,
    mood: MascotMood,
    microScene: MascotMicroScene = MascotMicroScene.NONE,
    eyeLookX: Float = 0f,
    eyeLookY: Float = 0f,
    jumpOffsetPx: Float = 0f,
    showHalo: Boolean = true,
    showGroundPool: Boolean = false,
) {
    val palette = FlamePalettes.forColor(flameColor)
    val spec = SMOOTH_STAGE_SPECS[stageId] ?: SMOOTH_STAGE_SPECS.getValue("spark")
    val outer = Color(palette.outer)
    val mid = Color(palette.mid)
    val core = Color(palette.core)
    val spark = Color(palette.spark)
    val eyeColor = Color(palette.eye)
    val outlineColor = Color(palette.outline)

    val isPaused = mood == MascotMood.PAUSED
    val isSleeping = mood == MascotMood.SLEEPING
    val isGlaring = mood == MascotMood.GLARING
    val isTickled = mood == MascotMood.TICKLED
    val isCelebrating = mood == MascotMood.CELEBRATING
    val isShivering = mood == MascotMood.SHIVERING
    val isEating = mood == MascotMood.EATING
    val isHyper = !isPaused && !isSleeping && heatTier == "hyperfocus"
    val isSteady = !isPaused && !isSleeping && heatTier == "steady"

    val u = flameSize / 32f
    val shiverDx = when {
        isShivering -> sin(phase * 14f) * u * 1.0f
        isGlaring -> sin(phase * 9f) * u * 0.45f
        else -> 0f
    }
    val hopDy = when {
        isCelebrating -> -abs(sin(phase * 3.4f)) * u * 3.2f
        isTickled -> -abs(sin(phase * 5.0f)) * u * 1.4f
        else -> 0f
    }

    val cx = anchorX + shiverDx
    val groundY = anchorY + hopDy + jumpOffsetPx
    val baseLift = if (spec.hasLogs || spec.hasTorchBase) -u * 2.4f else 0f
    val baseY = groundY + baseLift

    val tierScale = if (isHyper) 1.12f else if (isSteady) 1.05f else 1.0f
    val moodScale = if (isSleeping) 0.88f else if (isTickled) 1.06f else 1.0f
    val halfW = u * 9.5f * spec.widthRatio * tierScale * moodScale
    val bodyH = u * 21.5f * spec.heightRatio * tierScale * moodScale * (1f + sin(phase * 2.2f) * 0.03f)
    val pulse = 1f + sin(phase * 1.4f) * 0.06f

    // Warm elliptical ground light pool
    if (showGroundPool) {
        val poolR = halfW * 2f * (if (isPaused) 0.72f else 1.35f) * pulse
        val poolCenter = Offset(cx, groundY + halfW * 0.16f)
        scale(scaleX = 1f, scaleY = 0.28f, pivot = poolCenter) {
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(palette.poolInner), Color(palette.poolOuter), Color.Transparent),
                    center = poolCenter,
                    radius = max(1f, poolR),
                ),
                radius = max(1f, poolR),
                center = poolCenter,
            )
        }
    }

    // Multi-ring soft radial halo
    if (showHalo && !isPaused) {
        val haloBoost = if (isHyper) 1.24f else if (isSleeping) 0.80f else 1.04f
        val haloR = max(halfW * 2f, bodyH) * 0.98f * haloBoost * pulse
        val haloCy = groundY - bodyH * 0.44f
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(
                    Color(palette.glowInner),
                    Color(palette.glowMid),
                    Color(palette.glowOuter),
                    Color.Transparent,
                ),
                center = Offset(cx, haloCy),
                radius = max(1f, haloR),
            ),
            radius = max(1f, haloR),
            center = Offset(cx, haloCy),
        )
    }

    // Stage bases (logs or metallic torch cup)
    if (spec.hasLogs) {
        drawLine(
            color = Color(0xFF3C1E0E),
            start = Offset(cx - u * 11f, groundY - u * 0.5f),
            end = Offset(cx + u * 11f, groundY - u * 3.2f),
            strokeWidth = u * 3.8f,
            cap = StrokeCap.Round,
        )
        drawLine(
            color = Color(0xFF3C1E0E),
            start = Offset(cx + u * 11f, groundY - u * 0.5f),
            end = Offset(cx - u * 11f, groundY - u * 3.2f),
            strokeWidth = u * 3.8f,
            cap = StrokeCap.Round,
        )
        drawLine(
            color = Color(0xFF8B4D24),
            start = Offset(cx - u * 10.6f, groundY - u * 0.7f),
            end = Offset(cx + u * 10.6f, groundY - u * 3.1f),
            strokeWidth = u * 2.4f,
            cap = StrokeCap.Round,
        )
        drawLine(
            color = Color(0xFF8B4D24),
            start = Offset(cx + u * 10.6f, groundY - u * 0.7f),
            end = Offset(cx - u * 10.6f, groundY - u * 3.1f),
            strokeWidth = u * 2.4f,
            cap = StrokeCap.Round,
        )
    } else if (spec.hasTorchBase) {
        val torchPath = Path().apply {
            moveTo(cx - u * 8.5f, groundY - u * 4.5f)
            lineTo(cx + u * 8.5f, groundY - u * 4.5f)
            quadraticTo(cx + u * 6.5f, groundY, cx, groundY)
            quadraticTo(cx - u * 6.5f, groundY, cx - u * 8.5f, groundY - u * 4.5f)
            close()
        }
        drawPath(
            path = torchPath,
            brush = Brush.horizontalGradient(
                colors = listOf(Color(0xFF64748B), Color(0xFF94A3B8), Color(0xFF334155)),
                startX = cx - u * 8f,
                endX = cx + u * 8f,
            ),
        )
        drawPath(
            path = torchPath,
            color = Color.White.copy(alpha = 0.22f),
            style = Stroke(width = max(1f, u * 0.5f)),
        )
    }

    // Paused dim ember state
    if (isPaused) {
        val emberH = bodyH * 0.44f
        val emberW = halfW * 0.82f
        val emberPath = buildFlamePath(cx, baseY, emberW, emberH, 0f, 0f, 0f)
        drawPath(
            path = emberPath,
            brush = Brush.radialGradient(
                colors = listOf(core, mid, outer),
                center = Offset(cx, baseY - emberH * 0.4f),
                radius = max(1f, emberW * 1.2f),
            ),
        )
        drawLine(
            color = eyeColor,
            start = Offset(cx - u * 4.4f, baseY - emberH * 0.48f),
            end = Offset(cx - u * 1.6f, baseY - emberH * 0.48f),
            strokeWidth = max(1.4f, u * 1.0f),
            cap = StrokeCap.Round,
        )
        drawLine(
            color = eyeColor,
            start = Offset(cx + u * 1.6f, baseY - emberH * 0.48f),
            end = Offset(cx + u * 4.4f, baseY - emberH * 0.48f),
            strokeWidth = max(1.4f, u * 1.0f),
            cap = StrokeCap.Round,
        )
        val smokeProg = (phase * 0.45f) % 1f
        val sx = cx + sin(phase * 1.8f) * u * 2.2f
        val sy = baseY - emberH - u * (2f + smokeProg * 9f)
        drawCircle(
            color = Color(0xFFE2E8F0).copy(alpha = (1f - smokeProg) * 0.65f),
            radius = u * (1.2f + smokeProg * 1.4f),
            center = Offset(sx, sy),
        )
        return
    }

    // Optional flame wings for solar_spirit
    if (spec.hasWings) {
        val wingY = baseY - bodyH * 0.45f + sin(phase * 2.8f) * u * 1.2f
        for (dir in listOf(-1f, 1f)) {
            val wing = Path().apply {
                moveTo(cx + dir * halfW * 0.65f, wingY)
                quadraticTo(cx + dir * halfW * 1.65f, wingY - u * 6.5f, cx + dir * halfW * 1.45f, wingY + u * 3.4f)
                quadraticTo(cx + dir * halfW * 1.0f, wingY + u * 4.2f, cx + dir * halfW * 0.65f, wingY + u * 2.2f)
                close()
            }
            drawPath(path = wing, color = Color(palette.glowMid))
        }
    }

    val tipSway = if (isSleeping) 0f else sin(phase * 1.8f) * u * 2.2f
    val lickL = if (isSleeping) 0f else max(0f, sin(phase * 2.6f)) * (if (isGlaring || isTickled) 1.4f else 0.9f)
    val lickR = if (isSleeping) 0f else max(0f, cos(phase * 2.3f)) * (if (isGlaring || isTickled) 1.4f else 0.9f)

    // Soft outer glow cushion
    drawPath(
        path = buildFlamePath(cx, baseY + u * 0.6f, halfW * 1.08f, bodyH * 1.04f, tipSway, lickL, lickR),
        color = outer.copy(alpha = 0.24f),
    )

    // Layer 1: Vivid outer flame
    drawPath(
        path = buildFlamePath(cx, baseY, halfW, bodyH, tipSway, lickL, lickR),
        brush = Brush.verticalGradient(
            colors = listOf(spark, mid, outer, outer),
            startY = baseY - bodyH,
            endY = baseY,
        ),
    )

    // Layer 2: Warm golden mid-body
    drawPath(
        path = buildFlamePath(
            cx = cx,
            baseY = baseY - u * 0.5f,
            halfW = halfW * 0.78f,
            height = bodyH * 0.82f,
            tipSwayX = tipSway * 0.7f,
            lickL = lickL * 0.45f,
            lickR = lickR * 0.45f,
        ),
        brush = Brush.verticalGradient(
            colors = listOf(core, mid, mid, outer),
            startY = baseY - bodyH * 0.82f,
            endY = baseY,
        ),
    )

    // Layer 3: Creamy-white luminous inner core
    drawPath(
        path = buildFlamePath(
            cx = cx,
            baseY = baseY - u * 1.1f,
            halfW = halfW * 0.54f,
            height = bodyH * 0.58f,
            tipSwayX = tipSway * 0.35f,
            lickL = 0f,
            lickR = 0f,
        ),
        brush = Brush.radialGradient(
            colors = listOf(
                if (isHyper) Color.White else core,
                core,
                Color(palette.glowInner),
                Color.Transparent,
            ),
            center = Offset(cx, baseY - bodyH * 0.30f),
            radius = max(1f, halfW * 0.68f),
        ),
    )

    // Subtle translucent white inner rim highlight
    drawPath(
        path = buildFlamePath(
            cx = cx,
            baseY = baseY - u * 0.7f,
            halfW = halfW * 0.88f,
            height = bodyH * 0.90f,
            tipSwayX = tipSway * 0.85f,
            lickL = lickL * 0.7f,
            lickR = lickR * 0.7f,
        ),
        color = Color.White.copy(alpha = 0.22f),
        style = Stroke(width = max(0.8f, u * 0.48f)),
    )

    // Side wisps for keeper / solar_spirit
    if (spec.hasSideWisps) {
        for ((idx, dir) in listOf(-1f, 1f).withIndex()) {
            val wx = cx + dir * (halfW + u * 2.8f)
            val wy = baseY - bodyH * 0.52f + sin(phase * 2.4f + idx * 2f) * u * 2.4f
            drawCircle(color = spark, radius = u * 1.1f, center = Offset(wx, wy))
        }
    }

    // Expressive glossy eyes, cheeks & mouth
    val eyeY = baseY - bodyH * 0.40f
    val eyeSpread = u * 5.2f
    val lx = cx - eyeSpread + eyeLookX * u * 1.4f
    val rx = cx + eyeSpread + eyeLookX * u * 1.4f
    val ey = eyeY + eyeLookY * u * 1.4f
    val blinkCycle = phase % 5.5f
    val isBlink = !isSleeping && !isEating && !isCelebrating && !isTickled && blinkCycle > 5.32f

    // Subtle rosy cheeks on friendly moods
    if (mood == MascotMood.IDLE || isEating || isCelebrating || isTickled) {
        val cheekColor = Color(0x52FF6B6B)
        drawOval(
            color = cheekColor,
            topLeft = Offset(lx - u * 3.1f, ey + u * 2.1f),
            size = Size(u * 3.2f, u * 1.8f),
        )
        drawOval(
            color = cheekColor,
            topLeft = Offset(rx - u * 0.1f, ey + u * 2.1f),
            size = Size(u * 3.2f, u * 1.8f),
        )
    }

    val eyeStroke = Stroke(width = max(1.5f, u * 1.15f), cap = StrokeCap.Round, join = StrokeJoin.Round)
    when {
        isSleeping || isBlink -> {
            for (ex in listOf(lx, rx)) {
                drawArc(
                    color = eyeColor,
                    startAngle = 20f,
                    sweepAngle = 140f,
                    useCenter = false,
                    topLeft = Offset(ex - u * 2.1f, ey - u * 1.5f),
                    size = Size(u * 4.2f, u * 3.0f),
                    style = eyeStroke,
                )
            }
        }
        isCelebrating || isEating -> {
            for (ex in listOf(lx, rx)) {
                drawArc(
                    color = eyeColor,
                    startAngle = 200f,
                    sweepAngle = 140f,
                    useCenter = false,
                    topLeft = Offset(ex - u * 2.2f, ey - u * 1.2f),
                    size = Size(u * 4.4f, u * 3.2f),
                    style = eyeStroke,
                )
            }
        }
        isTickled -> {
            val squeeze = Path().apply {
                moveTo(lx - u * 1.9f, ey - u * 1.5f)
                lineTo(lx + u * 1.5f, ey)
                lineTo(lx - u * 1.9f, ey + u * 1.5f)
                moveTo(rx + u * 1.9f, ey - u * 1.5f)
                lineTo(rx - u * 1.5f, ey)
                lineTo(rx + u * 1.9f, ey + u * 1.5f)
            }
            drawPath(squeeze, color = eyeColor, style = eyeStroke)
        }
        isGlaring -> {
            for ((idx, ex) in listOf(lx, rx).withIndex()) {
                val dir = if (idx == 0) 1f else -1f
                drawOval(
                    color = eyeColor,
                    topLeft = Offset(ex - u * 2.35f, ey - u * 1.3f),
                    size = Size(u * 4.7f, u * 3.4f),
                )
                drawCircle(
                    color = Color.White,
                    radius = u * 0.76f,
                    center = Offset(ex - u * 0.65f, ey - u * 0.25f),
                )
                drawLine(
                    color = outlineColor,
                    start = Offset(ex - dir * u * 2.6f, ey - u * 2.6f),
                    end = Offset(ex + dir * u * 2.3f, ey - u * 1.1f),
                    strokeWidth = max(1.8f, u * 1.35f),
                    cap = StrokeCap.Round,
                )
            }
            drawArc(
                color = outlineColor,
                startAngle = 210f,
                sweepAngle = 120f,
                useCenter = false,
                topLeft = Offset(cx - u * 2.3f, ey + u * 2.9f),
                size = Size(u * 4.6f, u * 3.2f),
                style = eyeStroke,
            )
        }
        else -> {
            fun drawGlossyEye(ex: Float) {
                drawOval(
                    color = eyeColor,
                    topLeft = Offset(ex - u * 2.25f, ey - u * 2.95f),
                    size = Size(u * 4.5f, u * 5.9f),
                )
                drawArc(
                    color = Color(0x3DBAE6FD),
                    startAngle = 25f,
                    sweepAngle = 130f,
                    useCenter = false,
                    topLeft = Offset(ex - u * 1.4f, ey + u * 0.2f),
                    size = Size(u * 2.8f, u * 2.1f),
                    style = Stroke(width = max(1f, u * 0.75f), cap = StrokeCap.Round),
                )
                drawCircle(
                    color = Color.White,
                    radius = u * 0.94f,
                    center = Offset(ex - u * 0.68f, ey - u * 1.05f),
                )
                drawCircle(
                    color = Color.White.copy(alpha = 0.88f),
                    radius = u * 0.44f,
                    center = Offset(ex + u * 0.72f, ey + u * 0.95f),
                )
            }

            drawGlossyEye(lx)
            if (microScene == MascotMicroScene.WINK) {
                drawArc(
                    color = eyeColor,
                    startAngle = 205f,
                    sweepAngle = 130f,
                    useCenter = false,
                    topLeft = Offset(rx - u * 2.1f, ey - u * 1.0f),
                    size = Size(u * 4.2f, u * 3.2f),
                    style = eyeStroke,
                )
            } else {
                drawGlossyEye(rx)
            }

            if (mood == MascotMood.FOCUS) {
                drawLine(
                    color = eyeColor,
                    start = Offset(lx - u * 2.3f, ey - u * 3.8f),
                    end = Offset(lx + u * 2.0f, ey - u * 3.1f),
                    strokeWidth = max(1.5f, u * 1.15f),
                    cap = StrokeCap.Round,
                )
                drawLine(
                    color = eyeColor,
                    start = Offset(rx + u * 2.3f, ey - u * 3.8f),
                    end = Offset(rx - u * 2.0f, ey - u * 3.1f),
                    strokeWidth = max(1.5f, u * 1.15f),
                    cap = StrokeCap.Round,
                )
            }

            if (isShivering) {
                val wave = Path().apply {
                    moveTo(cx - u * 2.6f, ey + u * 4.8f)
                    quadraticTo(cx - u * 1.3f, ey + u * 3.9f, cx, ey + u * 4.8f)
                    quadraticTo(cx + u * 1.3f, ey + u * 5.7f, cx + u * 2.6f, ey + u * 4.8f)
                }
                drawPath(wave, color = eyeColor, style = eyeStroke)
            }
        }
    }

    // Sleeping floating zZz glyphs
    if (isSleeping) {
        for (i in 0..2) {
            val zp = ((phase * 0.35f + i * 0.33f) % 1f)
            val zx = cx + u * (5.5f + i * 2.8f + zp * 3f)
            val zy = baseY - bodyH - u * (1.2f + zp * 8f)
            val zs = u * (1.5f + i * 0.35f)
            val za = (1f - zp) * 0.85f
            val zPath = Path().apply {
                moveTo(zx - zs, zy - zs)
                lineTo(zx + zs, zy - zs)
                lineTo(zx - zs, zy + zs)
                lineTo(zx + zs, zy + zs)
            }
            drawPath(
                path = zPath,
                color = Color(0xFFE2E8F0).copy(alpha = za),
                style = Stroke(width = max(1.1f, u * 0.65f), cap = StrokeCap.Round, join = StrokeJoin.Round),
            )
        }
    }

    // Eating marshmallow & happy smile
    if (isEating) {
        val chomp = 0.75f + abs(sin(phase * 3.6f)) * 1.25f
        drawOval(
            color = outlineColor,
            topLeft = Offset(cx - u * 1.9f, ey + u * (4.1f - chomp)),
            size = Size(u * 3.8f, u * chomp * 2f),
        )
        val treatX = cx + u * (5.2f + sin(phase * 3.6f) * 0.9f)
        val treatY = ey + u * 3.5f
        drawLine(
            color = Color(0xFF9C5A2C),
            start = Offset(treatX + u * 2.4f, treatY),
            end = Offset(treatX + u * 8.2f, treatY + u * 1.4f),
            strokeWidth = max(1.5f, u * 0.9f),
            cap = StrokeCap.Round,
        )
        drawOval(
            color = Color(0xFFFFF9F0),
            topLeft = Offset(treatX - u * 2.5f, treatY - u * 1.9f),
            size = Size(u * 5.0f, u * 3.8f),
        )
        drawOval(
            color = Color(0xD9FFBE78),
            topLeft = Offset(treatX - u * 2.5f, treatY - u * 1.9f),
            size = Size(u * 5.0f, u * 3.8f),
            style = Stroke(width = max(1f, u * 0.55f)),
        )
    } else if (isCelebrating || isTickled) {
        drawArc(
            color = eyeColor,
            startAngle = 0f,
            sweepAngle = 180f,
            useCenter = true,
            topLeft = Offset(cx - u * 2.1f, ey + u * 1.7f),
            size = Size(u * 4.2f, u * 4.2f),
        )
    }

    // Smooth vector accessories
    drawSmoothAccessories(
        cx = cx,
        baseY = baseY,
        eyeY = ey,
        topY = baseY - bodyH,
        u = u,
        accessory = accessory,
        eyeSpread = eyeSpread,
    )

    // Rising glowing sparks (more energetic during focus/hyperfocus)
    val sparkCount = if (isHyper) 5 else 3
    for (i in 0 until sparkCount) {
        val spPhase = (phase * 0.72f + i * (2f * PI.toFloat() / sparkCount)) % (2f * PI.toFloat())
        val rise = (spPhase / (2f * PI.toFloat())) * bodyH * 0.42f
        val sx = cx + sin(phase * 1.3f + i * 2.4f) * halfW * 0.85f
        val sy = baseY - bodyH - u * 1.5f - rise
        val alpha = (1f - rise / (bodyH * 0.42f)).coerceIn(0f, 0.88f)
        drawCircle(
            color = core.copy(alpha = alpha),
            radius = max(1f, u * (if (isHyper) 1.05f else 0.85f)),
            center = Offset(sx, sy),
        )
    }
}

private fun DrawScope.drawSmoothAccessories(
    cx: Float,
    baseY: Float,
    eyeY: Float,
    topY: Float,
    u: Float,
    accessory: String,
    eyeSpread: Float,
) {
    when (accessory) {
        "scarf" -> {
            val sy = baseY - u * 1.8f
            drawOval(
                color = Color(0xFFE63946),
                topLeft = Offset(cx - u * 9.5f, sy - u * 2.7f),
                size = Size(u * 19.0f, u * 5.4f),
            )
            drawRect(
                color = Color(0xFFFFF5EB),
                topLeft = Offset(cx - u * 4.8f, sy - u * 1.7f),
                size = Size(u * 2.1f, u * 3.4f),
            )
            drawRect(
                color = Color(0xFFFFF5EB),
                topLeft = Offset(cx + u * 1.4f, sy - u * 1.7f),
                size = Size(u * 2.1f, u * 3.4f),
            )
            val tail = Path().apply {
                moveTo(cx + u * 3.2f, sy + u * 0.6f)
                quadraticTo(cx + u * 8.4f, sy + u * 2.8f, cx + u * 6.8f, sy + u * 6.0f)
                lineTo(cx + u * 3.6f, sy + u * 5.2f)
                close()
            }
            drawPath(tail, color = Color(0xFFC92A37))
        }
        "glasses" -> {
            val lx = cx - eyeSpread
            val rx = cx + eyeSpread
            val gStroke = Stroke(width = max(1.5f, u * 1.05f))
            for (ex in listOf(lx, rx)) {
                drawOval(
                    color = Color(0x4738BDF8),
                    topLeft = Offset(ex - u * 3.6f, eyeY - u * 3.2f),
                    size = Size(u * 7.2f, u * 6.4f),
                )
                drawOval(
                    color = Color(0xFF0F172A),
                    topLeft = Offset(ex - u * 3.6f, eyeY - u * 3.2f),
                    size = Size(u * 7.2f, u * 6.4f),
                    style = gStroke,
                )
                drawLine(
                    color = Color(0xB8E0F2FE),
                    start = Offset(ex - u * 2.0f, eyeY - u * 1.4f),
                    end = Offset(ex - u * 0.4f, eyeY - u * 2.2f),
                    strokeWidth = max(1f, u * 0.55f),
                    cap = StrokeCap.Round,
                )
            }
            drawLine(
                color = Color(0xFF0F172A),
                start = Offset(lx + u * 3.5f, eyeY - u * 0.4f),
                end = Offset(rx - u * 3.5f, eyeY - u * 0.4f),
                strokeWidth = max(1.4f, u * 0.95f),
                cap = StrokeCap.Round,
            )
        }
        "headphones" -> {
            drawArc(
                color = Color(0xFF94A3B8),
                startAngle = 194f,
                sweepAngle = 152f,
                useCenter = false,
                topLeft = Offset(cx - u * 10.6f, eyeY - u * 11.1f),
                size = Size(u * 21.2f, u * 21.2f),
                style = Stroke(width = max(2f, u * 1.5f), cap = StrokeCap.Round),
            )
            for (dir in listOf(-1f, 1f)) {
                val ex = cx + dir * u * 10.8f
                drawOval(
                    color = Color(0xFF1E293B),
                    topLeft = Offset(ex - u * 2.3f, eyeY - u * 3.7f),
                    size = Size(u * 4.6f, u * 8.2f),
                )
                drawOval(
                    color = Color(0xFF38BDF8),
                    topLeft = Offset(ex - u * 2.3f, eyeY - u * 3.7f),
                    size = Size(u * 4.6f, u * 8.2f),
                    style = Stroke(width = max(1.4f, u * 0.85f)),
                )
            }
        }
        "helmet" -> {
            val hy = max(topY + u * 2.6f, eyeY - u * 4.5f)
            drawArc(
                brush = Brush.verticalGradient(
                    colors = listOf(Color(0xFFCBD5E1), Color(0xFF475569)),
                    startY = hy - u * 8.0f,
                    endY = hy + u * 1.5f,
                ),
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(cx - u * 8.6f, hy - u * 8.1f),
                size = Size(u * 17.2f, u * 17.2f),
            )
            drawArc(
                color = Color.White.copy(alpha = 0.35f),
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(cx - u * 8.6f, hy - u * 8.1f),
                size = Size(u * 17.2f, u * 17.2f),
                style = Stroke(width = max(1f, u * 0.6f)),
            )
            drawOval(
                color = Color(0xFFFBBF24),
                topLeft = Offset(cx - u * 1.4f, hy - u * 9.9f),
                size = Size(u * 2.8f, u * 4.2f),
            )
        }
        "crown" -> {
            val cy = topY + u * 3.2f
            val crownPath = Path().apply {
                moveTo(cx - u * 6.2f, cy)
                lineTo(cx - u * 6.8f, cy - u * 5.2f)
                lineTo(cx - u * 2.8f, cy - u * 2.2f)
                lineTo(cx, cy - u * 6.8f)
                lineTo(cx + u * 2.8f, cy - u * 2.2f)
                lineTo(cx + u * 6.8f, cy - u * 5.2f)
                lineTo(cx + u * 6.2f, cy)
                close()
            }
            drawPath(
                path = crownPath,
                brush = Brush.horizontalGradient(
                    colors = listOf(Color(0xFFFEF08A), Color(0xFFFACC15), Color(0xFFD97706)),
                    startX = cx - u * 6.5f,
                    endX = cx + u * 6.5f,
                ),
            )
            drawPath(
                path = crownPath,
                color = Color.White.copy(alpha = 0.6f),
                style = Stroke(width = max(1f, u * 0.5f)),
            )
        }
    }
}

@Composable
fun SmoothFlameCanvas(
    stageId: String,
    heatTier: String,
    flameColor: String,
    accessory: String,
    mood: MascotMood,
    pokeTick: Int = 0,
    onClick: (() -> Unit)? = null,
    contentDescriptionLabel: String = "Огонёк Искорка",
    modifier: Modifier = Modifier,
) {
    var phase by remember { mutableFloatStateOf(0f) }
    var jumpPx by remember { mutableFloatStateOf(0f) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(55L)
            phase += 0.14f
        }
    }

    LaunchedEffect(pokeTick) {
        if (pokeTick > 0) {
            jumpPx = -6f
            delay(180L)
            jumpPx = 0f
        }
    }

    val clickMod = if (onClick != null) {
        modifier.clickable(
            interactionSource = remember { MutableInteractionSource() },
            indication = null,
            onClick = onClick,
        )
    } else {
        modifier
    }

    Canvas(
        modifier = clickMod
            .fillMaxSize()
            .semantics { contentDescription = contentDescriptionLabel },
    ) {
        val anchorY = size.height * 0.85f
        val flameSize = minOf(size.width, size.height) * 0.96f
        drawSmoothFlame(
            anchorX = size.width / 2f,
            anchorY = anchorY,
            flameSize = flameSize,
            phase = phase,
            stageId = stageId,
            heatTier = heatTier,
            flameColor = flameColor,
            accessory = accessory,
            mood = mood,
            jumpOffsetPx = jumpPx,
            showHalo = true,
            showGroundPool = true,
        )
    }
}
