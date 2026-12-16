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
import android.provider.Settings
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
 * Полноэкранный системный оверлей блокировки отвлекающих приложений (Glassmorphism).
 */
class DistractionOverlayController(private val context: Context) {

    private val windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private var overlayView: View? = null
    private var timerView: TextView? = null
    private var activePkg: String? = null

    fun isShowing(): Boolean = overlayView != null

    fun currentPackageName(): String? = activePkg

    fun show(
        packageName: String,
        appLabel: String,
        session: ActiveSession,
        settings: SyncedSettings,
        onAction: (action: String) -> Unit,
    ) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) {
            return
        }
        dismiss()
        activePkg = packageName

        val glass = resolveGlassColors(settings.themeId, settings.colorScheme)
        val isDark = settings.colorScheme != "light"

        val scrimColor = glass.overlayScrim.toArgb()
        val panelBgColor = glass.panelActiveTop.toArgb()
        val insetBgColor = glass.insetBg.toArgb()
        val borderColor = glass.activeBorder.toArgb()
        val textColor = glass.text.toArgb()
        val mutedColor = glass.textMuted.toArgb()
        val accentColor = glass.accent.toArgb()
        val accentTextColor = glass.accentText.toArgb()
        val warningColor = glass.warning.toArgb()
        val dangerColor = glass.danger.toArgb()

        val root = FrameLayout(context).apply {
            setBackgroundColor(scrimColor)
            isClickable = true
            isFocusable = true
        }

        val card = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            val padH = dp(24)
            val padV = dp(26)
            setPadding(padH, padV, padH, padV)
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(24f)
                setColor(panelBgColor)
                setStroke(dp(1), borderColor)
            }
        }

        val badgeRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(dp(12), dp(6), dp(12), dp(6))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(999f)
                setColor(withAlpha(accentColor, if (isDark) 0x2E else 0x1E))
                setStroke(dp(1), withAlpha(accentColor, 0x66))
            }
        }

        val shield = ShieldIconView(context, accentColor)
        badgeRow.addView(
            shield,
            LinearLayout.LayoutParams(dp(16), dp(16)).apply {
                marginEnd = dp(8)
            },
        )
        badgeRow.addView(
            TextView(context).apply {
                text = "ЩИТ АНТИ-ОТВЛЕЧЕНИЯ"
                setTextColor(accentColor)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                letterSpacing = 0.08f
            },
        )
        card.addView(
            badgeRow,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ),
        )

        val shieldHeroBox = FrameLayout(context).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(withAlpha(accentColor, if (isDark) 0x29 else 0x1A))
                setStroke(dp(1), withAlpha(accentColor, 0x55))
            }
        }
        shieldHeroBox.addView(
            ShieldIconView(context, accentColor),
            FrameLayout.LayoutParams(dp(34), dp(34), Gravity.CENTER),
        )
        card.addView(
            shieldHeroBox,
            LinearLayout.LayoutParams(dp(68), dp(68)).apply {
                topMargin = dp(18)
            },
        )

        val titleView = TextView(context).apply {
            text = "Идёт режим фокуса «${session.modeName}»"
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            gravity = Gravity.CENTER
        }
        card.addView(
            titleView,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(16)
            },
        )

        val subtitleView = TextView(context).apply {
            text = "Обнаружено отвлечение: $appLabel — вернитесь к задаче"
            setTextColor(mutedColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            typeface = Typeface.SANS_SERIF
            gravity = Gravity.CENTER
        }
        card.addView(
            subtitleView,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(8)
            },
        )

        val timerBox = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(20), dp(14), dp(20), dp(14))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(16f)
                setColor(insetBgColor)
                setStroke(dp(1), glass.borderBottom.toArgb())
            }
        }
        timerBox.addView(
            TextView(context).apply {
                text = if (session.timerKind == "stopwatch") "СЕКУНДОМЕР" else "ОСТАЛОСЬ ВРЕМЕНИ"
                setTextColor(mutedColor)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                letterSpacing = 0.08f
            },
        )
        val tView = TextView(context).apply {
            text = formatSessionTime(session)
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 34f)
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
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
                topMargin = dp(18)
            },
        )

        val returnBtn = createGlassButton(
            label = "Вернуться к делу",
            bgColor = accentColor,
            fgColor = accentTextColor,
            borderColor = accentColor,
        ) {
            onAction("resisted")
        }
        card.addView(
            returnBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(20)
            },
        )

        val snoozeBtn = createGlassButton(
            label = "Ещё ${settings.snoozeMinutes} мин",
            bgColor = withAlpha(warningColor, if (isDark) 0x24 else 0x18),
            fgColor = warningColor,
            borderColor = withAlpha(warningColor, 0x66),
        ) {
            onAction("snoozed")
        }
        card.addView(
            snoozeBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(10)
            },
        )

        val breakBtn = createGlassButton(
            label = "Завершить фокус",
            bgColor = withAlpha(dangerColor, if (isDark) 0x24 else 0x16),
            fgColor = dangerColor,
            borderColor = withAlpha(dangerColor, 0x66),
        ) {
            onAction("broken")
        }
        card.addView(
            breakBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT,
            ).apply {
                topMargin = dp(10)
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
        )

        runCatching {
            windowManager.addView(root, params)
            overlayView = root
        }.onFailure {
            activePkg = null
            timerView = null
        }
    }

    fun updateTimer(session: ActiveSession) {
        timerView?.text = formatSessionTime(session)
    }

    fun dismiss() {
        val current = overlayView ?: return
        runCatching {
            windowManager.removeViewImmediate(current)
        }.onFailure {
            runCatching { windowManager.removeView(current) }
        }
        overlayView = null
        timerView = null
        activePkg = null
    }

    private fun createGlassButton(
        label: String,
        bgColor: Int,
        fgColor: Int,
        borderColor: Int,
        onClick: () -> Unit,
    ): TextView {
        return TextView(context).apply {
            text = label
            setTextColor(fgColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            gravity = Gravity.CENTER
            setPadding(dp(18), dp(14), dp(18), dp(14))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dpF(16f)
                setColor(bgColor)
                setStroke(dp(1), borderColor)
            }
            isClickable = true
            isFocusable = true
            setOnClickListener { onClick() }
        }
    }

    private fun formatSessionTime(session: ActiveSession): String {
        val sec = if (session.timerKind == "stopwatch") {
            StateReducer.computeActiveElapsedSec(session)
        } else {
            StateReducer.computeRemainingSec(session) ?: 0
        }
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
