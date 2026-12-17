package ru.markkun.pixelfocus.ui.screens

import android.Manifest
import android.net.Uri
import android.os.Build
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import java.util.Locale
import kotlinx.coroutines.delay
import ru.markkun.pixelfocus.data.APP_VERSION
import ru.markkun.pixelfocus.data.CustomSoundTrack
import ru.markkun.pixelfocus.data.MAX_DAILY_GOAL_MINUTES
import ru.markkun.pixelfocus.data.MIN_DAILY_GOAL_MINUTES
import ru.markkun.pixelfocus.service.InstalledAppInfo
import ru.markkun.pixelfocus.service.PermissionHelper
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.AmbientSoundBar
import ru.markkun.pixelfocus.ui.components.GlassBadge
import ru.markkun.pixelfocus.ui.components.GlassBadgeTone
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.GlassTextField
import ru.markkun.pixelfocus.ui.components.GlassToggle
import ru.markkun.pixelfocus.ui.components.RecoverySettingsCard
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.THEME_CATALOG

@Composable
fun SettingsScreen(
    uiState: MainUiState,
    installedApps: List<InstalledAppInfo>,
    onSelectTheme: (String) -> Unit,
    onToggleColorScheme: () -> Unit,
    onSetDailyGoalMinutes: (Int) -> Unit,
    onSetDailyFatigueMinutes: (Int) -> Unit,
    onSetCustomBreakIdeas: (List<String>) -> Unit,
    onSelectAmbientSound: (String) -> Unit,
    onChangeAmbientVolume: (Double) -> Unit,
    onImportCustomSound: (Uri, (Result<CustomSoundTrack>) -> Unit) -> Unit,
    onRenameCustomSound: (String, String) -> Unit,
    onDeleteCustomSound: (String) -> Unit,
    onSetAntiDistraction: (Boolean) -> Unit,
    onSetSnoozeMinutes: (Int) -> Unit,
    onToggleBlockedPackage: (String) -> Unit,
    onSaveSync: (String, String) -> Unit,
    onVerifyAndSync: ((Result<String>) -> Unit) -> Unit,
) {
    val g = LocalGlassColors.current
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val settings = uiState.syncState.settings
    val customSounds = uiState.syncState.customSounds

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

    var appQuery by remember { mutableStateOf("") }
    var debouncedQuery by remember { mutableStateOf("") }
    var renamingSound by remember { mutableStateOf<CustomSoundTrack?>(null) }

    LaunchedEffect(appQuery) {
        delay(180L)
        debouncedQuery = appQuery.trim().lowercase()
    }

    val notifLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        hasNotifications = granted || PermissionHelper.hasNotificationPermission(context)
    }

    val audioPickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument(),
    ) { uri ->
        if (uri != null) {
            onImportCustomSound(uri) { res ->
                res.onSuccess { track ->
                    Toast.makeText(context, "Звук «${track.name}» добавлен", Toast.LENGTH_SHORT).show()
                }.onFailure { err ->
                    Toast.makeText(context, err.message ?: "Не удалось загрузить звук", Toast.LENGTH_LONG).show()
                }
            }
        }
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

    val filteredApps = remember(installedApps, debouncedQuery) {
        if (debouncedQuery.isEmpty()) {
            installedApps
        } else {
            installedApps.filter {
                it.label.lowercase().contains(debouncedQuery) ||
                    it.packageName.lowercase().contains(debouncedQuery)
            }
        }
    }
    val blockedSet = remember(uiState.localConfig.blockedPackages) {
        uiState.localConfig.blockedPackages.toSet()
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(key = "theme_and_sound", contentType = "theme_card") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Оформление и палитра",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                    )
                    GlassButton(
                        onClick = onToggleColorScheme,
                        variant = GlassButtonVariant.NEUTRAL,
                    ) {
                        Text(
                            text = if (g.isDark) "Тёмная" else "Светлая",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                Spacer(Modifier.height(12.dp))

                val itemShape = remember { RoundedCornerShape(16.dp) }
                for (theme in THEME_CATALOG) {
                    val active = settings.themeId == theme.id
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp)
                            .clip(itemShape)
                            .background(
                                color = if (active) g.accentContainer else g.insetBg,
                                shape = itemShape,
                            )
                            .border(
                                1.dp,
                                if (active) g.accent else g.borderBottom,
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
                                color = g.text,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 16.sp,
                            )
                            if (active) {
                                GlassBadge(text = "Выбрана", tone = GlassBadgeTone.ACCENT)
                            }
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = theme.description,
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 13.sp,
                        )
                        Spacer(Modifier.height(6.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            for (swatch in theme.swatches) {
                                Box(
                                    modifier = Modifier
                                        .size(16.dp)
                                        .clip(CircleShape)
                                        .background(swatch)
                                        .border(1.dp, g.borderBottom, CircleShape),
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
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    GlassBadge(text = "${settings.dailyGoalMinutes} мин", tone = GlassBadgeTone.ACCENT)
                }
                Slider(
                    value = settings.dailyGoalMinutes.toFloat(),
                    onValueChange = { onSetDailyGoalMinutes((it.toInt() / 15) * 15) },
                    valueRange = MIN_DAILY_GOAL_MINUTES.toFloat()..MAX_DAILY_GOAL_MINUTES.toFloat(),
                    colors = SliderDefaults.colors(
                        thumbColor = g.accent,
                        activeTrackColor = g.accent,
                        inactiveTrackColor = g.ringTrack,
                    ),
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    for (preset in listOf(60, 120, 180, 240)) {
                        GlassButton(
                            onClick = { onSetDailyGoalMinutes(preset) },
                            variant = if (settings.dailyGoalMinutes == preset) GlassButtonVariant.PRIMARY else GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                            minHeight = 36.dp,
                        ) {
                            Text("${preset}м", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                }

                Spacer(Modifier.height(10.dp))
                AmbientSoundBar(
                    sound = settings.ambientSound,
                    volume = settings.ambientVolume,
                    customSounds = customSounds,
                    onSelectSound = onSelectAmbientSound,
                    onChangeVolume = onChangeAmbientVolume,
                    onAddCustomSound = { audioPickerLauncher.launch(arrayOf("audio/*")) },
                )

                if (customSounds.isNotEmpty()) {
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = "Мои загруженные звуки (${customSounds.size})",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                    )
                    Spacer(Modifier.height(6.dp))
                    val trackShape = remember { RoundedCornerShape(14.dp) }
                    for (track in customSounds) {
                        val soundKey = "custom:${track.id}"
                        val isActive = settings.ambientSound == soundKey
                        val sizeMb = String.format(Locale.getDefault(), "%.1f МБ", track.sizeBytes / (1024.0 * 1024.0))
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(bottom = 6.dp)
                                .clip(trackShape)
                                .background(if (isActive) g.accentContainer else g.insetBg, trackShape)
                                .border(1.dp, if (isActive) g.accent else g.borderBottom, trackShape)
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(
                                modifier = Modifier
                                    .weight(1f)
                                    .clickable { onSelectAmbientSound(if (isActive) "off" else soundKey) }
                                    .padding(end = 8.dp),
                            ) {
                                Text(
                                    text = "♪ ${track.name}",
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 14.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = if (isActive) "Выбран · $sizeMb" else sizeMb,
                                    color = if (isActive) g.accent else g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 11.sp,
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                GlassButton(
                                    onClick = { renamingSound = track },
                                    variant = GlassButtonVariant.NEUTRAL,
                                    minHeight = 32.dp,
                                ) {
                                    Text("Изм.", fontFamily = GlassFontFamily, fontSize = 12.sp)
                                }
                                GlassButton(
                                    onClick = { onDeleteCustomSound(track.id) },
                                    variant = GlassButtonVariant.DANGER,
                                    minHeight = 32.dp,
                                ) {
                                    Text("Удал.", fontFamily = GlassFontFamily, fontSize = 12.sp)
                                }
                            }
                        }
                    }
                }
            }
        }

        item(key = "recovery_settings", contentType = "recovery_settings") {
            RecoverySettingsCard(
                dailyFatigueMinutes = settings.dailyFatigueMinutes,
                customBreakIdeas = settings.customBreakIdeas,
                onSetDailyFatigueMinutes = onSetDailyFatigueMinutes,
                onSetCustomBreakIdeas = onSetCustomBreakIdeas,
            )
        }

        item(key = "anti_distraction", contentType = "permissions_card") {
            GlassCard {
                Text(
                    text = "Анти-отвлечение и разрешения",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 18.sp,
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "Чтобы шторка вовремя останавливала отвлечения во время фокуса, выдайте системе 3 разрешения:",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontSize = 14.sp,
                )
                Spacer(Modifier.height(8.dp))

                GlassToggle(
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
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        GlassButton(
                            onClick = { onSetSnoozeMinutes(maxOf(1, settings.snoozeMinutes - 1)) },
                            variant = GlassButtonVariant.NEUTRAL,
                        ) {
                            Text("−", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                        }
                        Text(
                            text = "${settings.snoozeMinutes} мин",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                        )
                        GlassButton(
                            onClick = { onSetSnoozeMinutes(minOf(60, settings.snoozeMinutes + 1)) },
                            variant = GlassButtonVariant.NEUTRAL,
                        ) {
                            Text("+", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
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
        }

        item(key = "apps_header", contentType = "apps_header") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Выбор приложений для ограничения",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 17.sp,
                        modifier = Modifier.weight(1f),
                    )
                    GlassBadge(
                        text = "${uiState.localConfig.blockedPackages.size} выбр.",
                        tone = GlassBadgeTone.SECONDARY,
                    )
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    text = "Отметьте приложения, при открытии которых появится шторка. Частые отвлечения подсвечены сверху.",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontSize = 14.sp,
                )
                Spacer(Modifier.height(8.dp))

                GlassTextField(
                    value = appQuery,
                    onValueChange = { appQuery = it },
                    placeholder = "Поиск по названию или пакету...",
                )
            }
        }

        if (filteredApps.isEmpty()) {
            item(key = "apps_empty", contentType = "empty") {
                GlassCard {
                    Text(
                        text = if (installedApps.isEmpty()) "Загрузка списка приложений..." else "Приложения не найдены.",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 14.sp,
                    )
                }
            }
        } else {
            items(
                items = filteredApps,
                key = { "app_${it.packageName}" },
                contentType = { "app_row" },
            ) { app ->
                val checked = blockedSet.contains(app.packageName)
                InstalledAppRow(
                    app = app,
                    checked = checked,
                    onToggle = { onToggleBlockedPackage(app.packageName) },
                )
            }
        }

        item(key = "sync_card", contentType = "sync_card") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Синхронизация с сервером",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 18.sp,
                        )
                        Text(
                            text = "В очереди: ${uiState.pendingCount}",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 14.sp,
                        )
                    }
                    val tone = when (uiState.syncStatus.status.name) {
                        "CONNECTED" -> GlassBadgeTone.SUCCESS
                        "CONNECTING" -> GlassBadgeTone.WARNING
                        "AUTH_ERROR" -> GlassBadgeTone.ACCENT
                        "ERROR" -> GlassBadgeTone.WARNING
                        else -> GlassBadgeTone.NEUTRAL
                    }
                    GlassBadge(text = uiState.syncStatus.status.labelRu, tone = tone)
                }

                Spacer(Modifier.height(10.dp))
                Text(
                    text = "Адрес сервера",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                )
                Spacer(Modifier.height(4.dp))
                GlassTextField(
                    value = serverUrl,
                    onValueChange = { serverUrl = it },
                    placeholder = "https://focus.mark-kun.ru",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
                )

                Spacer(Modifier.height(10.dp))
                Text(
                    text = "Токен синхронизации (SYNC_TOKEN)",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                )
                Spacer(Modifier.height(4.dp))
                GlassTextField(
                    value = syncToken,
                    onValueChange = { syncToken = it },
                    placeholder = "Введите ваш секретный токен",
                    visualTransformation = PasswordVisualTransformation(),
                )

                if (!uiState.syncStatus.error.isNullOrBlank()) {
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = uiState.syncStatus.error,
                        color = g.warning,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp,
                    )
                }

                if (syncFeedback != null) {
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = syncFeedback ?: "",
                        color = if (syncFeedbackIsError) g.danger else g.success,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp,
                    )
                }

                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    GlassButton(
                        onClick = {
                            onSaveSync(serverUrl, syncToken)
                            syncFeedback = "Настройки сохранены."
                            syncFeedbackIsError = false
                        },
                        variant = GlassButtonVariant.SECONDARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Сохранить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                    }
                    GlassButton(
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
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1.3f),
                    ) {
                        Text(
                            text = "Проверить и синхронизировать",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                        )
                    }
                }
            }
        }

        item(key = "about_card", contentType = "about_card") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "PixelFocus для Android",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    GlassBadge(text = "v$APP_VERSION", tone = GlassBadgeTone.SECONDARY)
                }
            }
        }
    }

    val soundToRename = renamingSound
    if (soundToRename != null) {
        RenameSoundDialog(
            track = soundToRename,
            onDismiss = { renamingSound = null },
            onConfirm = { newName ->
                onRenameCustomSound(soundToRename.id, newName)
                renamingSound = null
            },
        )
    }
}

@Composable
private fun InstalledAppRow(
    app: InstalledAppInfo,
    checked: Boolean,
    onToggle: () -> Unit,
) {
    val g = LocalGlassColors.current
    val rowShape = remember { RoundedCornerShape(16.dp) }
    val trackShape = remember { RoundedCornerShape(999.dp) }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 48.dp)
            .clip(rowShape)
            .background(
                color = when {
                    checked -> g.accentContainer
                    app.isCommonDistractor -> g.panelTop.copy(alpha = 0.78f)
                    else -> g.insetBg
                },
                shape = rowShape,
            )
            .border(
                width = 1.dp,
                color = if (checked) g.accent.copy(alpha = 0.60f) else g.borderBottom,
                shape = rowShape,
            )
            .clickable(onClick = onToggle)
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
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp,
                )
                if (app.isCommonDistractor) {
                    GlassBadge(text = "Отвлекает", tone = GlassBadgeTone.WARNING)
                }
            }
            Text(
                text = app.packageName,
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
            )
        }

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
    }
}

@Composable
private fun RenameSoundDialog(
    track: CustomSoundTrack,
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit,
) {
    val g = LocalGlassColors.current
    var draft by remember(track) { mutableStateOf(track.name) }

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = "Переименовать звук",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            Spacer(Modifier.height(10.dp))
            GlassTextField(
                value = draft,
                onValueChange = { draft = it },
                placeholder = "Название трека",
            )
            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GlassButton(
                    onClick = onDismiss,
                    variant = GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Отмена", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                }
                GlassButton(
                    onClick = { onConfirm(draft.ifBlank { track.name }) },
                    variant = GlassButtonVariant.PRIMARY,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Сохранить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                }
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
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(16.dp) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(g.insetBg, shape)
            .border(1.dp, g.borderBottom, shape)
            .padding(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = title,
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 15.sp,
                modifier = Modifier.weight(1f).padding(end = 8.dp),
            )
            GlassBadge(
                text = if (granted) "Выдано" else "Требуется",
                tone = if (granted) GlassBadgeTone.SUCCESS else GlassBadgeTone.WARNING,
            )
        }
        Spacer(Modifier.height(4.dp))
        Text(
            text = description,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 13.sp,
        )
        if (!granted) {
            Spacer(Modifier.height(8.dp))
            GlassButton(
                onClick = onAction,
                variant = GlassButtonVariant.PRIMARY,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = buttonLabel,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }
        }
    }
}
