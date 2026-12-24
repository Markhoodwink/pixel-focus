package ru.markkun.pixelfocus.ui.screens

import android.content.Context
import android.net.Uri
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.CustomCycleConfig
import ru.markkun.pixelfocus.data.CustomSoundTrack
import ru.markkun.pixelfocus.data.DailyGoalProgress
import ru.markkun.pixelfocus.data.DailyWrapUpHelpers
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.SessionReviewInput
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.StudyCycles
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.ActiveCyclePhaseControls
import ru.markkun.pixelfocus.ui.components.AmbientSoundBar
import ru.markkun.pixelfocus.ui.components.BreakRecoverySection
import ru.markkun.pixelfocus.ui.components.EyeReset2020Dialog
import ru.markkun.pixelfocus.ui.components.FocusIcon
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.GlassCircularTimer
import ru.markkun.pixelfocus.ui.components.PhysiologicalSighDialog
import ru.markkun.pixelfocus.ui.components.ProtocolSelectorSection
import ru.markkun.pixelfocus.ui.components.QuietPauseDialog
import ru.markkun.pixelfocus.ui.components.SessionReviewDialog
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FocusScreen(
    uiState: MainUiState,
    onStartSession: (FocusMode, String, Int, String, CustomCycleConfig?, String?) -> Unit,
    onPauseSession: () -> Unit,
    onResumeSession: () -> Unit,
    onCompleteFocusPhase: (Boolean) -> Unit,
    onExtendFocus: (Int) -> Unit,
    onFinishFocusToBreak: () -> Unit,
    onStartBreak: (Int?) -> Unit,
    onStartStandaloneBreak: (Int, String?) -> Unit,
    onFinishStandaloneBreak: () -> Unit,
    onExtendBreak: (Int) -> Unit,
    onStartNextRound: (String?) -> Unit,
    onFinishEarly: (note: String?, focusQuality: Int?) -> Unit,
    onFinishWithReview: (SessionReviewInput) -> Unit,
    onCancelSession: () -> Unit,
    onOpenCreateMode: () -> Unit,
    onOpenDailyWrapUp: () -> Unit = {},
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
    var draftProtocol by remember { mutableStateOf("pomodoro_25_5") }
    var draftCustomCycle by remember { mutableStateOf(StudyCycles.DEFAULT_CUSTOM_CYCLE) }
    var draftCycleGoal by remember { mutableStateOf("") }
    var showFinishNoteDialog by remember { mutableStateOf(false) }
    var recoveryModalMode by remember { mutableStateOf("none") }

    val selectedMode = modes.find { it.id == selectedModeId } ?: modes.firstOrNull()

    LaunchedEffect(selectedMode?.id) {
        if (selectedMode != null) {
            selectedModeId = selectedMode.id
            val resolved = StudyCycles.resolveProtocolFromMode(selectedMode)
            draftProtocol = resolved.protocol
            draftCustomCycle = resolved.customCycle
            draftTimerKind = StudyCycles.getPreset(resolved.protocol).timerKind
            draftMinutes = resolved.durationMinutes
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

    val phase = StudyCycles.resolveSessionPhase(active)
    val isStandaloneBreak = active?.isStandaloneBreak == true && phase == "break"
    val isShieldActive = StudyCycles.isFocusShieldActive(active)
    val isOvertime = StudyCycles.isFocusOvertime(active)

    LaunchedEffect(active?.id, phase) {
        if (active == null || phase != "break") {
            recoveryModalMode = "none"
        }
    }

    val wrapUpStatus = DailyWrapUpHelpers.getStatus(uiState.syncState.dailyWrapUps)
    val morningCue = remember(uiState.syncState.dailyWrapUps) {
        DailyWrapUpHelpers.getMorningFirstStepCue(uiState.syncState.dailyWrapUps)
    }
    val cuePrefs = remember(context) {
        context.getSharedPreferences("pixel_focus_wrapup_prefs", Context.MODE_PRIVATE)
    }
    var dismissedCueDate by remember {
        mutableStateOf(cuePrefs.getString("dismissed_morning_cue_date", null))
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (active == null && morningCue != null && dismissedCueDate != morningCue.first) {
            item(key = "morning_cue", contentType = "morning_cue") {
                val cueShape = remember { RoundedCornerShape(10.dp) }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(cueShape)
                        .background(g.surface, cueShape)
                        .border(1.dp, g.hairline, cueShape)
                        .padding(horizontal = 12.dp, vertical = 9.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Первый шаг на сегодня: ${morningCue.second}",
                        color = g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f).padding(end = 8.dp),
                    )
                    Text(
                        text = "×",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 16.sp,
                        modifier = Modifier
                            .clickable {
                                dismissedCueDate = morningCue.first
                                cuePrefs.edit().putString("dismissed_morning_cue_date", morningCue.first).apply()
                            }
                            .padding(horizontal = 4.dp),
                    )
                }
            }
        }

        item(key = "hero_timer", contentType = "hero_timer") {
            GlassCard(active = isShieldActive) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        modifier = Modifier.weight(1f).padding(end = 8.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val headerIcon = active?.modeIcon ?: selectedMode?.icon
                        if (headerIcon != null) {
                            FocusIcon(id = headerIcon, sizeDp = 16.dp, tint = g.textMuted)
                        }
                        Text(
                            text = if (isStandaloneBreak) {
                                "Свободный отдых"
                            } else {
                                active?.modeName ?: selectedMode?.let { "Режим: ${it.name}" } ?: "Таймер фокуса"
                            },
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 15.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    val (statusLabel, statusDotColor) = when {
                        active == null -> "Готов" to g.textMuted
                        phase == "awaiting_break" -> "Раунд завершён" to g.success
                        isStandaloneBreak && active.status == "running" -> "Отдых" to g.success
                        isStandaloneBreak -> "Пауза отдыха" to g.warning
                        phase == "break" && active.status == "running" -> "Перерыв" to g.success
                        phase == "break" -> "Пауза перерыва" to g.warning
                        phase == "awaiting_next_focus" -> "Перерыв окончен" to g.success
                        isOvertime && active.status == "running" -> "Доп. время" to g.warning
                        isOvertime -> "Пауза · Доп. время" to g.warning
                        active.status == "running" -> "Идёт фокус" to g.accent
                        else -> "На паузе" to g.warning
                    }
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val wrapShape = remember { RoundedCornerShape(7.dp) }
                        Row(
                            modifier = Modifier
                                .clip(wrapShape)
                                .border(1.dp, g.hairline, wrapShape)
                                .clickable(onClick = onOpenDailyWrapUp)
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            if (wrapUpStatus.showPendingDot) {
                                Box(
                                    modifier = Modifier
                                        .size(5.dp)
                                        .clip(CircleShape)
                                        .background(g.textSecondary),
                                )
                            }
                            Text(
                                text = if (wrapUpStatus.isSavedToday) "Итоги ✓" else "Итоги дня",
                                color = if (wrapUpStatus.isSavedToday) g.success else g.textSecondary,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 11.sp,
                                maxLines = 1,
                            )
                        }

                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(6.dp)
                                    .clip(CircleShape)
                                    .background(statusDotColor),
                            )
                            Text(
                                text = statusLabel,
                                color = if (active == null) g.textMuted else statusDotColor,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                maxLines = 1,
                            )
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))

                LiveSessionTimerDisplay(
                    active = active,
                    draftTimerKind = draftTimerKind,
                    draftMinutes = draftMinutes,
                    draftProtocol = draftProtocol,
                    draftCustomCycle = draftCustomCycle,
                    draftCycleGoal = draftCycleGoal,
                    selectedMode = selectedMode,
                    dailyGoal = uiState.dailyGoal,
                    onSelectProtocol = { nextProto ->
                        draftProtocol = nextProto
                        val preset = StudyCycles.getPreset(nextProto)
                        draftTimerKind = preset.timerKind
                        if (nextProto == "custom_cycle") {
                            draftMinutes = draftCustomCycle.focusMin
                        } else {
                            preset.config?.let { draftMinutes = it.focusMin }
                        }
                    },
                    onChangeCustomCycle = { nextCfg ->
                        draftCustomCycle = nextCfg
                        if (draftProtocol == "custom_cycle") {
                            draftMinutes = nextCfg.focusMin
                        }
                    },
                    onChangeCycleGoal = { draftCycleGoal = it },
                    onStartSession = onStartSession,
                    onPauseSession = onPauseSession,
                    onResumeSession = onResumeSession,
                    onCompleteFocusPhase = onCompleteFocusPhase,
                    onExtendFocus = onExtendFocus,
                    onFinishFocusToBreak = onFinishFocusToBreak,
                    onStartBreak = onStartBreak,
                    onStartStandaloneBreak = onStartStandaloneBreak,
                    onFinishStandaloneBreak = onFinishStandaloneBreak,
                    onExtendBreak = onExtendBreak,
                    onStartNextRound = onStartNextRound,
                    onOpenFinishDialog = { showFinishNoteDialog = true },
                    onCancelSession = onCancelSession,
                )
            }
        }

        if (active != null && phase == "break") {
            item(key = "break_recovery", contentType = "break_recovery") {
                BreakRecoverySection(
                    customBreakIdeas = uiState.syncState.settings.customBreakIdeas,
                    onOpenQuietPause = { recoveryModalMode = "quiet" },
                    onOpenBreathing = { recoveryModalMode = "breathing" },
                    onOpenEyeReset = { recoveryModalMode = "eyes" },
                )
            }
        }

        item(key = "quick_modes", contentType = "quick_modes") {
            GlassCard(contentPadding = PaddingValues(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Ваши режимы",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 15.sp,
                    )
                    GlassButton(
                        onClick = onOpenCreateMode,
                        variant = GlassButtonVariant.NEUTRAL,
                        minHeight = 32.dp,
                    ) {
                        Text("+ Новый режим", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp)
                    }
                }

                Spacer(Modifier.height(10.dp))

                if (modes.isEmpty()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(g.surfaceRaised)
                            .border(1.dp, g.hairline, RoundedCornerShape(10.dp))
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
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
                            Text("+ Создать", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        }
                    }
                } else {
                    val chipShape = remember { RoundedCornerShape(8.dp) }
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        for (mode in modes) {
                            val selected = selectedMode?.id == mode.id
                            val modeProto = StudyCycles.resolveProtocolFromMode(mode)
                            val protoTag = when (modeProto.protocol) {
                                "stopwatch" -> "∞"
                                "custom_cycle" -> "${modeProto.durationMinutes}м"
                                else -> StudyCycles.formatProtocolShortLabel(modeProto.protocol)
                            }
                            Row(
                                modifier = Modifier
                                    .clip(chipShape)
                                    .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                    .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                    .clickable(enabled = active == null) { selectedModeId = mode.id }
                                    .padding(horizontal = 10.dp, vertical = 7.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                FocusIcon(
                                    id = mode.icon,
                                    sizeDp = 15.dp,
                                    tint = if (selected) g.chipActiveText else g.textMuted,
                                )
                                Text(
                                    text = mode.name,
                                    color = if (selected) g.chipActiveText else g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 13.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = protoTag,
                                    color = g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                )
                            }
                        }
                    }
                }
            }
        }

        item(key = "ambient_sound", contentType = "ambient_sound") {
            GlassCard(contentPadding = PaddingValues(16.dp)) {
                AmbientSoundBar(
                    sound = uiState.syncState.settings.ambientSound,
                    volume = uiState.syncState.settings.ambientVolume,
                    customSounds = uiState.syncState.customSounds,
                    onSelectSound = onSelectAmbientSound,
                    onChangeVolume = onChangeAmbientVolume,
                    onAddCustomSound = { audioPickerLauncher.launch(arrayOf("audio/*")) },
                    embedded = true,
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
                        Text(
                            text = "Цель дня",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 12.sp,
                        )
                        Text(
                            text = "${uiState.dailyGoal.todayGoalPercent}%",
                            color = if (uiState.dailyGoal.todayGoalCompleted) g.success else g.accent,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 12.sp,
                        )
                    }
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${uiState.dailyGoal.todayMinutes}/${uiState.dailyGoal.goalMinutes} мин",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 17.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = if (uiState.dailyGoal.todayGoalCompleted) "Выполнена" else "В процессе",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                        maxLines = 1,
                    )
                }
                GlassCard(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Серия (акт. / цель)",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${uiState.honestAnalytics.streaks.activityStreakDays} / ${uiState.honestAnalytics.streaks.goalStreakDays} дн",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 17.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = "≥30м · рек. ${uiState.honestAnalytics.streaks.bestActivityStreakDays}/${uiState.honestAnalytics.streaks.bestGoalStreakDays}",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                        maxLines = 1,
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
                    Text(
                        text = "Дисциплина",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${uiState.stats.discipline.cleanPercent}% чистых",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 17.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = "Отбито: ${uiState.stats.discipline.resistedCount}",
                        color = g.success,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                        maxLines = 1,
                    )
                }
                GlassCard(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { onGoToStats() },
                ) {
                    Text(
                        text = "Статистика →",
                        color = g.accent,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = Formatters.formatDurationRu(uiState.stats.todaySec),
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 17.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = uiState.syncStatus.status.labelRu,
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                        maxLines = 1,
                    )
                }
            }
        }
    }

    if (showFinishNoteDialog) {
        val activeMode = active?.let { sess -> modes.find { it.id == sess.modeId } } ?: selectedMode
        SessionReviewDialog(
            mode = activeMode,
            modeNameFallback = active?.modeName ?: selectedMode?.name ?: "",
            onDismiss = { showFinishNoteDialog = false },
            onSave = { review ->
                showFinishNoteDialog = false
                onFinishWithReview(review)
            },
            onSaveDraft = { partial ->
                showFinishNoteDialog = false
                onFinishWithReview(partial.copy(isDraft = true))
            },
        )
    }

    if (active != null && phase == "break") {
        when (recoveryModalMode) {
            "quiet" -> QuietPauseDialog(
                activeSession = active,
                onDismiss = { recoveryModalMode = "none" },
            )
            "breathing" -> PhysiologicalSighDialog(
                onDismiss = { recoveryModalMode = "none" },
            )
            "eyes" -> EyeReset2020Dialog(
                onDismiss = { recoveryModalMode = "none" },
            )
        }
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
    draftProtocol: String,
    draftCustomCycle: CustomCycleConfig,
    draftCycleGoal: String,
    selectedMode: FocusMode?,
    dailyGoal: DailyGoalProgress,
    onSelectProtocol: (String) -> Unit,
    onChangeCustomCycle: (CustomCycleConfig) -> Unit,
    onChangeCycleGoal: (String) -> Unit,
    onStartSession: (FocusMode, String, Int, String, CustomCycleConfig?, String?) -> Unit,
    onPauseSession: () -> Unit,
    onResumeSession: () -> Unit,
    onCompleteFocusPhase: (Boolean) -> Unit,
    onExtendFocus: (Int) -> Unit,
    onFinishFocusToBreak: () -> Unit,
    onStartBreak: (Int?) -> Unit,
    onStartStandaloneBreak: (Int, String?) -> Unit,
    onFinishStandaloneBreak: () -> Unit,
    onExtendBreak: (Int) -> Unit,
    onStartNextRound: (String?) -> Unit,
    onOpenFinishDialog: () -> Unit,
    onCancelSession: () -> Unit,
) {
    var phaseElapsed by remember(
        active?.id,
        active?.status,
        active?.phase,
        active?.accumulatedElapsedSec,
        active?.phaseAccumulatedSec,
        active?.lastResumedAt,
        active?.phaseStartedAt,
    ) {
        mutableIntStateOf(
            if (active != null) StateReducer.computePhaseElapsedSec(active) else 0,
        )
    }

    LaunchedEffect(
        active?.id,
        active?.status,
        active?.phase,
        active?.lastResumedAt,
        active?.phaseStartedAt,
    ) {
        if (active == null) {
            phaseElapsed = 0
            return@LaunchedEffect
        }
        phaseElapsed = StateReducer.computePhaseElapsedSec(active)
        val phase = StudyCycles.resolveSessionPhase(active)
        if (active.status == "running" && (phase == "focus" || phase == "break")) {
            while (isActive) {
                delay(1000L)
                phaseElapsed = StateReducer.computePhaseElapsedSec(active)
            }
        }
    }

    val phase = StudyCycles.resolveSessionPhase(active)
    val isStandaloneBreak = active?.isStandaloneBreak == true && phase == "break"
    val activeProtocol = active?.let { StudyCycles.resolveSessionProtocol(it) } ?: draftProtocol
    val isRunning = active?.status == "running"
    val isOvertime = StudyCycles.isFocusOvertime(active)

    val displaySec = when {
        active == null -> if (draftTimerKind == "timer") draftMinutes * 60 else 0
        phase == "awaiting_break" -> active.phaseTargetSec ?: 300
        phase == "awaiting_next_focus" -> 0
        phase == "break" -> maxOf(0, (active.phaseTargetSec ?: 300) - phaseElapsed)
        active.timerKind == "timer" && active.targetDurationSec != null ->
            maxOf(0, (active.phaseTargetSec ?: active.targetDurationSec) - phaseElapsed)
        else -> phaseElapsed
    }

    val ringProgress = when {
        active == null -> if (dailyGoal.todayMinutes > 0) {
            (dailyGoal.todayGoalPercent / 100f).coerceAtLeast(0.05f)
        } else {
            1f
        }
        phase == "awaiting_break" || phase == "awaiting_next_focus" -> 1f
        phase == "break" -> {
            val target = maxOf(1, active.phaseTargetSec ?: 300)
            (phaseElapsed.toFloat() / target.toFloat()).coerceIn(0f, 1f)
        }
        active.timerKind == "timer" && (active.phaseTargetSec ?: active.targetDurationSec) != null -> {
            val target = maxOf(1, active.phaseTargetSec ?: active.targetDurationSec ?: 1)
            (phaseElapsed.toFloat() / target.toFloat()).coerceIn(0f, 1f)
        }
        else -> if (dailyGoal.todayMinutes > 0) dailyGoal.todayGoalPercent / 100f else (phaseElapsed % 60) / 60f
    }

    val timerSubtitle = when {
        active == null -> when (draftProtocol) {
            "flowmodoro" -> "Flowmodoro · отдых 1/5 от времени фокуса"
            "stopwatch" -> "Свободный секундомер"
            else -> "Фокус $draftMinutes мин · ${StudyCycles.formatProtocolShortLabel(draftProtocol)}"
        }
        phase == "awaiting_break" ->
            "Раунд завершён (${Formatters.formatDurationRu(active.accumulatedElapsedSec)}) · можно начать перерыв"
        isStandaloneBreak ->
            "Свободный отдых"
        phase == "break" ->
            "Перерыв · щит и звук временно на паузе"
        phase == "awaiting_next_focus" ->
            "Перерыв завершён · можно начинать следующий раунд"
        isOvertime ->
            "Доп. время (+${(active.overtimeAddedSec ?: 0) / 60} мин) · Всего: ${Formatters.formatDurationRu(phaseElapsed)}"
        else ->
            "Прошло: ${Formatters.formatDurationRu(phaseElapsed)} · Отбито: ${active.resistedDistractions}"
    }

    val roundBadge = active?.let { sess ->
        val r = maxOf(1, sess.roundIndex ?: 1)
        if (isStandaloneBreak) {
            "Отдых"
        } else if (isOvertime) {
            val total = sess.totalRounds?.let { "/$it" } ?: ""
            "Раунд $r$total · Доп. время"
        } else if (activeProtocol == "stopwatch" && r == 1) {
            StudyCycles.formatProtocolShortLabel(activeProtocol)
        } else {
            val total = sess.totalRounds?.let { "/$it" } ?: ""
            "Раунд $r$total"
        }
    }

    GlassCircularTimer(
        clockText = Formatters.formatClock(displaySec),
        progress = ringProgress,
        isRunning = isRunning,
        isPaused = active?.status == "paused",
        subtitle = timerSubtitle,
        modeLabel = active?.modeName ?: selectedMode?.name,
        phase = phase,
        isOvertime = isOvertime,
        isStandaloneBreak = isStandaloneBreak,
        roundBadge = roundBadge,
        cycleGoal = active?.cycleGoal,
        modifier = Modifier.fillMaxWidth(),
    )

    Spacer(Modifier.height(12.dp))

    if (active != null) {
        ActiveCyclePhaseControls(
            active = active,
            elapsedSec = phaseElapsed,
            onPauseSession = onPauseSession,
            onResumeSession = onResumeSession,
            onCompleteFocusPhase = onCompleteFocusPhase,
            onExtendFocus = onExtendFocus,
            onFinishFocusToBreak = onFinishFocusToBreak,
            onStartBreak = onStartBreak,
            onFinishStandaloneBreak = onFinishStandaloneBreak,
            onExtendBreak = onExtendBreak,
            onStartNextRound = onStartNextRound,
            onOpenFinishDialog = onOpenFinishDialog,
            onCancelSession = onCancelSession,
        )
    } else {
        ProtocolSelectorSection(
            selectedProtocol = draftProtocol,
            customCycle = draftCustomCycle,
            cycleGoal = draftCycleGoal,
            onSelectProtocol = onSelectProtocol,
            onChangeCustomCycle = onChangeCustomCycle,
            onChangeCycleGoal = onChangeCycleGoal,
            showGoalInput = true,
        )

        Spacer(Modifier.height(10.dp))

        GlassButton(
            onClick = {
                if (selectedMode != null) {
                    val goalToStart = draftCycleGoal.trim().ifEmpty { null }
                    onStartSession(
                        selectedMode,
                        draftTimerKind,
                        draftMinutes,
                        draftProtocol,
                        if (draftProtocol == "custom_cycle") draftCustomCycle else null,
                        goalToStart,
                    )
                }
            },
            enabled = selectedMode != null,
            variant = GlassButtonVariant.PRIMARY,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(
                text = "Начать фокус",
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 15.sp,
            )
        }

        Spacer(Modifier.height(8.dp))

        val g = LocalGlassColors.current
        val breakChipShape = remember { RoundedCornerShape(8.dp) }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Отдых",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 12.sp,
                modifier = Modifier.padding(end = 2.dp),
            )
            for (mins in listOf(5, 10, 15, 20)) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(breakChipShape)
                        .background(g.surfaceRaised, breakChipShape)
                        .border(1.dp, g.hairline, breakChipShape)
                        .clickable { onStartStandaloneBreak(mins * 60, selectedMode?.id) }
                        .padding(vertical = 7.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = "${mins}м",
                        color = g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                        maxLines = 1,
                    )
                }
            }
        }
    }
}
