package ru.markkun.pixelfocus.ui.components

import android.graphics.Canvas as AndroidCanvas
import android.graphics.Paint
import android.graphics.Path as AndroidPath
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

private fun buildAndroidFlamePath(
    cx: Float,
    baseY: Float,
    halfW: Float,
    height: Float,
    tipSwayX: Float,
    lickL: Float,
    lickR: Float,
): AndroidPath {
    val tipX = cx + tipSwayX
    val tipY = baseY - height
    return AndroidPath().apply {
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
    val spec = SMOOTH_STAGE_SPECS[stageId] ?: SMOOTH_STAGE_SPECS.getValue("spark")
    val u = flameSize / 32f
    val tierScale = if (heatTier == "hyperfocus") 1.12f else if (heatTier == "steady") 1.05f else 1f
    val baseLift = if (spec.hasLogs || spec.hasTorchBase) -u * 2.4f else 0f
    val baseY = anchorY + baseLift
    val halfW = u * 9.5f * spec.widthRatio * tierScale
    val bodyH = u * 21.5f * spec.heightRatio * tierScale * (1f + sin(phase * 1.8f) * 0.03f)
    val tipSway = sin(phase * 1.8f) * u * 2.0f
    val lickL = max(0f, sin(phase * 2.5f)) * (if (mood == MascotMood.GLARING) 1.3f else 0.8f)
    val lickR = max(0f, cos(phase * 2.2f)) * (if (mood == MascotMood.GLARING) 1.3f else 0.8f)

    val haloR = max(1f, max(halfW * 2f, bodyH) * 0.98f)
    val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        shader = RadialGradient(
            anchorX,
            anchorY - bodyH * 0.44f,
            haloR,
            intArrayOf(palette.glowInner, palette.glowMid, 0x00000000),
            floatArrayOf(0f, 0.52f, 1f),
            Shader.TileMode.CLAMP,
        )
    }
    canvas.drawCircle(anchorX, anchorY - bodyH * 0.44f, haloR, haloPaint)

    if (spec.hasLogs) {
        val logPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = 0xFF8B4D24.toInt()
            strokeWidth = max(2f, u * 2.4f)
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawLine(anchorX - u * 10.6f, anchorY - u * 0.7f, anchorX + u * 10.6f, anchorY - u * 3.1f, logPaint)
        canvas.drawLine(anchorX + u * 10.6f, anchorY - u * 0.7f, anchorX - u * 10.6f, anchorY - u * 3.1f, logPaint)
    }

    val outerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = palette.outer
        style = Paint.Style.FILL
    }
    canvas.drawPath(buildAndroidFlamePath(anchorX, baseY, halfW, bodyH, tipSway, lickL, lickR), outerPaint)

    val midPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = palette.mid
        style = Paint.Style.FILL
    }
    canvas.drawPath(
        buildAndroidFlamePath(anchorX, baseY - u * 0.5f, halfW * 0.78f, bodyH * 0.82f, tipSway * 0.7f, lickL * 0.45f, lickR * 0.45f),
        midPaint,
    )

    val corePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = palette.core
        style = Paint.Style.FILL
    }
    canvas.drawPath(
        buildAndroidFlamePath(anchorX, baseY - u * 1.1f, halfW * 0.54f, bodyH * 0.58f, tipSway * 0.35f, 0f, 0f),
        corePaint,
    )

    val eyeY = baseY - bodyH * 0.40f
    val eyeSpread = u * 5.2f
    val lx = anchorX - eyeSpread
    val rx = anchorX + eyeSpread
    val eyePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = palette.eye
        style = Paint.Style.FILL
    }
    val glossPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0xFFFFFFFF.toInt()
        style = Paint.Style.FILL
    }

    if (mood == MascotMood.GLARING) {
        canvas.drawOval(RectF(lx - u * 2.3f, eyeY - u * 1.3f, lx + u * 2.3f, eyeY + u * 2.1f), eyePaint)
        canvas.drawOval(RectF(rx - u * 2.3f, eyeY - u * 1.3f, rx + u * 2.3f, eyeY + u * 2.1f), eyePaint)
        canvas.drawCircle(lx - u * 0.65f, eyeY - u * 0.25f, max(1.5f, u * 0.75f), glossPaint)
        canvas.drawCircle(rx - u * 0.65f, eyeY - u * 0.25f, max(1.5f, u * 0.75f), glossPaint)
        val browPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = palette.outline
            strokeWidth = max(2f, u * 1.35f)
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawLine(lx - u * 2.6f, eyeY - u * 2.6f, lx + u * 2.3f, eyeY - u * 1.1f, browPaint)
        canvas.drawLine(rx + u * 2.6f, eyeY - u * 2.6f, rx - u * 2.3f, eyeY - u * 1.1f, browPaint)
        val frownPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = palette.outline
            style = Paint.Style.STROKE
            strokeWidth = max(1.8f, u * 1.1f)
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawArc(RectF(anchorX - u * 2.3f, eyeY + u * 2.9f, anchorX + u * 2.3f, eyeY + u * 6.1f), 210f, 120f, false, frownPaint)
    } else {
        for (ex in listOf(lx, rx)) {
            canvas.drawOval(RectF(ex - u * 2.25f, eyeY - u * 2.95f, ex + u * 2.25f, eyeY + u * 2.95f), eyePaint)
            canvas.drawCircle(ex - u * 0.68f, eyeY - u * 1.05f, max(1.5f, u * 0.94f), glossPaint)
            canvas.drawCircle(ex + u * 0.72f, eyeY + u * 0.95f, max(1f, u * 0.44f), glossPaint)
        }
    }

    if (accessory == "crown") {
        val crownPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFFACC15.toInt() }
        val cb = baseY - bodyH + u * 3.2f
        val p = AndroidPath().apply {
            moveTo(anchorX - u * 6.2f, cb)
            lineTo(anchorX - u * 6.8f, cb - u * 5.2f)
            lineTo(anchorX - u * 2.8f, cb - u * 2.2f)
            lineTo(anchorX, cb - u * 6.8f)
            lineTo(anchorX + u * 2.8f, cb - u * 2.2f)
            lineTo(anchorX + u * 6.8f, cb - u * 5.2f)
            lineTo(anchorX + u * 6.2f, cb)
            close()
        }
        canvas.drawPath(p, crownPaint)
    } else if (accessory == "glasses") {
        val gp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = 0xFF0F172A.toInt()
            style = Paint.Style.STROKE
            strokeWidth = max(1.5f, u * 1.05f)
        }
        canvas.drawOval(RectF(lx - u * 3.6f, eyeY - u * 3.2f, lx + u * 3.6f, eyeY + u * 3.2f), gp)
        canvas.drawOval(RectF(rx - u * 3.6f, eyeY - u * 3.2f, rx + u * 3.6f, eyeY + u * 3.2f), gp)
        canvas.drawLine(lx + u * 3.5f, eyeY - u * 0.4f, rx - u * 3.5f, eyeY - u * 0.4f, gp)
    } else if (accessory == "scarf") {
        val sp = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFE63946.toInt() }
        val sy = baseY - u * 1.8f
        canvas.drawOval(RectF(anchorX - u * 9.5f, sy - u * 2.7f, anchorX + u * 9.5f, sy + u * 2.7f), sp)
    }
}
