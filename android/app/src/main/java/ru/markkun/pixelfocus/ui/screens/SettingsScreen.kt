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
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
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
import ru.markkun.pixelfocus.data.MAX_DAILY_GOAL_MINUTES
import ru.markkun.pixelfocus.data.MIN_DAILY_GOAL_MINUTES
import ru.markkun.pixelfocus.service.InstalledAppInfo
import ru.markkun.pixelfocus.service.PermissionHelper
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.AmbientSoundBar
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelButton
import ru.markkun.pixelfocus.ui.components.PixelButtonVariant
import ru.markkun.pixelfocus.ui.components.PixelCard
import ru.markkun.pixelfocus.ui.components.PixelTextField
import ru.markkun.pixelfocus.ui.components.PixelToggle
import ru.markkun.pixelfocus.ui.components.rememberIsGlassStyle
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily
import ru.markkun.pixelfocus.ui.theme.THEME_CATALOG

@Composable
fun SettingsScreen(
    uiState: MainUiState,
    onSelectTheme: (String) -> Unit,
    onToggleColorScheme: () -> Unit,
    onSelectInterfaceStyle: (String) -> Unit,
    onSetDailyGoalMinutes: (Int) -> Unit,
    onSelectAmbientSound: (String) -> Unit,
    onChangeAmbientVolume: (Double) -> Unit,
    onSetAntiDistraction: (Boolean) -> Unit,
    onSetSnoozeMinutes: (Int) -> Unit,
    onToggleBlockedPackage: (String) -> Unit,
    onSaveSync: (String, String) -> Unit,
    onVerifyAndSync: ((Result<String>) -> Unit) -> Unit,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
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
        // Стиль, тема и цели дня
        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Стиль и тема",
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 18.sp,
                )
                PixelButton(
                    onClick = onToggleColorScheme,
                    variant = PixelButtonVariant.NEUTRAL,
                ) {
                    Text(
                        text = if ((if (isGlass) g.isDark else c.isDark)) "Тёмная" else "Светлая",
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
            Spacer(Modifier.height(10.dp))

            Text(
                text = "Стиль интерфейса",
                color = if (isGlass) g.textMuted else c.textMuted,
                fontFamily = font,
                fontWeight = FontWeight.SemiBold,
                fontSize = 13.sp,
            )
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                PixelButton(
                    onClick = { onSelectInterfaceStyle("glass") },
                    variant = if (settings.interfaceStyle != "pixel") PixelButtonVariant.PRIMARY else PixelButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Стекло (Glass)", fontFamily = font, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                }
                PixelButton(
                    onClick = { onSelectInterfaceStyle("pixel") },
                    variant = if (settings.interfaceStyle == "pixel") PixelButtonVariant.PRIMARY else PixelButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Пиксельный", fontFamily = font, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                }
            }

            Spacer(Modifier.height(12.dp))

            for (theme in THEME_CATALOG) {
                val active = settings.themeId == theme.id
                val itemShape = RoundedCornerShape(if (isGlass) 16.dp else 0.dp)
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 8.dp)
                        .clip(itemShape)
                        .background(
                            color = when {
                                active && isGlass -> g.accent.copy(alpha = 0.16f)
                                active -> c.headerBg
                                isGlass -> g.insetBg
                                else -> c.surface
                            },
                            shape = itemShape,
                        )
                        .border(
                            if (isGlass) 1.dp else 2.dp,
                            if (active) (if (isGlass) g.accent else c.accent) else (if (isGlass) g.borderBottom else c.border),
                            itemShape,
                        )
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
                            color = if (isGlass) g.text else c.text,
                            fontFamily = font,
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
                        color = if (isGlass) g.textMuted else c.textMuted,
                        fontFamily = font,
                        fontSize = 13.sp,
                    )
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        for (swatch in theme.swatches) {
                            Box(
                                modifier = Modifier
                                    .size(16.dp)
                                    .clip(if (isGlass) CircleShape else RoundedCornerShape(0.dp))
                                    .background(swatch)
                                    .border(1.dp, if (isGlass) g.borderBottom else c.border, if (isGlass) CircleShape else RoundedCornerShape(0.dp)),
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Цель дня (минут)",
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                )
                PixelBadge(text = "${settings.dailyGoalMinutes} мин", tone = PixelBadgeTone.ACCENT)
            }
            Slider(
                value = settings.dailyGoalMinutes.toFloat(),
                onValueChange = { onSetDailyGoalMinutes((it.toInt() / 15) * 15) },
                valueRange = MIN_DAILY_GOAL_MINUTES.toFloat()..MAX_DAILY_GOAL_MINUTES.toFloat(),
                colors = SliderDefaults.colors(
                    thumbColor = if (isGlass) g.accent else c.accent,
                    activeTrackColor = if (isGlass) g.accent else c.accent,
                    inactiveTrackColor = if (isGlass) g.ringTrack else c.surface,
                ),
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                for (preset in listOf(60, 120, 180, 240)) {
                    PixelButton(
                        onClick = { onSetDailyGoalMinutes(preset) },
                        variant = if (settings.dailyGoalMinutes == preset) PixelButtonVariant.PRIMARY else PixelButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1f),
                        minHeight = 36.dp,
                    ) {
                        Text("${preset}м", fontFamily = font, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    }
                }
            }

            Spacer(Modifier.height(10.dp))
            AmbientSoundBar(
                sound = settings.ambientSound,
                volume = settings.ambientVolume,
                onSelectSound = onSelectAmbientSound,
                onChangeVolume = onChangeAmbientVolume,
            )
        }

        // Разрешения для анти-отвлечения
        PixelCard(alt = true) {
            Text(
                text = "Анти-отвлечение и разрешения",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Чтобы шторка вовремя останавливала отвлечения во время фокуса, выдайте системе 3 разрешения:",
                color = if (isGlass) g.textMuted else c.textMuted,
                fontFamily = font,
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
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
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
                        Text("−", fontFamily = font, fontWeight = FontWeight.Bold)
                    }
                    Text(
                        text = "${settings.snoozeMinutes} мин",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    PixelButton(
                        onClick = { onSetSnoozeMinutes(minOf(60, settings.snoozeMinutes + 1)) },
                        variant = PixelButtonVariant.NEUTRAL,
                    ) {
                        Text("+", fontFamily = font, fontWeight = FontWeight.Bold)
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
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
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
                color = if (isGlass) g.textMuted else c.textMuted,
                fontFamily = font,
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
                    color = if (isGlass) g.textMuted else c.textMuted,
                    fontFamily = font,
                    fontSize = 14.sp,
                )
            } else {
                for (app in visibleApps) {
                    val checked = blockedSet.contains(app.packageName)
                    val rowShape = RoundedCornerShape(if (isGlass) 16.dp else 0.dp)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 3.dp)
                            .defaultMinSize(minHeight = 48.dp)
                            .clip(rowShape)
                            .background(
                                color = when {
                                    isGlass && checked -> g.accent.copy(alpha = 0.16f)
                                    isGlass && app.isCommonDistractor -> g.panelTop.copy(alpha = 0.74f)
                                    isGlass -> g.insetBg
                                    checked -> c.headerBg
                                    app.isCommonDistractor -> c.surfaceHover
                                    else -> c.surface
                                },
                                shape = rowShape,
                            )
                            .border(
                                width = if (isGlass) 1.dp else 2.dp,
                                color = when {
                                    isGlass && checked -> g.accent.copy(alpha = 0.55f)
                                    isGlass -> g.borderBottom
                                    checked -> c.accent
                                    else -> c.border
                                },
                                shape = rowShape,
                            )
                            .clickable { onToggleBlockedPackage(app.packageName) }
                            .padding(horizontal = 12.dp, vertical = 8.dp),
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
                                    color = if (isGlass) g.text else c.text,
                                    fontFamily = font,
                                    fontWeight = if (isGlass) FontWeight.SemiBold else FontWeight.Bold,
                                    fontSize = 15.sp,
                                )
                                if (app.isCommonDistractor) {
                                    PixelBadge(text = "Отвлекает", tone = PixelBadgeTone.WARNING)
                                }
                            }
                            Text(
                                text = app.packageName,
                                color = if (isGlass) g.textMuted else c.textMuted,
                                fontFamily = font,
                                fontSize = 12.sp,
                            )
                        }

                        if (isGlass) {
                            val trackShape = RoundedCornerShape(999.dp)
                            Box(
                                modifier = Modifier
                                    .size(width = 44.dp, height = 24.dp)
                                    .clip(trackShape)
                                    .background(if (checked) g.accent else g.insetBg, trackShape)
                                    .border(1.dp, if (checked) g.accent else g.borderBottom, trackShape)
                                    .padding(2.dp),
                                contentAlignment = Alignment.CenterStart,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .offset(x = if (checked) 20.dp else 0.dp)
                                        .size(18.dp)
                                        .clip(CircleShape)
                                        .background(Color.White, CircleShape),
                                )
                            }
                        } else {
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
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                    )
                    Text(
                        text = "В очереди: ${uiState.pendingCount}",
                        color = if (isGlass) g.textMuted else c.textMuted,
                        fontFamily = font,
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
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.SemiBold,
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
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.SemiBold,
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
                    color = if (isGlass) g.warning else c.warning,
                    fontFamily = font,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                )
            }

            if (syncFeedback != null) {
                Spacer(Modifier.height(6.dp))
                Text(
                    text = syncFeedback ?: "",
                    color = if (syncFeedbackIsError) {
                        if (isGlass) g.danger else c.danger
                    } else {
                        if (isGlass) g.success else c.success
                    },
                    fontFamily = font,
                    fontWeight = FontWeight.SemiBold,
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
                    Text("Сохранить", fontFamily = font, fontWeight = FontWeight.Bold)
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
                        fontFamily = font,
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
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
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
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val shape = RoundedCornerShape(if (isGlass) 16.dp else 0.dp)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(if (isGlass) g.insetBg else c.surface, shape)
            .border(if (isGlass) 1.dp else 2.dp, if (isGlass) g.borderBottom else c.border, shape)
            .padding(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = title,
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = if (isGlass) FontWeight.SemiBold else FontWeight.Bold,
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
            color = if (isGlass) g.textMuted else c.textMuted,
            fontFamily = font,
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
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }
        }
    }
}
