package ru.markkun.pixelfocus.ui.screens

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import ru.markkun.pixelfocus.data.APP_VERSION
import ru.markkun.pixelfocus.service.InstalledAppInfo
import ru.markkun.pixelfocus.service.PermissionHelper
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelButton
import ru.markkun.pixelfocus.ui.components.PixelButtonVariant
import ru.markkun.pixelfocus.ui.components.PixelCard
import ru.markkun.pixelfocus.ui.components.PixelTextField
import ru.markkun.pixelfocus.ui.components.PixelToggle
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily
import ru.markkun.pixelfocus.ui.theme.THEME_CATALOG

@Composable
fun SettingsScreen(
    uiState: MainUiState,
    onSelectTheme: (String) -> Unit,
    onToggleColorScheme: () -> Unit,
    onSetAntiDistraction: (Boolean) -> Unit,
    onSetSnoozeMinutes: (Int) -> Unit,
    onToggleBlockedPackage: (String) -> Unit,
    onSaveSync: (String, String) -> Unit,
    onVerifyAndSync: ((Result<String>) -> Unit) -> Unit,
) {
    val c = LocalPixelColors.current
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val settings = uiState.syncState.settings

    var serverUrl by remember(uiState.localConfig.serverUrl) {
        mutableStateOf(uiState.localConfig.serverUrl)
    }
    var syncToken by remember(uiState.localConfig.syncToken) {
        mutableStateOf(uiState.localConfig.syncToken)
    }
    var syncFeedback by remember { mutableStateOf<String?>(null) }
    var syncFeedbackIsError by remember { mutableStateOf(false) }

    var hasUsageAccess by remember { mutableStateOf(PermissionHelper.hasUsageStatsPermission(context)) }
    var hasOverlayAccess by remember { mutableStateOf(PermissionHelper.hasOverlayPermission(context)) }
    var hasNotifications by remember { mutableStateOf(PermissionHelper.hasNotificationPermission(context)) }

    var installedApps by remember { mutableStateOf<List<InstalledAppInfo>>(emptyList()) }
    var appQuery by remember { mutableStateOf("") }

    val notifLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        hasNotifications = granted || PermissionHelper.hasNotificationPermission(context)
    }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                hasUsageAccess = PermissionHelper.hasUsageStatsPermission(context)
                hasOverlayAccess = PermissionHelper.hasOverlayPermission(context)
                hasNotifications = PermissionHelper.hasNotificationPermission(context)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LaunchedEffect(Unit) {
        installedApps = withContext(Dispatchers.IO) {
            PermissionHelper.loadLaunchableApps(context)
        }
    }

    val filteredApps = remember(installedApps, appQuery) {
        val q = appQuery.trim().lowercase()
        if (q.isEmpty()) {
            installedApps
        } else {
            installedApps.filter {
                it.label.lowercase().contains(q) || it.packageName.lowercase().contains(q)
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Тема и светлая/тёмная палитра
        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Пиксельная тема",
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 18.sp,
                )
                PixelButton(
                    onClick = onToggleColorScheme,
                    variant = PixelButtonVariant.NEUTRAL,
                ) {
                    Text(
                        text = if (c.isDark) "Тёмная" else "Светлая",
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
            Spacer(Modifier.height(10.dp))

            for (theme in THEME_CATALOG) {
                val active = settings.themeId == theme.id
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 8.dp)
                        .background(if (active) c.headerBg else c.surface)
                        .border(2.dp, if (active) c.accent else c.border)
                        .clickable { onSelectTheme(theme.id) }
                        .padding(12.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = theme.name,
                            color = c.text,
                            fontFamily = PixelifyFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                        )
                        if (active) {
                            PixelBadge(text = "Выбрана", tone = PixelBadgeTone.ACCENT)
                        }
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = theme.description,
                        color = c.textMuted,
                        fontFamily = PixelifyFontFamily,
                        fontSize = 14.sp,
                    )
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        for (swatch in theme.swatches) {
                            Box(
                                modifier = Modifier
                                    .size(16.dp)
                                    .background(swatch)
                                    .border(1.dp, c.border),
                            )
                        }
                    }
                }
            }
        }

        // Разрешения для анти-отвлечения
        PixelCard(alt = true) {
            Text(
                text = "Анти-отвлечение и разрешения",
                color = c.text,
                fontFamily = PixelifyFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Чтобы шторка вовремя останавливала отвлечения во время фокуса, выдайте системе 3 разрешения:",
                color = c.textMuted,
                fontFamily = PixelifyFontFamily,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(8.dp))

            PixelToggle(
                checked = settings.antiDistractionEnabled,
                onCheckedChange = onSetAntiDistraction,
                label = "Включить защиту от отвлечений",
                description = "Проверяет открытое приложение каждые 500 мс только во время активной сессии.",
            )

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 6.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Отсрочка «Ещё N мин»",
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    PixelButton(
                        onClick = { onSetSnoozeMinutes(maxOf(1, settings.snoozeMinutes - 1)) },
                        variant = PixelButtonVariant.NEUTRAL,
                    ) {
                        Text("−", fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold)
                    }
                    Text(
                        text = "${settings.snoozeMinutes} мин",
                        color = c.text,
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    PixelButton(
                        onClick = { onSetSnoozeMinutes(minOf(60, settings.snoozeMinutes + 1)) },
                        variant = PixelButtonVariant.NEUTRAL,
                    ) {
                        Text("+", fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold)
                    }
                }
            }

            Spacer(Modifier.height(8.dp))

            PermissionCard(
                title = "Доступ к статистике использования",
                description = "Позволяет определить, какое отвлекающее приложение открыто прямо сейчас.",
                granted = hasUsageAccess,
                buttonLabel = "Открыть доступ к статистике",
                onAction = { PermissionHelper.openUsageAccessSettings(context) },
            )
            Spacer(Modifier.height(8.dp))

            PermissionCard(
                title = "Поверх других окон",
                description = "Нужно для показа полупрозрачной шторки поверх отвлекающего приложения.",
                granted = hasOverlayAccess,
                buttonLabel = "Разрешить поверх окон",
                onAction = { PermissionHelper.openOverlaySettings(context) },
            )
            Spacer(Modifier.height(8.dp))

            PermissionCard(
                title = "Уведомления",
                description = "Показывает живой таймер в шторке и сохраняет фоновый мониторинг активным.",
                granted = hasNotifications,
                buttonLabel = "Разрешить уведомления",
                onAction = {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                    } else {
                        PermissionHelper.openAppNotificationSettings(context)
                    }
                },
            )
        }

        // Выбор приложений для ограничения
        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Выбор приложений для ограничения",
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp,
                    modifier = Modifier.weight(1f),
                )
                PixelBadge(
                    text = "${uiState.localConfig.blockedPackages.size} выбр.",
                    tone = PixelBadgeTone.SECONDARY,
                )
            }
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Отметьте приложения, при открытии которых появится шторка. Частые отвлечения подсвечены сверху.",
                color = c.textMuted,
                fontFamily = PixelifyFontFamily,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(8.dp))

            PixelTextField(
                value = appQuery,
                onValueChange = { appQuery = it },
                placeholder = "Поиск по названию или пакету...",
            )
            Spacer(Modifier.height(8.dp))

            val blockedSet = uiState.localConfig.blockedPackages.toSet()
            val visibleApps = filteredApps.take(40)
            if (visibleApps.isEmpty()) {
                Text(
                    text = "Приложения не найдены.",
                    color = c.textMuted,
                    fontFamily = PixelifyFontFamily,
                    fontSize = 14.sp,
                )
            } else {
                for (app in visibleApps) {
                    val checked = blockedSet.contains(app.packageName)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 3.dp)
                            .defaultMinSize(minHeight = 48.dp)
                            .background(
                                when {
                                    checked -> c.headerBg
                                    app.isCommonDistractor -> c.surfaceHover
                                    else -> c.surface
                                },
                            )
                            .border(2.dp, if (checked) c.accent else c.border)
                            .clickable { onToggleBlockedPackage(app.packageName) }
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text(
                                    text = app.label,
                                    color = c.text,
                                    fontFamily = PixelifyFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp,
                                )
                                if (app.isCommonDistractor) {
                                    PixelBadge(text = "Отвлекает", tone = PixelBadgeTone.WARNING)
                                }
                            }
                            Text(
                                text = app.packageName,
                                color = c.textMuted,
                                fontFamily = PixelifyFontFamily,
                                fontSize = 12.sp,
                            )
                        }

                        Box(
                            modifier = Modifier
                                .size(24.dp)
                                .background(if (checked) c.accent else c.bgAlt)
                                .border(2.dp, c.border),
                            contentAlignment = Alignment.Center,
                        ) {
                            if (checked) {
                                Text(
                                    text = "✓",
                                    color = c.accentText,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                )
                            }
                        }
                    }
                }
            }
        }

        // Синхронизация
        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Синхронизация с сервером",
                        color = c.text,
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                    )
                    Text(
                        text = "В очереди: ${uiState.pendingCount}",
                        color = c.textMuted,
                        fontFamily = PixelifyFontFamily,
                        fontSize = 14.sp,
                    )
                }
                val tone = when (uiState.syncStatus.status.name) {
                    "CONNECTED" -> PixelBadgeTone.SUCCESS
                    "CONNECTING" -> PixelBadgeTone.WARNING
                    "AUTH_ERROR" -> PixelBadgeTone.ACCENT
                    "ERROR" -> PixelBadgeTone.WARNING
                    else -> PixelBadgeTone.NEUTRAL
                }
                PixelBadge(text = uiState.syncStatus.status.labelRu, tone = tone)
            }

            Spacer(Modifier.height(10.dp))
            Text(
                text = "Адрес сервера",
                color = c.text,
                fontFamily = PixelifyFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(4.dp))
            PixelTextField(
                value = serverUrl,
                onValueChange = { serverUrl = it },
                placeholder = "https://focus.mark-kun.ru",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
            )

            Spacer(Modifier.height(10.dp))
            Text(
                text = "Токен синхронизации (SYNC_TOKEN)",
                color = c.text,
                fontFamily = PixelifyFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(4.dp))
            PixelTextField(
                value = syncToken,
                onValueChange = { syncToken = it },
                placeholder = "Введите ваш секретный токен",
                visualTransformation = PasswordVisualTransformation(),
            )

            if (!uiState.syncStatus.error.isNullOrBlank()) {
                Spacer(Modifier.height(6.dp))
                Text(
                    text = uiState.syncStatus.error,
                    color = c.warning,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }

            if (syncFeedback != null) {
                Spacer(Modifier.height(6.dp))
                Text(
                    text = syncFeedback ?: "",
                    color = if (syncFeedbackIsError) c.danger else c.success,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }

            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                PixelButton(
                    onClick = {
                        onSaveSync(serverUrl, syncToken)
                        syncFeedback = "Настройки сохранены."
                        syncFeedbackIsError = false
                    },
                    variant = PixelButtonVariant.SECONDARY,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Сохранить", fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold)
                }
                PixelButton(
                    onClick = {
                        onSaveSync(serverUrl, syncToken)
                        onVerifyAndSync { res ->
                            res.onSuccess { msg ->
                                syncFeedback = msg
                                syncFeedbackIsError = false
                            }.onFailure { err ->
                                syncFeedback = "Ошибка проверки: ${err.message ?: "сервер недоступен"}"
                                syncFeedbackIsError = true
                            }
                        }
                    },
                    variant = PixelButtonVariant.PRIMARY,
                    modifier = Modifier.weight(1.3f),
                ) {
                    Text(
                        text = "Проверить и синхронизировать",
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                    )
                }
            }
        }

        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "PixelFocus для Android",
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                )
                PixelBadge(text = "v$APP_VERSION", tone = PixelBadgeTone.SECONDARY)
            }
        }
    }
}

@Composable
private fun PermissionCard(
    title: String,
    description: String,
    granted: Boolean,
    buttonLabel: String,
    onAction: () -> Unit,
) {
    val c = LocalPixelColors.current
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(c.surface)
            .border(2.dp, c.border)
            .padding(10.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = title,
                color = c.text,
                fontFamily = PixelifyFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 15.sp,
                modifier = Modifier.weight(1f).padding(end = 8.dp),
            )
            PixelBadge(
                text = if (granted) "Выдано" else "Требуется",
                tone = if (granted) PixelBadgeTone.SUCCESS else PixelBadgeTone.WARNING,
            )
        }
        Spacer(Modifier.height(4.dp))
        Text(
            text = description,
            color = c.textMuted,
            fontFamily = PixelifyFontFamily,
            fontSize = 13.sp,
        )
        if (!granted) {
            Spacer(Modifier.height(8.dp))
            PixelButton(
                onClick = onAction,
                variant = PixelButtonVariant.PRIMARY,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = buttonLabel,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }
        }
    }
}
