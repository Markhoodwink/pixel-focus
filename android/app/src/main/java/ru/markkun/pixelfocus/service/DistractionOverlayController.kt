package ru.markkun.pixelfocus.service

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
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
import ru.markkun.pixelfocus.R
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.SyncedSettings
import ru.markkun.pixelfocus.ui.theme.resolvePixelColors

class DistractionOverlayController(private val context: Context) {
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var rootView: View? = null
    private var timerTextView: TextView? = null
    private var currentPackage: String? = null

    fun isShowing(): Boolean = rootView != null

    fun currentPackageName(): String? = currentPackage

    fun show(
        packageName: String,
        appLabel: String,
        session: ActiveSession,
        settings: SyncedSettings,
        onAction: (action: String) -> Unit,
    ) {
        if (rootView != null && currentPackage == packageName) {
            updateTimer(session)
            return
        }
        dismiss()

        val palette = resolvePixelColors(settings.themeId, settings.colorScheme)
        val pixelifyBold = ResourcesCompat.getFont(context, R.font.pixelify_sans_bold) ?: Typeface.DEFAULT_BOLD
        val pixelifyMedium = ResourcesCompat.getFont(context, R.font.pixelify_sans_medium) ?: Typeface.DEFAULT
        val pressStart = ResourcesCompat.getFont(context, R.font.press_start_2p_regular) ?: Typeface.MONOSPACE

        val veilBgColor = when {
            !palette.isDark -> Color.argb(204, 241, 250, 238)
            palette.themeId == "tropical-forest" -> Color.argb(209, 40, 54, 24)
            else -> Color.argb(209, 29, 53, 87)
        }
        val hatchColor = if (palette.isDark) Color.argb(18, 241, 250, 238) else Color.argb(18, 29, 53, 87)

        val backdrop = FrostedHatchView(context, veilBgColor, hatchColor).apply {
            isClickable = true
            isFocusable = true
        }

        val density = context.resources.displayMetrics.density
        fun dp(v: Int): Int = (v * density).toInt()

        val cardContainer = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            background = pixelBoxDrawable(
                fillColor = palette.surface.toArgb(),
                borderColor = palette.border.toArgb(),
                shadowColor = palette.shadow.toArgb(),
                borderWidthPx = dp(2),
                shadowOffsetPx = dp(4),
            )
            setPadding(dp(2), dp(2), dp(6), dp(6))
        }

        // Заголовок шторки
        val headerRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(palette.headerBg.toArgb())
            setPadding(dp(14), dp(10), dp(14), dp(10))
        }
        val titleBadge = TextView(context).apply {
            text = "Анти-отвлечение"
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            setTextColor(Color.WHITE)
            setBackgroundColor(palette.warning.toArgb())
            setPadding(dp(8), dp(4), dp(8), dp(4))
        }
        val appBadge = TextView(context).apply {
            text = appLabel
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            setTextColor(palette.secondaryText.toArgb())
            setBackgroundColor(palette.secondary.toArgb())
            setPadding(dp(8), dp(4), dp(8), dp(4))
        }
        headerRow.addView(titleBadge)
        headerRow.addView(View(context), LinearLayout.LayoutParams(0, 1, 1f))
        headerRow.addView(appBadge)
        cardContainer.addView(headerRow)

        val body = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(16))
        }

        // Режим и живой таймер
        val modeRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = GradientDrawable().apply {
                setColor(palette.bgAlt.toArgb())
                setStroke(dp(2), palette.border.toArgb())
            }
            setPadding(dp(12), dp(10), dp(12), dp(10))
        }
        val modeNameText = TextView(context).apply {
            text = session.modeName
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            setTextColor(palette.text.toArgb())
        }
        val timerView = TextView(context).apply {
            text = formatSessionClock(session)
            typeface = pressStart
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            setTextColor(palette.text.toArgb())
        }
        timerTextView = timerView
        modeRow.addView(modeNameText, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        modeRow.addView(timerView)
        body.addView(modeRow)

        val headline = TextView(context).apply {
            text = "Эй! Идёт режим «${session.modeName}» — ты сейчас лезешь в $appLabel"
            typeface = pixelifyBold
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 19f)
            setTextColor(palette.text.toArgb())
            setPadding(0, dp(14), 0, dp(6))
        }
        body.addView(headline)

        val hint = TextView(context).apply {
            text = "Вернитесь к работе, чтобы не потерять чистую серию фокуса."
            typeface = pixelifyMedium
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setTextColor(palette.textMuted.toArgb())
            setPadding(0, 0, 0, dp(14))
        }
        body.addView(hint)

        fun createActionButton(label: String, bgColor: Int, fgColor: Int, action: String): Button =
            Button(context).apply {
                text = label
                isAllCaps = false
                typeface = pixelifyBold
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
                setTextColor(fgColor)
                minHeight = dp(50)
                background = pixelBoxDrawable(
                    fillColor = bgColor,
                    borderColor = palette.border.toArgb(),
                    shadowColor = palette.shadow.toArgb(),
                    borderWidthPx = dp(2),
                    shadowOffsetPx = dp(2),
                )
                setOnClickListener { onAction(action) }
            }

        val btnReturn = createActionButton(
            "Вернуться к делу",
            palette.accent.toArgb(),
            palette.accentText.toArgb(),
            "resisted",
        )
        val btnSnooze = createActionButton(
            "Ещё ${settings.snoozeMinutes} мин",
            palette.secondary.toArgb(),
            palette.secondaryText.toArgb(),
            "snoozed",
        )
        val btnBreak = createActionButton(
            "Завершить фокус",
            palette.danger.toArgb(),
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

    private class FrostedHatchView(
        context: Context,
        private val bgColor: Int,
        hatchColor: Int,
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
