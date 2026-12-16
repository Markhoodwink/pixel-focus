package ru.markkun.pixelfocus.ui.screens

import android.net.Uri
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.CustomSoundTrack
import ru.markkun.pixelfocus.data.DailyGoalProgress
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.AmbientSoundBar
import ru.markkun.pixelfocus.ui.components.FocusIcon
import ru.markkun.pixelfocus.ui.components.GlassBadge
import ru.markkun.pixelfocus.ui.components.GlassBadgeTone
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.GlassCircularTimer
import ru.markkun.pixelfocus.ui.components.SessionNoteDialog
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FocusScreen(
    uiState: MainUiState,
    onStartSession: (FocusMode, String, Int) -> Unit,
    onPauseSession: () -> Unit,
    onResumeSession: () -> Unit,
    onFinishEarly: (note: String?) -> Unit,
    onCancelSession: () -> Unit,
    onOpenCreateMode: () -> Unit,
    onSelectAmbientSound: (String) -> Unit,
    onChangeAmbientVolume: (Double) -> Unit,
    onImportCustomSound: (Uri, (Result<CustomSoundTrack>) -> Unit) -> Unit,
    onGoToStats: () -> Unit,
) {
    val g = LocalGlassColors.current
    val context = LocalContext.current
    val modes = uiState.syncState.modes
    val active = uiState.syncState.activeSession

    var selectedModeId by remember { mutableStateOf<String?>(null) }
    var draftTimerKind by remember { mutableStateOf("timer") }
    var draftMinutes by remember { mutableIntStateOf(25) }
    var showFinishNoteDialog by remember { mutableStateOf(false) }

    val selectedMode = modes.find { it.id == selectedModeId } ?: modes.firstOrNull()

    LaunchedEffect(selectedMode?.id) {
        if (selectedMode != null) {
            selectedModeId = selectedMode.id
            draftTimerKind = selectedMode.defaultTimerKind
            draftMinutes = selectedMode.defaultDurationMinutes
        }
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

    val isRunning = active?.status == "running"

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(key = "hero_timer", contentType = "hero_timer") {
            GlassCard(active = isRunning) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        modifier = Modifier.weight(1f),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val headerIcon = active?.modeIcon ?: selectedMode?.icon
                        if (headerIcon != null) {
                            FocusIcon(id = headerIcon, sizeDp = 18.dp)
                        }
                        Text(
                            text = active?.modeName ?: selectedMode?.let { "Режим: ${it.name}" } ?: "Таймер фокуса",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                        )
                    }
                    GlassBadge(
                        text = when {
                            isRunning -> "Идёт фокус"
                            active?.status == "paused" -> "На паузе"
                            else -> "Готов"
                        },
                        tone = when {
                            isRunning -> GlassBadgeTone.ACCENT
                            active?.status == "paused" -> GlassBadgeTone.WARNING
                            else -> GlassBadgeTone.NEUTRAL
                        },
                    )
                }

                Spacer(Modifier.height(10.dp))

                LiveSessionTimerDisplay(
                    active = active,
                    draftTimerKind = draftTimerKind,
                    draftMinutes = draftMinutes,
                    selectedMode = selectedMode,
                    dailyGoal = uiState.dailyGoal,
                    onChangeDraftTimerKind = { draftTimerKind = it },
                    onChangeDraftMinutes = { draftMinutes = it },
                    onStartSession = onStartSession,
                    onPauseSession = onPauseSession,
                    onResumeSession = onResumeSession,
                    onOpenFinishDialog = { showFinishNoteDialog = true },
                    onCancelSession = onCancelSession,
                )
            }
        }

        item(key = "quick_modes", contentType = "quick_modes") {
            GlassCard(contentPadding = PaddingValues(14.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Ваши режимы",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    GlassButton(
                        onClick = onOpenCreateMode,
                        variant = GlassButtonVariant.NEUTRAL,
                        minHeight = 32.dp,
                    ) {
                        Text("+ Новый режим", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                    }
                }

                Spacer(Modifier.height(10.dp))

                if (modes.isEmpty()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(g.insetBg)
                            .border(1.dp, g.borderBottom, RoundedCornerShape(14.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Создайте первый режим для учёбы или работы",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 13.sp,
                            modifier = Modifier.weight(1f),
                        )
                        GlassButton(
                            onClick = onOpenCreateMode,
                            variant = GlassButtonVariant.PRIMARY,
                            minHeight = 36.dp,
                        ) {
                            Text("+ Создать", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    }
                } else {
                    val chipShape = remember { RoundedCornerShape(12.dp) }
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        for (mode in modes) {
                            val selected = selectedMode?.id == mode.id
                            Row(
                                modifier = Modifier
                                    .clip(chipShape)
                                    .background(if (selected) g.accentContainer else g.insetBg, chipShape)
                                    .border(1.dp, if (selected) g.accent else g.borderBottom, chipShape)
                                    .clickable(enabled = active == null) { selectedModeId = mode.id }
                                    .padding(horizontal = 10.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                FocusIcon(id = mode.icon, sizeDp = 15.dp)
                                Text(
                                    text = mode.name,
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 13.sp,
                                )
                                Text(
                                    text = if (mode.defaultTimerKind == "timer") "${mode.defaultDurationMinutes}м" else "∞",
                                    color = g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 12.sp,
                                )
                            }
                        }
                    }
                }
            }
        }

        item(key = "ambient_sound", contentType = "ambient_sound") {
            GlassCard(contentPadding = PaddingValues(12.dp)) {
                AmbientSoundBar(
                    sound = uiState.syncState.settings.ambientSound,
                    volume = uiState.syncState.settings.ambientVolume,
                    customSounds = uiState.syncState.customSounds,
                    onSelectSound = onSelectAmbientSound,
                    onChangeVolume = onChangeAmbientVolume,
                    onAddCustomSound = { audioPickerLauncher.launch(arrayOf("audio/*")) },
                )
            }
        }

        item(key = "kpi_row_1", contentType = "kpi_row") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                GlassCard(modifier = Modifier.weight(1f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Цель дня", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 12.sp)
                        GlassBadge(
                            text = "${uiState.dailyGoal.todayGoalPercent}%",
                            tone = if (uiState.dailyGoal.todayGoalCompleted) GlassBadgeTone.SUCCESS else GlassBadgeTone.ACCENT,
                        )
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${uiState.dailyGoal.todayMinutes}/${uiState.dailyGoal.goalMinutes} мин",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                }
                GlassCard(modifier = Modifier.weight(1f)) {
                    Text("Серия", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 12.sp)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${uiState.stats.currentStreakDays} ${Formatters.pluralizeRu(uiState.stats.currentStreakDays, "день", "дня", "дней")}",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    Text(
                        text = "Рекорд: ${uiState.stats.bestStreakDays}",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                    )
                }
            }
        }

        item(key = "kpi_row_2", contentType = "kpi_row") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                GlassCard(modifier = Modifier.weight(1f)) {
                    Text("Дисциплина", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 12.sp)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${uiState.stats.discipline.cleanPercent}% чистых",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    Text(
                        text = "Отбито: ${uiState.stats.discipline.resistedCount}",
                        color = g.success,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                    )
                }
                GlassCard(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { onGoToStats() },
                ) {
                    Text("Статистика →", color = g.accent, fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = Formatters.formatDurationRu(uiState.stats.todaySec),
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    Text(
                        text = uiState.syncStatus.status.labelRu,
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                    )
                }
            }
        }
    }

    if (showFinishNoteDialog) {
        SessionNoteDialog(
            onDismiss = { showFinishNoteDialog = false },
            onConfirm = { note ->
                showFinishNoteDialog = false
                onFinishEarly(note)
            },
        )
    }
}

/**
 * Isolated leaf composable owning the 1-second timer tick so the parent FocusScreen
 * and surrounding Bento cards never recompose once per second.
 */
@Composable
private fun LiveSessionTimerDisplay(
    active: ActiveSession?,
    draftTimerKind: String,
    draftMinutes: Int,
    selectedMode: FocusMode?,
    dailyGoal: DailyGoalProgress,
    onChangeDraftTimerKind: (String) -> Unit,
    onChangeDraftMinutes: (Int) -> Unit,
    onStartSession: (FocusMode, String, Int) -> Unit,
    onPauseSession: () -> Unit,
    onResumeSession: () -> Unit,
    onOpenFinishDialog: () -> Unit,
    onCancelSession: () -> Unit,
) {
    var elapsed by remember(active?.id, active?.status, active?.accumulatedElapsedSec, active?.lastResumedAt) {
        mutableIntStateOf(
            if (active != null) StateReducer.computeActiveElapsedSec(active) else 0,
        )
    }

    LaunchedEffect(active?.id, active?.status, active?.lastResumedAt) {
        if (active == null) {
            elapsed = 0
            return@LaunchedEffect
        }
        elapsed = StateReducer.computeActiveElapsedSec(active)
        if (active.status == "running") {
            while (isActive) {
                delay(1000L)
                elapsed = StateReducer.computeActiveElapsedSec(active)
            }
        }
    }

    val isRunning = active?.status == "running"
    val displaySec = when {
        active != null && active.timerKind == "timer" && active.targetDurationSec != null ->
            maxOf(0, active.targetDurationSec - elapsed)
        active != null -> elapsed
        draftTimerKind == "timer" -> draftMinutes * 60
        else -> 0
    }
    val ringProgress = when {
        active != null && active.timerKind == "timer" && active.targetDurationSec != null ->
            (elapsed.toFloat() / maxOf(1, active.targetDurationSec).toFloat()).coerceIn(0f, 1f)
        active != null ->
            if (dailyGoal.todayMinutes > 0) dailyGoal.todayGoalPercent / 100f else (elapsed % 60) / 60f
        dailyGoal.todayMinutes > 0 ->
            (dailyGoal.todayGoalPercent / 100f).coerceAtLeast(0.05f)
        else -> 1f
    }
    val timerSubtitle = when {
        active != null -> "Прошло: ${Formatters.formatDurationRu(elapsed)} · Отбито: ${active.resistedDistractions}"
        draftTimerKind == "timer" -> "Таймер на $draftMinutes мин"
        else -> "Свободный секундомер"
    }

    GlassCircularTimer(
        clockText = Formatters.formatClock(displaySec),
        progress = ringProgress,
        isRunning = isRunning,
        isPaused = active?.status == "paused",
        subtitle = timerSubtitle,
        modeLabel = active?.modeName ?: selectedMode?.name,
        modifier = Modifier.fillMaxWidth(),
    )

    Spacer(Modifier.height(12.dp))

    if (active != null) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            GlassButton(
                onClick = { if (isRunning) onPauseSession() else onResumeSession() },
                variant = if (isRunning) GlassButtonVariant.SECONDARY else GlassButtonVariant.PRIMARY,
                modifier = Modifier.weight(1f),
            ) {
                Text(
                    text = if (isRunning) "Пауза" else "Продолжить",
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Bold,
                )
            }
            GlassButton(
                onClick = onOpenFinishDialog,
                enabled = elapsed >= 60,
                variant = GlassButtonVariant.NEUTRAL,
                modifier = Modifier.weight(1f),
            ) {
                Text("Завершить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
            }
            GlassButton(
                onClick = onCancelSession,
                variant = GlassButtonVariant.DANGER,
                modifier = Modifier.weight(0.9f),
            ) {
                Text("Сброс", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
            }
        }
    } else {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            GlassButton(
                onClick = { onChangeDraftTimerKind("timer") },
                variant = if (draftTimerKind == "timer") GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                modifier = Modifier.weight(1f),
                minHeight = 40.dp,
            ) {
                Text("Таймер", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
            }
            GlassButton(
                onClick = { onChangeDraftTimerKind("stopwatch") },
                variant = if (draftTimerKind == "stopwatch") GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                modifier = Modifier.weight(1f),
                minHeight = 40.dp,
            ) {
                Text("Секундомер", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
            }
        }

        if (draftTimerKind == "timer") {
            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                for (preset in listOf(25, 45, 60)) {
                    GlassButton(
                        onClick = { onChangeDraftMinutes(preset) },
                        variant = if (draftMinutes == preset) GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1f),
                        minHeight = 36.dp,
                    ) {
                        Text("${preset}м", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                }
                GlassButton(
                    onClick = { onChangeDraftMinutes(minOf(480, draftMinutes + 5)) },
                    variant = GlassButtonVariant.NEUTRAL,
                    minHeight = 36.dp,
                ) {
                    Text("+5м", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        GlassButton(
            onClick = {
                if (selectedMode != null) {
                    onStartSession(selectedMode, draftTimerKind, draftMinutes)
                }
            },
            enabled = selectedMode != null,
            variant = GlassButtonVariant.PRIMARY,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(
                text = "Начать фокус",
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 15.sp,
            )
        }
    }
}
