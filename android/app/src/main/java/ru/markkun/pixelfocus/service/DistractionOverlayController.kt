package ru.markkun.pixelfocus.service

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.compose.ui.graphics.toArgb
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.SyncedSettings
import ru.markkun.pixelfocus.ui.theme.resolveGlassColors

/**
 * Полноэкранный системный оверлей блокировки отвлекающих приложений.
 */
class DistractionOverlayController(private val context: Context) {

    private val mainHandler = Handler(Looper.getMainLooper())
    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var overlayView: View? = null
    private var targetAppView: TextView? = null
    private var titleView: TextView? = null
    private var subtitleView: TextView? = null
    private var timerLabelView: TextView? = null
    private var timerView: TextView? = null
    private var returnButtonView: TextView? = null
    private var snoozeButtonView: TextView? = null
    private var breakButtonView: TextView? = null
    private var musicButtonView: TextView? = null
    private var actionCallback: ((String) -> Unit)? = null
    private var activePkg: String? = null
    private var activeIsMessenger: Boolean = false
    private var activeCanSnooze: Boolean = true
    private var activeCanMarkAsMusic: Boolean = false
    private var wasAttached: Boolean = false
    private var actionDispatched: Boolean = false

    fun isShowing(): Boolean = overlayView != null

    fun currentPackageName(): String? = activePkg

    fun show(
        packageName: String,
        appLabel: String,
        session: ActiveSession,
        settings: SyncedSettings,
        isMessenger: Boolean = false,
        canSnooze: Boolean = true,
        canMarkAsMusic: Boolean = false,
        onAction: (action: String) -> Unit,
    ) {
        runOnMain {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) {
                return@runOnMain
            }
            val existing = overlayView
            val modeChanged = activeIsMessenger != isMessenger ||
                activeCanSnooze != canSnooze ||
                activeCanMarkAsMusic != canMarkAsMusic
            if (existing != null && !modeChanged && (!wasAttached || existing.isAttachedToWindow)) {
                updateInPlace(packageName, appLabel, session, settings, onAction)
                return@runOnMain
            }
            if (existing != null) {
                clearState()
                runCatching { windowManager.removeViewImmediate(existing) }
            }
            createAndAttach(
                packageName = packageName,
                appLabel = appLabel,
                session = session,
                settings = settings,
                isMessenger = isMessenger,
                canSnooze = canSnooze,
                canMarkAsMusic = canMarkAsMusic,
                onAction = onAction,
            )
        }
    }

    private fun updateInPlace(
        packageName: String,
        appLabel: String,
        session: ActiveSession,
        settings: SyncedSettings,
        onAction: (action: String) -> Unit,
    ) {
        if (activePkg != packageName) {
            actionDispatched = false
        }
        activePkg = packageName
        actionCallback = onAction

        setTextIfChanged(targetAppView, appLabel)
        setTextIfChanged(titleView, formatTitle(session))
        setTextIfChanged(subtitleView, formatSubtitle(appLabel))
        setTextIfChanged(timerLabelView, formatTimerLabel(session))
        setTextIfChanged(timerView, formatSessionTime(session))
        setTextIfChanged(snoozeButtonView, formatSnoozeLabel(settings))
    }

    private fun createAndAttach(
        packageName: String,
        appLabel: String,
        session: ActiveSession,
        settings: SyncedSettings,
        isMessenger: Boolean,
        canSnooze: Boolean,
        canMarkAsMusic: Boolean,
        onAction: (action: String) -> Unit,
    ) {
        activePkg = packageName
        activeIsMessenger = isMessenger
        activeCanSnooze = canSnooze
        activeCanMarkAsMusic = canMarkAsMusic
        actionCallback = onAction
        wasAttached = false
        actionDispatched = false

        val glass = resolveGlassColors(settings.themeId, settings.colorScheme)
        val isDark = settings.colorScheme != "light"

        val scrimColor = glass.overlayScrim.toArgb()
        val bgColor = glass.bg.toArgb()
        val surfaceColor = glass.surface.toArgb()
        val surfaceRaisedColor = glass.surfaceRaised.toArgb()
        val hairlineColor = glass.hairline.toArgb()
        val hairlineStrongColor = glass.hairlineStrong.toArgb()
        val textColor = glass.text.toArgb()
        val secondaryTextColor = glass.textSecondary.toArgb()
        val mutedColor = glass.textMuted.toArgb()
        val accentColor = glass.accent.toArgb()
        val accentTextColor = glass.accentText.toArgb()
        val dangerColor = glass.danger.toArgb()
        val dangerFgColor = if (isDark) Color.parseColor("#FDA4AF") else dangerColor

        val root = FrameLayout(context).apply {
            setBackgroundColor(scrimColor)
            isClickable = true
            isFocusable = true
        }

        val card = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            val pad = dp(20)
            setPadding(pad, pad, pad, pad)
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(14f)
                setColor(surfaceColor)
                setStroke(dp(1), hairlineStrongColor)
            }
        }

        val headerRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val shieldBox = FrameLayout(context).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(8f)
                setColor(surfaceRaisedColor)
                setStroke(dp(1), hairlineColor)
            }
        }
        shieldBox.addView(
            ShieldIconView(context, accentColor),
            FrameLayout.LayoutParams(dp(16), dp(16), Gravity.CENTER),
        )
        headerRow.addView(
            shieldBox,
            LinearLayout.LayoutParams(dp(28), dp(28)).apply {
                marginEnd = dp(8)
            },
        )
        headerRow.addView(
            TextView(context).apply {
                text = "Анти-отвлечение"
                setTextColor(secondaryTextColor)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            },
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                marginEnd = dp(12)
            },
        )

        val tTargetView = TextView(context).apply {
            text = appLabel
            setTextColor(mutedColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            typeface = Typeface.SANS_SERIF
            gravity = Gravity.END
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
        }
        targetAppView = tTargetView
        headerRow.addView(
            tTargetView,
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f),
        )

        card.addView(
            headerRow,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ),
        )

        val headerDivider = View(context).apply {
            setBackgroundColor(hairlineColor)
        }
        card.addView(
            headerDivider,
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(1)).apply {
                topMargin = dp(12)
            },
        )

        val timerBox = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(16), dp(14), dp(16), dp(14))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(10f)
                setColor(bgColor)
                setStroke(dp(1), hairlineColor)
            }
        }
        val tLabelView = TextView(context).apply {
            text = formatTimerLabel(session)
            setTextColor(mutedColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        }
        timerLabelView = tLabelView
        timerBox.addView(tLabelView)
        val tView = TextView(context).apply {
            text = formatSessionTime(session)
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 34f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            fontFeatureSettings = "tnum"
            gravity = Gravity.CENTER
        }
        timerView = tView
        timerBox.addView(
            tView,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(4)
            },
        )
        card.addView(
            timerBox,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(16)
            },
        )

        val tTitleView = TextView(context).apply {
            text = formatTitle(session)
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        }
        titleView = tTitleView
        card.addView(
            tTitleView,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(16)
            },
        )

        val tSubtitleView = TextView(context).apply {
            text = formatSubtitle(appLabel)
            setTextColor(secondaryTextColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            typeface = Typeface.SANS_SERIF
        }
        subtitleView = tSubtitleView
        card.addView(
            tSubtitleView,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(6)
            },
        )

        val returnBtn = createActionButton(
            label = if (isMessenger) "Отбить (закрыть до перерыва)" else "Вернуться к делу",
            bgColor = accentColor,
            fgColor = accentTextColor,
            borderColor = accentColor,
            isBold = true,
        ) {
            dispatchAction("resisted")
        }
        returnButtonView = returnBtn
        card.addView(
            returnBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(20)
            },
        )

        if (!isMessenger || canSnooze) {
            val snoozeBtn = createActionButton(
                label = formatSnoozeLabel(settings),
                bgColor = surfaceRaisedColor,
                fgColor = textColor,
                borderColor = hairlineStrongColor,
                isBold = false,
            ) {
                dispatchAction("snoozed")
            }
            snoozeButtonView = snoozeBtn
            card.addView(
                snoozeBtn,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply {
                    topMargin = dp(8)
                },
            )
        } else {
            snoozeButtonView = null
        }

        if (canMarkAsMusic && !isMessenger) {
            val musicBtn = createActionButton(
                label = "Это фоновая музыка",
                bgColor = surfaceRaisedColor,
                fgColor = secondaryTextColor,
                borderColor = hairlineColor,
                isBold = false,
            ) {
                dispatchAction("false_positive_music")
            }
            musicButtonView = musicBtn
            card.addView(
                musicBtn,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply {
                    topMargin = dp(8)
                },
            )
        } else {
            musicButtonView = null
        }

        val breakBtn = createActionButton(
            label = if (isMessenger) "Пауза сессии" else "Завершить фокус",
            bgColor = if (isMessenger) surfaceRaisedColor else withAlpha(dangerColor, if (isDark) 0x24 else 0x14),
            fgColor = if (isMessenger) textColor else dangerFgColor,
            borderColor = if (isMessenger) hairlineStrongColor else withAlpha(dangerColor, 0x48),
            isBold = false,
        ) {
            dispatchAction(if (isMessenger) "pause_session" else "broken")
        }
        breakButtonView = breakBtn
        card.addView(
            breakBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(8)
            },
        )

        val cardParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER,
        ).apply {
            val hMargin = dp(20)
            setMargins(hMargin, dp(24), hMargin, dp(24))
        }
        root.addView(card, cardParams)

        root.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
            override fun onViewAttachedToWindow(v: View) {
                if (overlayView === v) {
                    wasAttached = true
                }
            }

            override fun onViewDetachedFromWindow(v: View) {
                if (overlayView === v) {
                    clearState()
                }
            }
        })

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            type,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
            PixelFormat.TRANSLUCENT,
        ).apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }

        runCatching {
            windowManager.addView(root, params)
            overlayView = root
        }.onFailure {
            clearState()
        }
    }

    fun updateTimer(session: ActiveSession) {
        runOnMain {
            if (overlayView == null) return@runOnMain
            setTextIfChanged(timerLabelView, formatTimerLabel(session))
            setTextIfChanged(timerView, formatSessionTime(session))
        }
    }

    fun dismiss() {
        runOnMain {
            val current = overlayView ?: return@runOnMain
            clearState()
            runCatching {
                windowManager.removeViewImmediate(current)
            }.onFailure {
                runCatching { windowManager.removeView(current) }
            }
        }
    }

    private fun dispatchAction(action: String) {
        if (actionDispatched) return
        actionDispatched = true
        actionCallback?.invoke(action)
    }

    private fun clearState() {
        overlayView = null
        targetAppView = null
        titleView = null
        subtitleView = null
        timerLabelView = null
        timerView = null
        returnButtonView = null
        snoozeButtonView = null
        breakButtonView = null
        musicButtonView = null
        actionCallback = null
        activePkg = null
        activeIsMessenger = false
        activeCanSnooze = true
        activeCanMarkAsMusic = false
        wasAttached = false
        actionDispatched = false
    }

    private fun runOnMain(block: () -> Unit) {
        if (Looper.myLooper() == Looper.getMainLooper()) {
            block()
        } else {
            mainHandler.post(block)
        }
    }

    private fun setTextIfChanged(view: TextView?, nextText: String) {
        if (view != null && view.text?.toString() != nextText) {
            view.text = nextText
        }
    }

    private fun formatTitle(session: ActiveSession): String =
        "Идёт фокус: «${session.modeName}»"

    private fun formatSubtitle(appLabel: String): String =
        "Обнаружено отвлечение: $appLabel — вернитесь к задаче."

    private fun formatTimerLabel(session: ActiveSession): String {
        val remaining = StateReducer.computePhaseRemainingSec(session)
        return if (remaining == null) "Секундомер" else "Осталось времени"
    }

    private fun formatSnoozeLabel(settings: SyncedSettings): String =
        "Ещё ${settings.snoozeMinutes} мин"

    private fun createActionButton(
        label: String,
        bgColor: Int,
        fgColor: Int,
        borderColor: Int,
        isBold: Boolean,
        onClick: () -> Unit,
    ): TextView {
        return TextView(context).apply {
            text = label
            setTextColor(fgColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            typeface = Typeface.create(
                if (isBold) "sans-serif-medium" else "sans-serif",
                if (isBold) Typeface.BOLD else Typeface.NORMAL,
            )
            gravity = Gravity.CENTER
            setPadding(dp(16), dp(12), dp(16), dp(12))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(10f)
                setColor(bgColor)
                setStroke(dp(1), borderColor)
            }
            isClickable = true
            isFocusable = true
            setOnClickListener { onClick() }
        }
    }

    private fun formatSessionTime(session: ActiveSession): String {
        val remaining = StateReducer.computePhaseRemainingSec(session)
        val sec = remaining ?: StateReducer.computeActiveElapsedSec(session)
        return Formatters.formatClock(sec)
    }

    private fun withAlpha(color: Int, alphaByte: Int): Int {
        return Color.argb(
            alphaByte.coerceIn(0, 255),
            Color.red(color),
            Color.green(color),
            Color.blue(color),
        )
    }

    private fun dp(value: Int): Int {
        return (value * context.resources.displayMetrics.density).toInt()
    }

    private fun dpF(value: Float): Float {
        return value * context.resources.displayMetrics.density
    }

    private class ShieldIconView(context: Context, color: Int) : View(context) {
        private val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = color
            style = Paint.Style.STROKE
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
        }
        private val path = Path()

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val w = width.toFloat()
            val h = height.toFloat()
            if (w <= 0f || h <= 0f) return
            strokePaint.strokeWidth = (minOf(w, h) * 0.1f).coerceAtLeast(2.2f)

            path.reset()
            path.moveTo(w * 0.50f, h * 0.10f)
            path.lineTo(w * 0.84f, h * 0.24f)
            path.lineTo(w * 0.84f, h * 0.49f)
            path.cubicTo(
                w * 0.84f,
                h * 0.72f,
                w * 0.69f,
                h * 0.85f,
                w * 0.50f,
                h * 0.91f,
            )
            path.cubicTo(
                w * 0.31f,
                h * 0.85f,
                w * 0.16f,
                h * 0.72f,
                w * 0.16f,
                h * 0.49f,
            )
            path.lineTo(w * 0.16f, h * 0.24f)
            path.close()
            canvas.drawPath(path, strokePaint)

            // Галочка внутри щита
            path.reset()
            path.moveTo(w * 0.36f, h * 0.50f)
            path.lineTo(w * 0.46f, h * 0.61f)
            path.lineTo(w * 0.66f, h * 0.39f)
            canvas.drawPath(path, strokePaint)
        }
    }
}
