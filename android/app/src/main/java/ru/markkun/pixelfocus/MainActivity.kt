package ru.markkun.pixelfocus

import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.mutableStateOf
import java.time.LocalDate
import ru.markkun.pixelfocus.service.DailyWrapUpScheduler
import ru.markkun.pixelfocus.ui.PixelFocusApp

class MainActivity : ComponentActivity() {
    private val pendingWrapUpDateKey = mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        requestHighRefreshRate()
        consumeWrapUpIntent(intent)
        setContent {
            PixelFocusApp(
                requestedWrapUpDateKey = pendingWrapUpDateKey.value,
                onConsumeWrapUpRequest = { pendingWrapUpDateKey.value = null },
            )
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        consumeWrapUpIntent(intent)
    }

    private fun consumeWrapUpIntent(intent: Intent?) {
        if (intent?.getBooleanExtra(DailyWrapUpScheduler.EXTRA_OPEN_WRAPUP, false) == true) {
            val dateKey = intent.getStringExtra(DailyWrapUpScheduler.EXTRA_DATE_KEY)
                ?.takeIf { it.isNotBlank() }
                ?: LocalDate.now().toString()
            pendingWrapUpDateKey.value = dateKey
            intent.removeExtra(DailyWrapUpScheduler.EXTRA_OPEN_WRAPUP)
        }
    }

    override fun onResume() {
        super.onResume()
        isActivityResumed = true
    }

    override fun onPause() {
        isActivityResumed = false
        super.onPause()
    }

    private fun requestHighRefreshRate() {
        runCatching {
            val activeDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                display
            } else {
                @Suppress("DEPRECATION")
                windowManager.defaultDisplay
            } ?: return

            val currentMode = activeDisplay.mode ?: return
            val bestMode = activeDisplay.supportedModes
                .filter {
                    it.physicalWidth == currentMode.physicalWidth &&
                        it.physicalHeight == currentMode.physicalHeight
                }
                .maxByOrNull { it.refreshRate }
                ?: return

            if (bestMode.modeId != currentMode.modeId) {
                val attrs = window.attributes
                attrs.preferredDisplayModeId = bestMode.modeId
                window.attributes = attrs
            }
        }
    }

    companion object {
        @Volatile
        var isActivityResumed: Boolean = false
            private set
    }
}
