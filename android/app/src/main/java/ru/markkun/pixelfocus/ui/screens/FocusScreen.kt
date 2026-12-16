package ru.markkun.pixelfocus.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.LocalTime
import kotlin.random.Random
import kotlinx.coroutines.delay
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.MascotDialogueCategory
import ru.markkun.pixelfocus.data.MascotDialogues
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.AmbientSoundBar
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.GlassCircularTimer
import ru.markkun.pixelfocus.ui.components.MascotMicroScene
import ru.markkun.pixelfocus.ui.components.MascotMood
import ru.markkun.pixelfocus.ui.components.MascotPanel
import ru.markkun.pixelfocus.ui.components.MascotWardrobeDialog
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelButton
import ru.markkun.pixelfocus.ui.components.PixelButtonVariant
import ru.markkun.pixelfocus.ui.components.PixelCard
import ru.markkun.pixelfocus.ui.components.PixelIcon
import ru.markkun.pixelfocus.ui.components.PixelSceneBanner
import ru.markkun.pixelfocus.ui.components.SceneMascotConfig
import ru.markkun.pixelfocus.ui.components.SessionNoteDialog
import ru.markkun.pixelfocus.ui.components.SmoothSceneBanner
import ru.markkun.pixelfocus.ui.components.rememberIsGlassStyle
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily
import ru.markkun.pixelfocus.ui.theme.PressStartFontFamily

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
    onRenameMascot: (String) -> Unit,
    onCustomizeMascot: (flameColor: String?, accessory: String?) -> Unit,
    onFeedMascot: () -> Unit,
    onSelectAmbientSound: (String) -> Unit,
    onChangeAmbientVolume: (Double) -> Unit,
    onGoToStats: () -> Unit,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val modes = uiState.syncState.modes
    val active = uiState.syncState.activeSession
    val mascot = uiState.syncState.mascot
    val mascotProgress = uiState.mascotProgress

    var selectedModeId by remember { mutableStateOf<String?>(null) }
    var draftTimerKind by remember { mutableStateOf("timer") }
    var draftMinutes by remember { mutableIntStateOf(25) }
    var wardrobeOpen by remember { mutableStateOf(false) }
    var showFinishNoteDialog by remember { mutableStateOf(false) }

    var speechText by remember { mutableStateOf<String?>(null) }
    var speechToken by remember { mutableIntStateOf(0) }
    var moodOverride by remember { mutableStateOf<MascotMood?>(null) }
    var moodToken by remember { mutableIntStateOf(0) }
    var microScene by remember { mutableStateOf(MascotMicroScene.NONE) }
    var pokeTick by remember { mutableIntStateOf(0) }
    var dialogueSeed by remember { mutableIntStateOf(0) }
    val clickTimestamps = remember { mutableListOf<Long>() }

    var prevSessionsCount by remember { mutableIntStateOf(uiState.syncState.sessions.size) }
    var prevResistedCount by remember {
        mutableIntStateOf(uiState.syncState.distractionEvents.count { it.action == "resisted" })
    }

    fun showBubble(text: String) {
        speechText = text
        speechToken += 1
    }

    fun triggerMood(mood: MascotMood) {
        moodOverride = mood
        moodToken += 1
    }

    LaunchedEffect(speechToken) {
        if (speechToken > 0 && speechText != null) {
            delay(4500L)
            speechText = null
        }
    }

    LaunchedEffect(moodToken) {
        if (moodToken > 0 && moodOverride != null) {
            delay(2600L)
            moodOverride = null
        }
    }

    LaunchedEffect(uiState.syncState.sessions.size) {
        val count = uiState.syncState.sessions.size
        if (count > prevSessionsCount) {
            val latest = uiState.syncState.sessions.firstOrNull()
            if (latest != null && latest.status != "cancelled" && latest.status != "broken") {
                dialogueSeed += 1
                triggerMood(MascotMood.CELEBRATING)
                showBubble(MascotDialogues.pickMascotDialogue(MascotDialogueCategory.SESSION_COMPLETE, dialogueSeed))
            }
        }
        prevSessionsCount = count
    }

    LaunchedEffect(uiState.syncState.distractionEvents) {
        val resisted = uiState.syncState.distractionEvents.count { it.action == "resisted" }
        if (resisted > prevResistedCount) {
            dialogueSeed += 1
            showBubble(MascotDialogues.pickMascotDialogue(MascotDialogueCategory.DISTRACTION_RESISTED, dialogueSeed))
        }
        prevResistedCount = resisted
    }

    val isRunning = active?.status == "running"
    LaunchedEffect(isRunning) {
        if (!isRunning) {
            microScene = MascotMicroScene.NONE
            return@LaunchedEffect
        }
        val candidates = listOf(
            MascotMicroScene.BOOK,
            MascotMicroScene.MARSHMALLOW,
            MascotMicroScene.SPARK_CATCH,
            MascotMicroScene.WINK,
        )
        while (true) {
            delay(60_000L + Random.nextLong(60_000L))
            microScene = candidates[Random.nextInt(candidates.size)]
            delay(14_000L)
            microScene = MascotMicroScene.NONE
        }
    }

    val handlePoke: () -> Unit = {
        val now = System.currentTimeMillis()
        clickTimestamps.removeAll { now - it > 2200L }
        clickTimestamps.add(now)
        pokeTick += 1
        dialogueSeed += 1

        if (clickTimestamps.size >= 5) {
            clickTimestamps.clear()
            triggerMood(MascotMood.TICKLED)
            showBubble(MascotDialogues.pickMascotDialogue(MascotDialogueCategory.POKE_SPAM, dialogueSeed))
        } else if (isRunning) {
            val cat = when (mascotProgress.heatTier.id) {
                "hyperfocus" -> MascotDialogueCategory.FOCUS_HYPER
                "steady" -> MascotDialogueCategory.FOCUS_STEADY
                else -> MascotDialogueCategory.FOCUS_WARMUP
            }
            val line = if (dialogueSeed % 2 == 0) {
                MascotDialogues.pickMascotDialogue(MascotDialogueCategory.POKE_SINGLE, dialogueSeed)
            } else {
                MascotDialogues.pickMascotDialogue(cat, dialogueSeed)
            }
            showBubble(line)
        } else {
            val timeCat = MascotDialogues.getTimeOfDayCategory(LocalTime.now().hour)
            val line = if (dialogueSeed % 3 == 0) {
                MascotDialogues.pickMascotDialogue(timeCat, dialogueSeed)
            } else {
                MascotDialogues.pickMascotDialogue(MascotDialogueCategory.POKE_SINGLE, dialogueSeed)
            }
            showBubble(line)
        }
    }

    val baseMood = when {
        active == null -> if (MascotDialogues.getTimeOfDayCategory(LocalTime.now().hour) == MascotDialogueCategory.NIGHT_TIME) {
            MascotMood.SLEEPING
        } else {
            MascotMood.IDLE
        }
        active.status == "paused" -> MascotMood.PAUSED
        else -> MascotMood.FOCUS
    }
    val effectiveMood = moodOverride ?: baseMood
    val effectiveMicroScene = if (effectiveMood == MascotMood.FOCUS) microScene else MascotMicroScene.NONE

    val selectedMode = modes.find { it.id == selectedModeId } ?: modes.firstOrNull()

    LaunchedEffect(selectedMode?.id) {
        if (selectedMode != null) {
            selectedModeId = selectedMode.id
            draftTimerKind = selectedMode.defaultTimerKind
            draftMinutes = selectedMode.defaultDurationMinutes
        }
    }

    val sceneConfig = SceneMascotConfig(
        name = mascot.name,
        stageId = mascotProgress.stage.id,
        heatTier = mascotProgress.heatTier.id,
        flameColor = mascot.flameColor,
        accessory = mascot.accessory,
        mood = effectiveMood,
        microScene = effectiveMicroScene,
        speechText = speechText,
        pokeTick = pokeTick,
        onPoke = handlePoke,
    )

    if (isGlass) {
        val elapsed = if (active != null) StateReducer.computeActiveElapsedSec(active, uiState.nowMs) else 0
        val remaining = if (active != null) StateReducer.computeRemainingSec(active, uiState.nowMs) else null
        val displaySec = when {
            active != null && active.timerKind == "timer" -> remaining ?: 0
            active != null -> elapsed
            draftTimerKind == "timer" -> draftMinutes * 60
            else -> 0
        }
        val ringProgress = when {
            active != null && active.timerKind == "timer" && active.targetDurationSec != null ->
                (elapsed.toFloat() / maxOf(1, active.targetDurationSec).toFloat()).coerceIn(0f, 1f)
            active != null ->
                if (uiState.dailyGoal.todayMinutes > 0) uiState.dailyGoal.todayGoalPercent / 100f else (elapsed % 60) / 60f
            uiState.dailyGoal.todayMinutes > 0 ->
                (uiState.dailyGoal.todayGoalPercent / 100f).coerceAtLeast(0.05f)
            else -> 1f
        }
        val timerSubtitle = when {
            active != null -> "Прошло: ${Formatters.formatDurationRu(elapsed)} · Отбито: ${active.resistedDistractions}"
            draftTimerKind == "timer" -> "Таймер на $draftMinutes мин"
            else -> "Свободный секундомер"
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            // Hero Luminous Circular Timer Card (always visible even with 0 modes)
            GlassCard(active = isRunning) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = active?.modeName ?: selectedMode?.let { "Режим: ${it.name}" } ?: "Таймер фокуса",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                    PixelBadge(
                        text = when {
                            isRunning -> "Идёт фокус"
                            active?.status == "paused" -> "На паузе"
                            else -> "Готов"
                        },
                        tone = when {
                            isRunning -> PixelBadgeTone.ACCENT
                            active?.status == "paused" -> PixelBadgeTone.WARNING
                            else -> PixelBadgeTone.NEUTRAL
                        },
                    )
                }

                Spacer(Modifier.height(10.dp))

                GlassCircularTimer(
                    clockText = Formatters.formatClock(displaySec),
                    progress = ringProgress,
                    isRunning = isRunning,
                    isPaused = active?.status == "paused",
                    subtitle = timerSubtitle,
                    modeLabel = active?.modeName ?: selectedMode?.name,
                    heatTierLabel = if (isRunning) mascotProgress.heatTier.label else null,
                    modifier = Modifier.fillMaxWidth(),
                )

                Spacer(Modifier.height(12.dp))

                if (active != null) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        PixelButton(
                            onClick = { if (isRunning) onPauseSession() else onResumeSession() },
                            variant = if (isRunning) PixelButtonVariant.SECONDARY else PixelButtonVariant.PRIMARY,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(
                                text = if (isRunning) "Пауза" else "Продолжить",
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        PixelButton(
                            onClick = { showFinishNoteDialog = true },
                            enabled = elapsed >= 60,
                            variant = PixelButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Завершить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                        }
                        PixelButton(
                            onClick = onCancelSession,
                            variant = PixelButtonVariant.DANGER,
                            modifier = Modifier.weight(0.9f),
                        ) {
                            Text("Сброс", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                        }
                    }
                } else {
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
                                text = "Создайте свой первый режим",
                                color = g.textMuted,
                                fontFamily = GlassFontFamily,
                                fontSize = 13.sp,
                                modifier = Modifier.weight(1f),
                            )
                            PixelButton(
                                onClick = onOpenCreateMode,
                                variant = PixelButtonVariant.PRIMARY,
                                minHeight = 38.dp,
                            ) {
                                Text("+ Создать", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }
                        }
                    } else {
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            for (mode in modes) {
                                val selected = selectedMode?.id == mode.id
                                val chipShape = RoundedCornerShape(12.dp)
                                Row(
                                    modifier = Modifier
                                        .clip(chipShape)
                                        .background(if (selected) g.accent.copy(alpha = 0.22f) else g.insetBg, chipShape)
                                        .border(1.dp, if (selected) g.accent else g.borderBottom, chipShape)
                                        .clickable { selectedModeId = mode.id }
                                        .padding(horizontal = 10.dp, vertical = 7.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    PixelIcon(id = mode.icon, sizeDp = 15.dp)
                                    Text(
                                        text = mode.name,
                                        color = g.text,
                                        fontFamily = GlassFontFamily,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 13.sp,
                                    )
                                }
                            }
                            PixelButton(
                                onClick = onOpenCreateMode,
                                variant = PixelButtonVariant.NEUTRAL,
                                minHeight = 34.dp,
                            ) {
                                Text("+ Новый", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        PixelButton(
                            onClick = { draftTimerKind = "timer" },
                            variant = if (draftTimerKind == "timer") PixelButtonVariant.SECONDARY else PixelButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                            minHeight = 40.dp,
                        ) {
                            Text("Таймер", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        }
                        PixelButton(
                            onClick = { draftTimerKind = "stopwatch" },
                            variant = if (draftTimerKind == "stopwatch") PixelButtonVariant.SECONDARY else PixelButtonVariant.NEUTRAL,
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
                                PixelButton(
                                    onClick = { draftMinutes = preset },
                                    variant = if (draftMinutes == preset) PixelButtonVariant.SECONDARY else PixelButtonVariant.NEUTRAL,
                                    modifier = Modifier.weight(1f),
                                    minHeight = 36.dp,
                                ) {
                                    Text("${preset}м", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                }
                            }
                            PixelButton(
                                onClick = { draftMinutes = minOf(480, draftMinutes + 5) },
                                variant = PixelButtonVariant.NEUTRAL,
                                minHeight = 36.dp,
                            ) {
                                Text("+5м", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            }
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    PixelButton(
                        onClick = {
                            if (selectedMode != null) {
                                onStartSession(selectedMode, draftTimerKind, draftMinutes)
                            }
                        },
                        enabled = selectedMode != null,
                        variant = PixelButtonVariant.PRIMARY,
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

                Spacer(Modifier.height(10.dp))

                AmbientSoundBar(
                    sound = uiState.syncState.settings.ambientSound,
                    volume = uiState.syncState.settings.ambientVolume,
                    onSelectSound = onSelectAmbientSound,
                    onChangeVolume = onChangeAmbientVolume,
                )
            }

            // Living Mascot Glass Terrarium
            SmoothSceneBanner(
                themeId = uiState.syncState.settings.themeId,
                colorScheme = uiState.syncState.settings.colorScheme,
                isActive = isRunning,
                mascot = sceneConfig,
            )

            MascotPanel(
                mascot = mascot,
                progress = mascotProgress,
                mood = effectiveMood,
                microScene = effectiveMicroScene,
                isFocusing = isRunning,
                speechText = speechText,
                pokeTick = pokeTick,
                onPoke = handlePoke,
                onFeed = {
                    if (mascot.treats > 0) {
                        dialogueSeed += 1
                        triggerMood(MascotMood.EATING)
                        showBubble(MascotDialogues.pickMascotDialogue(MascotDialogueCategory.FEED, dialogueSeed))
                        onFeedMascot()
                    }
                },
                onOpenWardrobe = { wardrobeOpen = true },
            )

            // Tight 2x2 Bento KPI Strip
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
                        PixelBadge(
                            text = "${uiState.dailyGoal.todayGoalPercent}%",
                            tone = if (uiState.dailyGoal.todayGoalCompleted) PixelBadgeTone.SUCCESS else PixelBadgeTone.ACCENT,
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
                    Text("Серия дней", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 12.sp)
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

        if (showFinishNoteDialog) {
            SessionNoteDialog(
                onDismiss = { showFinishNoteDialog = false },
                onConfirm = { note ->
                    showFinishNoteDialog = false
                    onFinishEarly(note)
                },
            )
        }

        if (wardrobeOpen) {
            MascotWardrobeDialog(
                mascot = mascot,
                progress = mascotProgress,
                mood = effectiveMood,
                onDismiss = { wardrobeOpen = false },
                onRename = onRenameMascot,
                onCustomize = onCustomizeMascot,
            )
        }
        return
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        PixelSceneBanner(
            themeId = uiState.syncState.settings.themeId,
            colorScheme = uiState.syncState.settings.colorScheme,
            isActive = active?.status == "running",
            mascot = sceneConfig,
        )

        MascotPanel(
            mascot = mascot,
            progress = mascotProgress,
            mood = effectiveMood,
            microScene = effectiveMicroScene,
            isFocusing = active?.status == "running",
            speechText = speechText,
            pokeTick = pokeTick,
            onPoke = handlePoke,
            onFeed = {
                if (mascot.treats > 0) {
                    dialogueSeed += 1
                    triggerMood(MascotMood.EATING)
                    showBubble(MascotDialogues.pickMascotDialogue(MascotDialogueCategory.FEED, dialogueSeed))
                    onFeedMascot()
                }
            },
            onOpenWardrobe = { wardrobeOpen = true },
        )

        if (active != null) {
            val elapsed = StateReducer.computeActiveElapsedSec(active, uiState.nowMs)
            val remaining = StateReducer.computeRemainingSec(active, uiState.nowMs)
            val displaySec = if (active.timerKind == "timer") remaining ?: 0 else elapsed

            PixelCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        PixelIcon(id = active.modeIcon, sizeDp = 22.dp)
                        Text(
                            text = active.modeName,
                            color = c.text,
                            fontFamily = PixelifyFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 18.sp,
                        )
                    }
                    PixelBadge(
                        text = if (active.status == "running") "Идёт фокус" else "Пауза",
                        tone = if (active.status == "running") PixelBadgeTone.ACCENT else PixelBadgeTone.WARNING,
                    )
                }

                Spacer(Modifier.height(14.dp))

                Text(
                    text = Formatters.formatClock(displaySec),
                    color = c.text,
                    fontFamily = PressStartFontFamily,
                    fontSize = 30.sp,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )

                Spacer(Modifier.height(8.dp))

                Text(
                    text = if (active.timerKind == "timer") {
                        "Обратный отсчёт · прошло ${Formatters.formatDurationRu(elapsed)}"
                    } else {
                        "Секундомер · чистая сессия"
                    },
                    color = c.textMuted,
                    fontFamily = PixelifyFontFamily,
                    fontSize = 14.sp,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )

                Spacer(Modifier.height(14.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    PixelButton(
                        onClick = {
                            if (active.status == "running") onPauseSession() else onResumeSession()
                        },
                        variant = PixelButtonVariant.SECONDARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = if (active.status == "running") "Пауза" else "Продолжить",
                            fontFamily = PixelifyFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                        )
                    }

                    PixelButton(
                        onClick = { showFinishNoteDialog = true },
                        variant = PixelButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = "Завершить",
                            fontFamily = PixelifyFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                        )
                    }
                }

                Spacer(Modifier.height(8.dp))

                PixelButton(
                    onClick = onCancelSession,
                    variant = PixelButtonVariant.NEUTRAL,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = "Отменить сессию",
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                    )
                }
            }
        } else if (modes.isEmpty()) {
            PixelCard {
                Text(
                    text = "Добро пожаловать в PixelFocus!",
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 19.sp,
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Здесь нет навязанных шаблонов — создайте свой первый режим фокуса для учёбы, кода, чтения или проекта.",
                    color = c.textMuted,
                    fontFamily = PixelifyFontFamily,
                    fontSize = 15.sp,
                )
                Spacer(Modifier.height(12.dp))
                PixelButton(
                    onClick = onOpenCreateMode,
                    variant = PixelButtonVariant.PRIMARY,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = "+ Создать режим",
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp,
                    )
                }
            }
        } else {
            PixelCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Режим фокуса",
                        color = c.text,
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 17.sp,
                    )
                    PixelButton(
                        onClick = onOpenCreateMode,
                        variant = PixelButtonVariant.NEUTRAL,
                    ) {
                        Text(
                            text = "+ Новый",
                            fontFamily = PixelifyFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                        )
                    }
                }

                Spacer(Modifier.height(10.dp))

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    for (mode in modes) {
                        val isSelected = selectedMode?.id == mode.id
                        Row(
                            modifier = Modifier
                                .defaultMinSize(minHeight = 48.dp)
                                .background(if (isSelected) c.headerBg else c.bgAlt)
                                .border(2.dp, if (isSelected) c.accent else c.border)
                                .clickable { selectedModeId = mode.id }
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            PixelIcon(id = mode.icon, sizeDp = 18.dp)
                            Text(
                                text = mode.name,
                                color = c.text,
                                fontFamily = PixelifyFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                            )
                        }
                    }
                }

                if (selectedMode != null) {
                    Spacer(Modifier.height(14.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        PixelButton(
                            onClick = { draftTimerKind = "timer" },
                            variant = if (draftTimerKind == "timer") PixelButtonVariant.SECONDARY else PixelButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(
                                text = "Таймер",
                                fontFamily = PixelifyFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                            )
                        }
                        PixelButton(
                            onClick = { draftTimerKind = "stopwatch" },
                            variant = if (draftTimerKind == "stopwatch") PixelButtonVariant.SECONDARY else PixelButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(
                                text = "Секундомер",
                                fontFamily = PixelifyFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                            )
                        }
                    }

                    if (draftTimerKind == "timer") {
                        Spacer(Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            PixelButton(
                                onClick = { draftMinutes = maxOf(5, draftMinutes - 5) },
                                variant = PixelButtonVariant.NEUTRAL,
                            ) {
                                Text("−5 мин", fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold)
                            }
                            Text(
                                text = Formatters.formatClock(draftMinutes * 60),
                                color = c.text,
                                fontFamily = PressStartFontFamily,
                                fontSize = 22.sp,
                            )
                            PixelButton(
                                onClick = { draftMinutes = minOf(480, draftMinutes + 5) },
                                variant = PixelButtonVariant.NEUTRAL,
                            ) {
                                Text("+5 мин", fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold)
                            }
                        }
                    } else {
                        Spacer(Modifier.height(10.dp))
                        Text(
                            text = "00:00",
                            color = c.text,
                            fontFamily = PressStartFontFamily,
                            fontSize = 24.sp,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }

                    Spacer(Modifier.height(14.dp))

                    PixelButton(
                        onClick = { onStartSession(selectedMode, draftTimerKind, draftMinutes) },
                        variant = PixelButtonVariant.PRIMARY,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = "Запустить фокус-сессию",
                            fontFamily = PixelifyFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                        )
                    }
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
                    text = "Сегодняшний прогресс",
                    color = c.text,
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                )
                Box(
                    modifier = Modifier
                        .defaultMinSize(minHeight = 48.dp)
                        .clickable { onGoToStats() }
                        .padding(horizontal = 6.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = "Статистика →",
                        color = c.accent,
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                SummaryChip(
                    label = "Сегодня",
                    value = Formatters.formatDurationRu(uiState.stats.todaySec),
                    modifier = Modifier.weight(1f),
                )
                SummaryChip(
                    label = "Серия",
                    value = "${uiState.stats.currentStreakDays} дн.",
                    modifier = Modifier.weight(1f),
                )
                SummaryChip(
                    label = "Чисто",
                    value = "${uiState.stats.discipline.cleanPercent}%",
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }

    if (wardrobeOpen) {
        MascotWardrobeDialog(
            mascot = mascot,
            progress = mascotProgress,
            mood = effectiveMood,
            onDismiss = { wardrobeOpen = false },
            onRename = onRenameMascot,
            onCustomize = onCustomizeMascot,
        )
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

@Composable
private fun SummaryChip(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
) {
    val c = LocalPixelColors.current
    Column(
        modifier = modifier
            .background(c.surface)
            .border(2.dp, c.border)
            .padding(10.dp),
    ) {
        Text(
            text = label,
            color = c.textMuted,
            fontFamily = PixelifyFontFamily,
            fontSize = 12.sp,
        )
        Text(
            text = value,
            color = c.text,
            fontFamily = PixelifyFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 15.sp,
        )
    }
}
