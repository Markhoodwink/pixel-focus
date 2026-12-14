package ru.markkun.pixelfocus.service

import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

object FocusServiceCoordinator {
    fun ensureStarted(context: Context) {
        val intent = Intent(context, FocusMonitorService::class.java)
        runCatching {
            ContextCompat.startForegroundService(context, intent)
        }
    }

    fun stop(context: Context) {
        val intent = Intent(context, FocusMonitorService::class.java)
        runCatching {
            context.stopService(intent)
        }
    }
}
