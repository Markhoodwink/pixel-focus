package ru.markkun.pixelfocus.service

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.compose.ui.graphics.toArgb
import androidx.core.content.res.ResourcesCompat
import kotlin.math.abs
import kotlin.math.max
import ru.markkun.pixelfocus.R
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.MascotDialogues
import ru.markkun.pixelfocus.data.MascotState
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.SyncedSettings
import ru.markkun.pixelfocus.ui.components.FlamePalettes
import ru.markkun.pixelfocus.ui.components.MascotMood
import ru.markkun.pixelfocus.ui.components.drawPixelFlameOnAndroidCanvas
import ru.markkun.pixelfocus.ui.components.drawSmoothFlameOnAndroidCanvas
import ru.markkun.pixelfocus.ui.theme.resolveGlassColors
import ru.markkun.pixelfocus.ui.theme.resolvePixelColors

class DistractionOverlayController(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var rootView: View? = null
    private var timerTextView: TextView? = null
    private var stopFlameAnimation: (() -> Unit)? = null
    private var currentPackage: String? = null

    fun isShowing(): Boolean = rootView != null

    fun currentPackageName(): String? = currentPackage

    fun show(
        packageName: String,
        appLabel: String,
        session: ActiveSession,
        settings: SyncedSettings,
        mascot: MascotState = MascotState(),
        stageId: String = "spark",
        heatTier: String = "warmup",
        onAction: (action: String) -> Unit,
    ) {
        if (rootView != null && currentPackage == packageName) {
            updateTimer(session)
            return
        }
        dismiss()

        val isGlass = settings.interfaceStyle != "pixel"
        val palette = resolvePixelColors(settings.themeId, settings.colorScheme)
        val glass = resolveGlassColors(settings.themeId, settings.colorScheme)
        val pixelifyBold = if (isGlass) Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD) else (ResourcesCompat.getFont(context, R.font.pixelify_sans_bold) ?: Typeface.DEFAULT_BOLD)
        val pixelifyMedium = if (isGlass) Typeface.SANS_SERIF else (ResourcesCompat.getFont(context, R.font.pixelify_sans_medium) ?: Typeface.DEFAULT)
        val pressStart = if (isGlass) Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD) else (ResourcesCompat.getFont(context, R.font.press_start_2p_regular) ?: Typeface.MONOSPACE)

        val veilBgColor = if (isGlass) {
            glass.overlayScrim.toArgb()
        } else {
            when {
                !palette.isDark -> Color.argb(204, 241, 250, 238)
                palette.themeId == "tropical-forest" -> Color.argb(209, 40, 54, 24)
                palette.themeId == "midnight-aurora" -> Color.argb(214, 9, 13, 31)
                else -> Color.argb(209, 29, 53, 87)
            }
        }
        val hatchColor = if (isGlass) {
            Color.TRANSPARENT
        } else if (palette.isDark) {
            Color.argb(18, 241, 250, 238)
        } else {
            Color.argb(18, 29, 53, 87)
        }

        val backdrop = FrostedHatchView(context, veilBgColor, hatchColor).apply {
            isClickable = true
            isFocusable = true
        }

        val density = context.resources.displayMetrics.density
        fun dp(v: Int): Int = (v * density).toInt()

        val cardFillColor = if (isGlass) glass.panelActiveTop.toArgb() else palette.surface.toArgb()
        val cardAltColor = if (isGlass) glass.insetBg.toArgb() else palette.bgAlt.toArgb()
        val cardBorderColor = if (isGlass) glass.activeBorder.toArgb() else palette.border.toArgb()
        val primaryTextColor = if (isGlass) glass.text.toArgb() else palette.text.toArgb()
        val mutedTextColor = if (isGlass) glass.textMuted.toArgb() else palette.textMuted.toArgb()
        val accentColor = if (isGlass) glass.accent.toArgb() else palette.accent.toArgb()
        val accentTextColor = if (isGlass) glass.accentText.toArgb() else palette.accentText.toArgb()
        val secondaryColor = if (isGlass) glass.secondary.toArgb() else palette.secondary.toArgb()
        val dangerColor = if (isGlass) glass.danger.toArgb() else palette.danger.toArgb()

        val cardContainer = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            if (isGlass) {
                background = GradientDrawable().apply {
                    setColor(cardFillColor)
                    cornerRadius = dp(24).toFloat()
                    setStroke(dp(1), cardBorderColor)
                }
            } else {
                background = pixelBoxDrawable(
                    fillColor = palette.surface.toArgb(),
                    borderColor = palette.border.toArgb(),
                    shadowColor = palette.shadow.toArgb(),
                    borderWidthPx = dp(2),
                    shadowOffsetPx = dp(4),
                )
                setPadding(dp(2), dp(2), dp(6), dp(6))
            }
        }

        // Заголовок шторки
        val headerRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            if (!isGlass) {
                setBackgroundColor(palette.headerBg.toArgb())
            }
            setPadding(dp(16), dp(12), dp(16), dp(10))
        }
        val titleBadge = TextView(context).apply {
            text = "Анти-отвлечение"
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                setColor(if (isGlass) glass.warning.toArgb() else palette.warning.toArgb())
                if (isGlass) cornerRadius = dp(999).toFloat()
            }
            setPadding(dp(10), dp(4), dp(10), dp(4))
        }
        val appBadge = TextView(context).apply {
            text = appLabel
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setTextColor(if (isGlass) glass.text.toArgb() else palette.secondaryText.toArgb())
            background = GradientDrawable().apply {
                setColor(if (isGlass) glass.insetBg.toArgb() else palette.secondary.toArgb())
                if (isGlass) {
                    cornerRadius = dp(999).toFloat()
                    setStroke(dp(1), glass.borderBottom.toArgb())
                }
            }
            setPadding(dp(10), dp(4), dp(10), dp(4))
        }
        headerRow.addView(titleBadge)
        headerRow.addView(View(context), LinearLayout.LayoutParams(0, 1, 1f))
        headerRow.addView(appBadge)
        cardContainer.addView(headerRow)

        val body = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(10), dp(16), dp(16))
        }

        // Режим и живой таймер
        val modeRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = GradientDrawable().apply {
                setColor(cardAltColor)
                setStroke(dp(if (isGlass) 1 else 2), if (isGlass) glass.borderBottom.toArgb() else palette.border.toArgb())
                if (isGlass) cornerRadius = dp(16).toFloat()
            }
            setPadding(dp(14), dp(10), dp(14), dp(10))
        }
        val modeNameText = TextView(context).apply {
            text = session.modeName
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            setTextColor(primaryTextColor)
        }
        val timerView = TextView(context).apply {
            text = formatSessionClock(session)
            typeface = pressStart
            setTextSize(TypedValue.COMPLEX_UNIT_SP, if (isGlass) 16f else 14f)
            setTextColor(primaryTextColor)
        }
        timerTextView = timerView
        modeRow.addView(modeNameText, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        modeRow.addView(timerView)
        body.addView(modeRow)

        body.addView(View(context), LinearLayout.LayoutParams(1, dp(10)))

        // Хмурый светящийся Огонёк и дерзкая реплика
        val mascotRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = GradientDrawable().apply {
                setColor(cardAltColor)
                setStroke(dp(if (isGlass) 1 else 2), cardBorderColor)
                if (isGlass) cornerRadius = dp(18).toFloat()
            }
            setPadding(dp(12), dp(10), dp(12), dp(10))
        }

        val flameFrame = FrameLayout(context).apply {
            background = GradientDrawable().apply {
                setColor(if (isGlass) glass.portraitBase.toArgb() else Color.parseColor("#181424"))
                if (isGlass) {
                    shape = GradientDrawable.OVAL
                    setStroke(dp(1), cardBorderColor)
                } else {
                    setStroke(dp(2), palette.border.toArgb())
                }
            }
            setPadding(dp(2), dp(2), dp(2), dp(2))
        }
        val flameSizePx = dp(96)
        if (isGlass) {
            val smoothOverlay = SmoothFlameOverlayView(
                context = context,
                stageId = stageId,
                heatTier = heatTier,
                flameColor = mascot.flameColor,
                accessory = mascot.accessory,
                portraitBaseColor = glass.portraitBase.toArgb(),
            )
            stopFlameAnimation = { smoothOverlay.stopAnimation() }
            flameFrame.addView(smoothOverlay, FrameLayout.LayoutParams(flameSizePx, flameSizePx))
        } else {
            val mascotCanvasView = PixelFlameOverlayView(
                context = context,
                stageId = stageId,
                heatTier = heatTier,
                flameColor = mascot.flameColor,
                accessory = mascot.accessory,
            )
            stopFlameAnimation = { mascotCanvasView.stopAnimation() }
            flameFrame.addView(mascotCanvasView, FrameLayout.LayoutParams(flameSizePx, flameSizePx))
        }

        val speechCol = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12), 0, 0, 0)
        }
        val mascotTitle = TextView(context).apply {
            text = "${mascot.name} ворчит:"
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setTextColor(accentColor)
        }
        val seed = abs("${session.id}:$packageName:${session.resistedDistractions}".hashCode())
        val sarcasticLine = MascotDialogues.pickDistractionDialogue(
            targetLabel = appLabel,
            processName = packageName,
            windowTitle = appLabel,
            seed = seed,
        )
        val mascotSpeech = TextView(context).apply {
            text = sarcasticLine
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setTextColor(primaryTextColor)
            setPadding(0, dp(3), 0, 0)
        }
        speechCol.addView(mascotTitle)
        speechCol.addView(mascotSpeech)

        mascotRow.addView(flameFrame)
        mascotRow.addView(speechCol, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        body.addView(mascotRow)

        val headline = TextView(context).apply {
            text = "Идёт режим «${session.modeName}» — отвлечение: $appLabel"
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            setTextColor(primaryTextColor)
            setPadding(0, dp(12), 0, dp(4))
        }
        body.addView(headline)

        val hint = TextView(context).apply {
            text = "Вернитесь к работе, чтобы не потерять чистую серию фокуса."
            typeface = pixelifyMedium
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setTextColor(mutedTextColor)
            setPadding(0, 0, 0, dp(12))
        }
        body.addView(hint)

        fun createActionButton(label: String, bgColor: Int, fgColor: Int, action: String): Button =
            Button(context).apply {
                text = label
                isAllCaps = false
                typeface = pixelifyBold
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
                setTextColor(fgColor)
                minHeight = dp(48)
                background = if (isGlass) {
                    GradientDrawable().apply {
                        setColor(bgColor)
                        cornerRadius = dp(14).toFloat()
                        setStroke(dp(1), glass.borderTop.toArgb())
                    }
                } else {
                    pixelBoxDrawable(
                        fillColor = bgColor,
                        borderColor = palette.border.toArgb(),
                        shadowColor = palette.shadow.toArgb(),
                        borderWidthPx = dp(2),
                        shadowOffsetPx = dp(2),
                    )
                }
                setOnClickListener { onAction(action) }
            }

        val btnReturn = createActionButton(
            "Вернуться к делу",
            accentColor,
            accentTextColor,
            "resisted",
        )
        val btnSnooze = createActionButton(
            "Ещё ${settings.snoozeMinutes} мин",
            if (isGlass) glass.insetBg.toArgb() else secondaryColor,
            if (isGlass) primaryTextColor else palette.secondaryText.toArgb(),
            "snoozed",
        )
        val btnBreak = createActionButton(
            "Завершить фокус",
            dangerColor,
            Color.WHITE,
            "broken",
        )

        body.addView(btnReturn, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
        body.addView(View(context), LinearLayout.LayoutParams(1, dp(8)))
        body.addView(btnSnooze, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
        body.addView(View(context), LinearLayout.LayoutParams(1, dp(8)))
        body.addView(btnBreak, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))

        cardContainer.addView(body)

        val cardParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER,
        ).apply {
            val margin = dp(20)
            setMargins(margin, margin, margin, margin)
        }
        backdrop.addView(cardContainer, cardParams)

        val layoutParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT,
        ).apply {
            gravity = Gravity.TOP or Gravity.START
        }

        runCatching {
            windowManager.addView(backdrop, layoutParams)
            rootView = backdrop
            currentPackage = packageName
        }
    }

    fun updateTimer(session: ActiveSession) {
        timerTextView?.text = formatSessionClock(session)
    }

    fun dismiss() {
        stopFlameAnimation?.invoke()
        stopFlameAnimation = null
        val view = rootView
        rootView = null
        timerTextView = null
        currentPackage = null
        if (view != null) {
            runCatching { windowManager.removeView(view) }
        }
    }

    private fun formatSessionClock(session: ActiveSession): String {
        val sec = if (session.timerKind == "timer") {
            StateReducer.computeRemainingSec(session) ?: 0
        } else {
            StateReducer.computeActiveElapsedSec(session)
        }
        return Formatters.formatClock(sec)
    }

    private fun pixelBoxDrawable(
        fillColor: Int,
        borderColor: Int,
        shadowColor: Int,
        borderWidthPx: Int,
        shadowOffsetPx: Int,
    ): LayerDrawable {
        val shadow = GradientDrawable().apply { setColor(shadowColor) }
        val face = GradientDrawable().apply {
            setColor(fillColor)
            setStroke(borderWidthPx, borderColor)
        }
        return LayerDrawable(arrayOf(shadow, face)).apply {
            setLayerInset(0, shadowOffsetPx, shadowOffsetPx, 0, 0)
            setLayerInset(1, 0, 0, shadowOffsetPx, shadowOffsetPx)
        }
    }

    private class PixelFlameOverlayView(
        context: Context,
        private val stageId: String,
        private val heatTier: String,
        private val flameColor: String,
        private val accessory: String,
    ) : View(context) {
        private val pixelPaint = Paint().apply {
            isAntiAlias = false
            style = Paint.Style.FILL
        }
        private val bgPaint = Paint().apply {
            isAntiAlias = true
            style = Paint.Style.FILL
        }
        private var tick = 0
        private var running = false
        private val frameRunnable = object : Runnable {
            override fun run() {
                if (!running) return
                tick += 1
                invalidate()
                postDelayed(this, 84L)
            }
        }

        override fun onAttachedToWindow() {
            super.onAttachedToWindow()
            running = true
            removeCallbacks(frameRunnable)
            postDelayed(frameRunnable, 84L)
        }

        override fun onDetachedFromWindow() {
            stopAnimation()
            super.onDetachedFromWindow()
        }

        fun stopAnimation() {
            running = false
            removeCallbacks(frameRunnable)
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return

            val tint = FlamePalettes.forColor(flameColor).showcaseTint
            bgPaint.shader = RadialGradient(
                w / 2f,
                h * 0.56f,
                max(1f, w * 0.55f),
                intArrayOf(tint, Color.parseColor("#181424")),
                floatArrayOf(0f, 1f),
                Shader.TileMode.CLAMP,
            )
            canvas.drawRect(0f, 0f, w, h, bgPaint)

            val scale = max(1f, minOf(w, h) / 28f)
            drawPixelFlameOnAndroidCanvas(
                canvas = canvas,
                paint = pixelPaint,
                anchorX = w / 2f,
                anchorY = h - max(4f, scale * 2.5f),
                scale = scale,
                tick = tick,
                stageId = stageId,
                heatTier = heatTier,
                flameColor = flameColor,
                accessory = accessory,
                mood = MascotMood.GLARING,
            )
        }
    }

    private class SmoothFlameOverlayView(
        context: Context,
        private val stageId: String,
        private val heatTier: String,
        private val flameColor: String,
        private val accessory: String,
        private val portraitBaseColor: Int,
    ) : View(context) {
        private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
        private var phase = 0f
        private var running = false
        private val frameRunnable = object : Runnable {
            override fun run() {
                if (!running) return
                phase += 0.15f
                invalidate()
                postDelayed(this, 56L)
            }
        }

        override fun onAttachedToWindow() {
            super.onAttachedToWindow()
            running = true
            removeCallbacks(frameRunnable)
            postDelayed(frameRunnable, 56L)
        }

        override fun onDetachedFromWindow() {
            stopAnimation()
            super.onDetachedFromWindow()
        }

        fun stopAnimation() {
            running = false
            removeCallbacks(frameRunnable)
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return

            val tint = FlamePalettes.forColor(flameColor).showcaseTint
            bgPaint.shader = RadialGradient(
                w / 2f,
                h * 0.56f,
                max(1f, w * 0.52f),
                intArrayOf(tint, 0xFF1A1530.toInt(), portraitBaseColor),
                floatArrayOf(0f, 0.65f, 1f),
                Shader.TileMode.CLAMP,
            )
            canvas.drawCircle(w / 2f, h / 2f, minOf(w, h) / 2f, bgPaint)

            drawSmoothFlameOnAndroidCanvas(
                canvas = canvas,
                anchorX = w / 2f,
                anchorY = h * 0.85f,
                flameSize = minOf(w, h) * 0.96f,
                phase = phase,
                stageId = stageId,
                heatTier = heatTier,
                flameColor = flameColor,
                accessory = accessory,
                mood = MascotMood.GLARING,
            )
        }
    }

    private class FrostedHatchView(
        context: Context,
        private val bgColor: Int,
        private val hatchColor: Int,
    ) : FrameLayout(context) {
        private val hatchPaint = Paint().apply {
            color = hatchColor
            strokeWidth = 3f
            isAntiAlias = false
        }

        init {
            setWillNotDraw(false)
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            canvas.drawColor(bgColor)
            if (hatchColor == Color.TRANSPARENT) return
            val step = 18f
            val w = width.toFloat()
            val h = height.toFloat()
            var x = -h
            while (x < w + h) {
                canvas.drawLine(x, 0f, x + h, h, hatchPaint)
                x += step
            }
        }
    }
}
