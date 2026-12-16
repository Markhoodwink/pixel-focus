package ru.markkun.pixelfocus.ui.components

import android.graphics.Canvas as AndroidCanvas
import android.graphics.Paint
import android.graphics.Path as AndroidPath
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin
import kotlinx.coroutines.delay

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
    eyeLookX: Float = 0f,
    eyeLookY: Float = 0f,
    jumpOffsetPx: Float = 0f,
    showHalo: Boolean = true,
) {
    val palette = FlamePalettes.forColor(flameColor)
    val outer = Color(palette.outer)
    val mid = Color(palette.mid)
    val core = Color(palette.core)
    val u = flameSize / 32f

    val stageHeightScale = when (stageId) {
        "spark" -> 0.88f
        "ember" -> 0.94f
        "torch" -> 0.98f
        "campfire" -> 1.02f
        "keeper" -> 1.05f
        "solar_spirit" -> 1.08f
        else -> 0.94f
    }
    val heatScale = when (heatTier) {
        "hyperfocus" -> 1.10f
        "steady" -> 1.04f
        else -> 1f
    }
    val moodPulse = 1f + sin(phase * 1.8f) * 0.03f
    val bodyH = u * 20.5f * stageHeightScale * heatScale * moodPulse
    val bodyW = u * 15.5f * stageHeightScale * (if (heatTier == "hyperfocus") 1.06f else 1f)
    val hopDy = if (mood == MascotMood.CELEBRATING) -kotlin.math.abs(sin(phase * 3f)) * 3.0f * u else 0f
    val shiverDx = if (mood == MascotMood.SHIVERING) sin(phase * 14f) * 1.1f * u else 0f

    val bx = anchorX + shiverDx
    val by = anchorY + hopDy + jumpOffsetPx
    val topY = by - bodyH
    val swayTip = sin(phase * 1.4f) * 1.4f * u

    // Soft radial halo
    if (showHalo) {
        val haloR = max(bodyW, bodyH) * 0.95f
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(outer.copy(alpha = 0.34f), Color.Transparent),
                center = Offset(bx, by - bodyH * 0.45f),
                radius = haloR,
            ),
            radius = haloR,
            center = Offset(bx, by - bodyH * 0.45f),
        )
    }

    // Campfire logs for campfire/keeper/solar_spirit
    if (stageId in setOf("campfire", "keeper", "solar_spirit")) {
        drawLine(
            color = Color(0xFF5D3A24),
            start = Offset(bx - bodyW * 0.46f, by + 1.1f * u),
            end = Offset(bx + bodyW * 0.46f, by - 0.5f * u),
            strokeWidth = 2.4f * u,
            cap = StrokeCap.Round,
        )
        drawLine(
            color = Color(0xFF422717),
            start = Offset(bx - bodyW * 0.42f, by - 0.5f * u),
            end = Offset(bx + bodyW * 0.44f, by + 1.1f * u),
            strokeWidth = 2.2f * u,
            cap = StrokeCap.Round,
        )
    }

    // Outer smooth teardrop body
    val outerPath = Path().apply {
        moveTo(bx + swayTip, topY)
        cubicTo(
            bx + bodyW * 0.34f,
            topY + bodyH * 0.24f,
            bx + bodyW * 0.56f,
            by - bodyH * 0.28f,
            bx + bodyW * 0.46f,
            by - bodyH * 0.08f,
        )
        cubicTo(
            bx + bodyW * 0.34f,
            by + bodyH * 0.08f,
            bx - bodyW * 0.34f,
            by + bodyH * 0.08f,
            bx - bodyW * 0.46f,
            by - bodyH * 0.08f,
        )
        cubicTo(
            bx - bodyW * 0.56f,
            by - bodyH * 0.28f,
            bx - bodyW * 0.34f,
            topY + bodyH * 0.24f,
            bx + swayTip,
            topY,
        )
        close()
    }
    drawPath(
        path = outerPath,
        brush = Brush.verticalGradient(
            colors = listOf(outer, mid),
            startY = topY,
            endY = by,
        ),
    )

    // Silky inner core
    val coreH = bodyH * 0.62f
    val coreW = bodyW * 0.56f
    val coreTopY = by - coreH - bodyH * 0.06f
    val corePath = Path().apply {
        moveTo(bx + swayTip * 0.45f, coreTopY)
        cubicTo(
            bx + coreW * 0.38f,
            coreTopY + coreH * 0.32f,
            bx + coreW * 0.52f,
            by - coreH * 0.22f,
            bx,
            by - bodyH * 0.06f,
        )
        cubicTo(
            bx - coreW * 0.52f,
            by - coreH * 0.22f,
            bx - coreW * 0.38f,
            coreTopY + coreH * 0.32f,
            bx + swayTip * 0.45f,
            coreTopY,
        )
        close()
    }
    drawPath(
        path = corePath,
        brush = Brush.verticalGradient(
            colors = listOf(mid, core),
            startY = coreTopY,
            endY = by,
        ),
    )

    // Glossy expressive eyes
    val eyeY = by - bodyH * 0.34f
    val eyeSpread = bodyW * 0.17f
    val eyeR = max(1.6f, 1.55f * u)
    val lx = bx - eyeSpread + eyeLookX * u * 0.6f
    val rx = bx + eyeSpread + eyeLookX * u * 0.6f
    val ly = eyeY + eyeLookY * u * 0.4f

    when (mood) {
        MascotMood.SLEEPING, MascotMood.PAUSED -> {
            drawLine(
                color = Color(0xFF1A1424),
                start = Offset(lx - eyeR, ly),
                end = Offset(lx + eyeR, ly),
                strokeWidth = 1.4f * u,
                cap = StrokeCap.Round,
            )
            drawLine(
                color = Color(0xFF1A1424),
                start = Offset(rx - eyeR, ly),
                end = Offset(rx + eyeR, ly),
                strokeWidth = 1.4f * u,
                cap = StrokeCap.Round,
            )
        }

        MascotMood.TICKLED, MascotMood.CELEBRATING -> {
            val happyStroke = Stroke(width = 1.5f * u, cap = StrokeCap.Round, join = StrokeJoin.Round)
            drawArc(
                color = Color(0xFF1A1424),
                startAngle = 195f,
                sweepAngle = 150f,
                useCenter = false,
                topLeft = Offset(lx - eyeR, ly - eyeR * 0.6f),
                size = androidx.compose.ui.geometry.Size(eyeR * 2f, eyeR * 1.4f),
                style = happyStroke,
            )
            drawArc(
                color = Color(0xFF1A1424),
                startAngle = 195f,
                sweepAngle = 150f,
                useCenter = false,
                topLeft = Offset(rx - eyeR, ly - eyeR * 0.6f),
                size = androidx.compose.ui.geometry.Size(eyeR * 2f, eyeR * 1.4f),
                style = happyStroke,
            )
        }

        else -> {
            drawCircle(color = Color(0xFF1A1424), radius = eyeR, center = Offset(lx, ly))
            drawCircle(color = Color(0xFF1A1424), radius = eyeR, center = Offset(rx, ly))
            drawCircle(
                color = Color.White,
                radius = eyeR * 0.36f,
                center = Offset(lx - eyeR * 0.32f, ly - eyeR * 0.32f),
            )
            drawCircle(
                color = Color.White,
                radius = eyeR * 0.36f,
                center = Offset(rx - eyeR * 0.32f, ly - eyeR * 0.32f),
            )
            if (mood == MascotMood.GLARING) {
                drawLine(
                    color = Color(0xFF1A1424),
                    start = Offset(lx - eyeR * 1.2f, ly - eyeR * 1.4f),
                    end = Offset(lx + eyeR * 0.9f, ly - eyeR * 0.7f),
                    strokeWidth = 1.3f * u,
                    cap = StrokeCap.Round,
                )
                drawLine(
                    color = Color(0xFF1A1424),
                    start = Offset(rx + eyeR * 1.2f, ly - eyeR * 1.4f),
                    end = Offset(rx - eyeR * 0.9f, ly - eyeR * 0.7f),
                    strokeWidth = 1.3f * u,
                    cap = StrokeCap.Round,
                )
            }
        }
    }

    // Smooth vector accessories
    when (accessory) {
        "scarf" -> {
            val scarfY = by - bodyH * 0.14f
            drawLine(
                color = Color(0xFFE63946),
                start = Offset(bx - bodyW * 0.36f, scarfY),
                end = Offset(bx + bodyW * 0.36f, scarfY),
                strokeWidth = 2.6f * u,
                cap = StrokeCap.Round,
            )
            drawLine(
                color = Color(0xFFB91C1C),
                start = Offset(bx + bodyW * 0.22f, scarfY),
                end = Offset(bx + bodyW * 0.30f, scarfY + 3.4f * u),
                strokeWidth = 2.2f * u,
                cap = StrokeCap.Round,
            )
        }
        "glasses" -> {
            val gStroke = Stroke(width = 1.1f * u)
            drawCircle(color = Color(0xFF1E293B), radius = eyeR * 1.55f, center = Offset(lx, ly), style = gStroke)
            drawCircle(color = Color(0xFF1E293B), radius = eyeR * 1.55f, center = Offset(rx, ly), style = gStroke)
            drawLine(
                color = Color(0xFF1E293B),
                start = Offset(lx + eyeR * 1.55f, ly),
                end = Offset(rx - eyeR * 1.55f, ly),
                strokeWidth = 1.0f * u,
            )
        }
        "headphones" -> {
            drawArc(
                color = Color(0xFF334155),
                startAngle = 195f,
                sweepAngle = 150f,
                useCenter = false,
                topLeft = Offset(bx - bodyW * 0.44f, eyeY - bodyH * 0.32f),
                size = androidx.compose.ui.geometry.Size(bodyW * 0.88f, bodyH * 0.56f),
                style = Stroke(width = 1.6f * u, cap = StrokeCap.Round),
            )
            drawCircle(color = Color(0xFF0EA5E9), radius = 1.9f * u, center = Offset(bx - bodyW * 0.42f, eyeY))
            drawCircle(color = Color(0xFF0EA5E9), radius = 1.9f * u, center = Offset(bx + bodyW * 0.42f, eyeY))
        }
        "helmet" -> {
            val helmY = by - bodyH * 0.55f
            drawArc(
                color = Color(0xFF475569),
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(bx - bodyW * 0.40f, helmY - bodyH * 0.22f),
                size = androidx.compose.ui.geometry.Size(bodyW * 0.80f, bodyH * 0.44f),
            )
            drawLine(
                color = Color(0xFFF59E0B),
                start = Offset(bx - bodyW * 0.42f, helmY),
                end = Offset(bx + bodyW * 0.42f, helmY),
                strokeWidth = 1.5f * u,
                cap = StrokeCap.Round,
            )
        }
        "crown" -> {
            val crownBaseY = topY + 2.8f * u
            val cw = bodyW * 0.46f
            val crownPath = Path().apply {
                moveTo(bx - cw / 2f, crownBaseY)
                lineTo(bx - cw / 2f, crownBaseY - 3.6f * u)
                lineTo(bx - cw * 0.18f, crownBaseY - 1.6f * u)
                lineTo(bx, crownBaseY - 4.4f * u)
                lineTo(bx + cw * 0.18f, crownBaseY - 1.6f * u)
                lineTo(bx + cw / 2f, crownBaseY - 3.6f * u)
                lineTo(bx + cw / 2f, crownBaseY)
                close()
            }
            drawPath(path = crownPath, color = Color(0xFFFBBF24))
        }
    }

    // Floating sparks
    for (i in 0..2) {
        val spPhase = (phase * 0.7f + i * 2.1f) % (2f * PI.toFloat())
        val rise = (spPhase / (2f * PI.toFloat())) * bodyH * 0.35f
        val sx = bx + sin(phase * 1.3f + i * 2.4f) * bodyW * 0.42f
        val sy = topY - 1.5f * u - rise
        val alpha = (1f - rise / (bodyH * 0.35f)).coerceIn(0f, 0.85f)
        drawCircle(
            color = core.copy(alpha = alpha),
            radius = max(1f, 0.85f * u),
            center = Offset(sx, sy),
        )
    }
}

fun drawSmoothFlameOnAndroidCanvas(
    canvas: AndroidCanvas,
    anchorX: Float,
    anchorY: Float,
    flameSize: Float,
    phase: Float,
    stageId: String,
    heatTier: String,
    flameColor: String,
    accessory: String,
    mood: MascotMood,
) {
    val palette = FlamePalettes.forColor(flameColor)
    val u = flameSize / 32f
    val bodyH = u * 20.5f * (if (heatTier == "hyperfocus") 1.08f else 1f) * (1f + sin(phase * 1.8f) * 0.03f)
    val bodyW = u * 15.5f
    val topY = anchorY - bodyH
    val swayTip = sin(phase * 1.4f) * 1.3f * u

    val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        shader = RadialGradient(
            anchorX,
            anchorY - bodyH * 0.45f,
            max(1f, max(bodyW, bodyH) * 0.95f),
            intArrayOf(palette.glowMid, 0x00000000),
            floatArrayOf(0f, 1f),
            Shader.TileMode.CLAMP,
        )
    }
    canvas.drawCircle(anchorX, anchorY - bodyH * 0.45f, max(bodyW, bodyH) * 0.95f, haloPaint)

    val outerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = palette.outer
        style = Paint.Style.FILL
    }
    val outerPath = AndroidPath().apply {
        moveTo(anchorX + swayTip, topY)
        cubicTo(
            anchorX + bodyW * 0.34f,
            topY + bodyH * 0.24f,
            anchorX + bodyW * 0.56f,
            anchorY - bodyH * 0.28f,
            anchorX + bodyW * 0.46f,
            anchorY - bodyH * 0.08f,
        )
        cubicTo(
            anchorX + bodyW * 0.34f,
            anchorY + bodyH * 0.08f,
            anchorX - bodyW * 0.34f,
            anchorY + bodyH * 0.08f,
            anchorX - bodyW * 0.46f,
            anchorY - bodyH * 0.08f,
        )
        cubicTo(
            anchorX - bodyW * 0.56f,
            anchorY - bodyH * 0.28f,
            anchorX - bodyW * 0.34f,
            topY + bodyH * 0.24f,
            anchorX + swayTip,
            topY,
        )
        close()
    }
    canvas.drawPath(outerPath, outerPaint)

    val coreH = bodyH * 0.62f
    val coreW = bodyW * 0.56f
    val coreTopY = anchorY - coreH - bodyH * 0.06f
    val corePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = palette.core
        style = Paint.Style.FILL
    }
    val corePath = AndroidPath().apply {
        moveTo(anchorX + swayTip * 0.4f, coreTopY)
        cubicTo(
            anchorX + coreW * 0.38f,
            coreTopY + coreH * 0.32f,
            anchorX + coreW * 0.52f,
            anchorY - coreH * 0.22f,
            anchorX,
            anchorY - bodyH * 0.06f,
        )
        cubicTo(
            anchorX - coreW * 0.52f,
            anchorY - coreH * 0.22f,
            anchorX - coreW * 0.38f,
            coreTopY + coreH * 0.32f,
            anchorX + swayTip * 0.4f,
            coreTopY,
        )
        close()
    }
    canvas.drawPath(corePath, corePaint)

    val eyeY = anchorY - bodyH * 0.34f
    val eyeSpread = bodyW * 0.17f
    val eyeR = max(2f, 1.55f * u)
    val eyePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0xFF1A1424.toInt()
        style = Paint.Style.FILL
    }
    val glossPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0xFFFFFFFF.toInt()
        style = Paint.Style.FILL
    }
    val lx = anchorX - eyeSpread
    val rx = anchorX + eyeSpread
    canvas.drawCircle(lx, eyeY, eyeR, eyePaint)
    canvas.drawCircle(rx, eyeY, eyeR, eyePaint)
    canvas.drawCircle(lx - eyeR * 0.3f, eyeY - eyeR * 0.3f, eyeR * 0.35f, glossPaint)
    canvas.drawCircle(rx - eyeR * 0.3f, eyeY - eyeR * 0.3f, eyeR * 0.35f, glossPaint)

    if (mood == MascotMood.GLARING) {
        val browPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = 0xFF1A1424.toInt()
            strokeWidth = max(2f, 1.4f * u)
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawLine(lx - eyeR * 1.2f, eyeY - eyeR * 1.4f, lx + eyeR * 0.9f, eyeY - eyeR * 0.7f, browPaint)
        canvas.drawLine(rx + eyeR * 1.2f, eyeY - eyeR * 1.4f, rx - eyeR * 0.9f, eyeY - eyeR * 0.7f, browPaint)
    }

    if (accessory == "crown") {
        val crownPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFFBBF24.toInt() }
        val cb = topY + 2.8f * u
        val cw = bodyW * 0.44f
        val p = AndroidPath().apply {
            moveTo(anchorX - cw / 2f, cb)
            lineTo(anchorX - cw / 2f, cb - 3.5f * u)
            lineTo(anchorX, cb - 4.3f * u)
            lineTo(anchorX + cw / 2f, cb - 3.5f * u)
            lineTo(anchorX + cw / 2f, cb)
            close()
        }
        canvas.drawPath(p, crownPaint)
    } else if (accessory == "glasses") {
        val gp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = 0xFF1E293B.toInt()
            style = Paint.Style.STROKE
            strokeWidth = max(1.5f, 1.1f * u)
        }
        canvas.drawOval(RectF(lx - eyeR * 1.5f, eyeY - eyeR * 1.5f, lx + eyeR * 1.5f, eyeY + eyeR * 1.5f), gp)
        canvas.drawOval(RectF(rx - eyeR * 1.5f, eyeY - eyeR * 1.5f, rx + eyeR * 1.5f, eyeY + eyeR * 1.5f), gp)
        canvas.drawLine(lx + eyeR * 1.5f, eyeY, rx - eyeR * 1.5f, eyeY, gp)
    }
    // Keep stageId referenced cleanly for future stage-specific flourishes
    if (stageId == "solar_spirit") {
        val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = palette.core
            alpha = 90
            style = Paint.Style.STROKE
            strokeWidth = max(1.5f, 0.9f * u)
        }
        canvas.drawCircle(anchorX, anchorY - bodyH * 0.45f, bodyW * 0.65f, ringPaint)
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
        val anchorY = size.height * 0.80f
        val flameSize = minOf(size.width * 0.72f, size.height * 0.58f)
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
        )
    }
}
