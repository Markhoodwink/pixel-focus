package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.CustomCycleConfig
import ru.markkun.pixelfocus.data.MAX_CYCLE_GOAL_LENGTH
import ru.markkun.pixelfocus.data.StudyCycles
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun ProtocolSelectorSection(
    selectedProtocol: String,
    customCycle: CustomCycleConfig,
    cycleGoal: String = "",
    onSelectProtocol: (String) -> Unit,
    onChangeCustomCycle: (CustomCycleConfig) -> Unit,
    onChangeCycleGoal: (String) -> Unit = {},
    showGoalInput: Boolean = true,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val chipShape = remember { RoundedCornerShape(8.dp) }
    val activePreset = StudyCycles.getPreset(selectedProtocol)

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            for (preset in StudyCycles.PRESETS) {
                val selected = preset.id == selectedProtocol
                Row(
                    modifier = Modifier
                        .clip(chipShape)
                        .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                        .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                        .clickable { onSelectProtocol(preset.id) }
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = preset.shortLabel,
                        color = if (selected) g.chipActiveText else g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                        maxLines = 1,
                    )
                }
            }
        }

        Text(
            text = activePreset.hint,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 12.sp,
        )

        if (selectedProtocol == "custom_cycle") {
            CustomCycleSteppers(
                config = customCycle,
                onChange = onChangeCustomCycle,
            )
        }

        if (showGoalInput) {
            GlassTextField(
                value = cycleGoal,
                onValueChange = { onChangeCycleGoal(it.take(MAX_CYCLE_GOAL_LENGTH)) },
                placeholder = "Цель цикла (необязательно)",
                singleLine = true,
            )
        }
    }
}

@Composable
fun CustomCycleSteppers(
    config: CustomCycleConfig,
    onChange: (CustomCycleConfig) -> Unit,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val cardShape = remember { RoundedCornerShape(10.dp) }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(cardShape)
            .background(g.surfaceRaised, cardShape)
            .border(1.dp, g.hairline, cardShape)
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        StepperRow(
            label = "Фокус",
            valueText = "${config.focusMin} мин",
            onMinus = {
                onChange(StudyCycles.normalizeCustomCycle(config.copy(focusMin = maxOf(1, config.focusMin - 5))))
            },
            onPlus = {
                onChange(StudyCycles.normalizeCustomCycle(config.copy(focusMin = minOf(240, config.focusMin + 5))))
            },
        )
        StepperRow(
            label = "Короткий перерыв",
            valueText = "${config.shortBreakMin} мин",
            onMinus = {
                onChange(StudyCycles.normalizeCustomCycle(config.copy(shortBreakMin = maxOf(1, config.shortBreakMin - 1))))
            },
            onPlus = {
                onChange(StudyCycles.normalizeCustomCycle(config.copy(shortBreakMin = minOf(60, config.shortBreakMin + 1))))
            },
        )
        StepperRow(
            label = "Длинный перерыв",
            valueText = "${config.longBreakMin} мин",
            onMinus = {
                onChange(StudyCycles.normalizeCustomCycle(config.copy(longBreakMin = maxOf(1, config.longBreakMin - 5))))
            },
            onPlus = {
                onChange(StudyCycles.normalizeCustomCycle(config.copy(longBreakMin = minOf(90, config.longBreakMin + 5))))
            },
        )
        StepperRow(
            label = "Раундов до длинного",
            valueText = "${config.roundsBeforeLongBreak}",
            onMinus = {
                onChange(
                    StudyCycles.normalizeCustomCycle(
                        config.copy(roundsBeforeLongBreak = maxOf(1, config.roundsBeforeLongBreak - 1)),
                    ),
                )
            },
            onPlus = {
                onChange(
                    StudyCycles.normalizeCustomCycle(
                        config.copy(roundsBeforeLongBreak = minOf(12, config.roundsBeforeLongBreak + 1)),
                    ),
                )
            },
        )
    }
}

@Composable
private fun StepperRow(
    label: String,
    valueText: String,
    onMinus: () -> Unit,
    onPlus: () -> Unit,
) {
    val g = LocalGlassColors.current
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = label,
            color = g.textSecondary,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.Medium,
            fontSize = 13.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f).padding(end = 8.dp),
        )
        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            GlassButton(
                onClick = onMinus,
                variant = GlassButtonVariant.NEUTRAL,
                minHeight = 32.dp,
            ) {
                Text("−", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 14.sp)
            }
            Text(
                text = valueText,
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 13.sp,
                maxLines = 1,
            )
            GlassButton(
                onClick = onPlus,
                variant = GlassButtonVariant.NEUTRAL,
                minHeight = 32.dp,
            ) {
                Text("+", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 14.sp)
            }
        }
    }
}

@Composable
fun ActiveCyclePhaseControls(
    active: ActiveSession,
    elapsedSec: Int,
    onPauseSession: () -> Unit,
    onResumeSession: () -> Unit,
    onCompleteFocusPhase: (startBreakImmediately: Boolean) -> Unit,
    onExtendFocus: (extraSec: Int) -> Unit,
    onFinishFocusToBreak: () -> Unit,
    onStartBreak: (breakDurationSec: Int?) -> Unit,
    onFinishStandaloneBreak: () -> Unit,
    onExtendBreak: (extraSec: Int) -> Unit,
    onStartNextRound: (cycleGoal: String?) -> Unit,
    onOpenFinishDialog: () -> Unit,
    onCancelSession: () -> Unit,
) {
    val g = LocalGlassColors.current
    val phase = StudyCycles.resolveSessionPhase(active)
    val protocol = StudyCycles.resolveSessionProtocol(active)
    val isRunning = active.status == "running"
    val roundIdx = maxOf(1, active.roundIndex ?: 1)
    val nextRound = roundIdx + 1
    val completedRounds = active.completedFocusRounds ?: 0
    val isTimedCycle = StudyCycles.isTimedStudyCycle(protocol)
    val isOvertime = StudyCycles.isFocusOvertime(active)

    when (phase) {
        "awaiting_break" -> {
            val breakMin = maxOf(1, (active.phaseTargetSec ?: 300) / 60)
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                GlassButton(
                    onClick = { onStartBreak(active.phaseTargetSec) },
                    variant = GlassButtonVariant.PRIMARY,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = "Начать перерыв ($breakMin мин)",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    GlassButton(
                        onClick = { onExtendFocus(300) },
                        variant = GlassButtonVariant.SECONDARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = "Дожать +5 мин",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    GlassButton(
                        onClick = { onStartNextRound(null) },
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1.1f),
                    ) {
                        Text(
                            text = "К раунду $nextRound",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
                GlassButton(
                    onClick = onOpenFinishDialog,
                    variant = GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.fillMaxWidth(),
                    minHeight = 40.dp,
                ) {
                    Text(
                        text = "Завершить цикл",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                        maxLines = 1,
                    )
                }
            }
        }

        "break" -> {
            if (active.isStandaloneBreak == true) {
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
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                        )
                    }
                    GlassButton(
                        onClick = onFinishStandaloneBreak,
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1.1f),
                    ) {
                        Text(
                            text = "Завершить отдых",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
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
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                        )
                    }
                    GlassButton(
                        onClick = { onExtendBreak(300) },
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(0.7f),
                    ) {
                        Text(
                            text = "+5 мин",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    GlassButton(
                        onClick = { onStartNextRound(null) },
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1.1f),
                    ) {
                        Text(
                            text = "Раунд $nextRound",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    GlassButton(
                        onClick = onOpenFinishDialog,
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = "Завершить цикл",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
            }
        }

        "awaiting_next_focus" -> {
            var nextGoalDraft by remember(active.id, roundIdx) {
                mutableStateOf(active.cycleGoal.orEmpty())
            }
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                GlassTextField(
                    value = nextGoalDraft,
                    onValueChange = { nextGoalDraft = it.take(MAX_CYCLE_GOAL_LENGTH) },
                    placeholder = "Цель цикла на раунд $nextRound (необязательно)",
                    singleLine = true,
                )
                GlassButton(
                    onClick = { onStartNextRound(nextGoalDraft) },
                    variant = GlassButtonVariant.PRIMARY,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = "Начать раунд $nextRound",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    GlassButton(
                        onClick = { onExtendBreak(300) },
                        variant = GlassButtonVariant.SECONDARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("+5 мин", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, maxLines = 1)
                    }
                    GlassButton(
                        onClick = onOpenFinishDialog,
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = "Завершить цикл",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
        }

        else -> {
            if (isTimedCycle && isOvertime) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    GlassButton(
                        onClick = onFinishFocusToBreak,
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = "На перерыв",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 15.sp,
                            maxLines = 1,
                        )
                    }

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
                                fontWeight = FontWeight.Medium,
                                maxLines = 1,
                            )
                        }
                        GlassButton(
                            onClick = { onExtendFocus(300) },
                            variant = GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(0.75f),
                        ) {
                            Text("+5 мин", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, maxLines = 1)
                        }
                    }

                    GlassButton(
                        onClick = onOpenFinishDialog,
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.fillMaxWidth(),
                        minHeight = 40.dp,
                    ) {
                        Text(
                            text = "Завершить цикл",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                            maxLines = 1,
                        )
                    }
                }
            } else if (isTimedCycle) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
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
                                fontWeight = FontWeight.Medium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        GlassButton(
                            onClick = onFinishFocusToBreak,
                            enabled = elapsedSec >= 60,
                            variant = GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(
                                text = "На перерыв",
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 13.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        GlassButton(
                            onClick = onCancelSession,
                            variant = GlassButtonVariant.DANGER,
                            modifier = Modifier.weight(0.8f),
                        ) {
                            Text("Сброс", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, maxLines = 1)
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        GlassButton(
                            onClick = { onExtendFocus(300) },
                            variant = GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                            minHeight = 36.dp,
                        ) {
                            Text(
                                text = "+5 мин",
                                color = g.textSecondary,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                maxLines = 1,
                            )
                        }
                        GlassButton(
                            onClick = onOpenFinishDialog,
                            enabled = elapsedSec >= 60 || completedRounds > 0,
                            variant = GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1.2f),
                            minHeight = 36.dp,
                        ) {
                            Text(
                                text = "Завершить цикл",
                                color = g.textSecondary,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (protocol == "flowmodoro") {
                        val breakMin = StudyCycles.computeFlowmodoroBreakMinutes(elapsedSec)
                        GlassButton(
                            onClick = { onCompleteFocusPhase(false) },
                            variant = GlassButtonVariant.SECONDARY,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                text = "На перерыв · Отдых ~$breakMin мин",
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 13.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }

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
                                fontWeight = FontWeight.Medium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        GlassButton(
                            onClick = onOpenFinishDialog,
                            enabled = elapsedSec >= 60 || completedRounds > 0,
                            variant = GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1.1f),
                        ) {
                            Text(
                                text = if (protocol == "flowmodoro") "Завершить цикл" else "Завершить",
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 13.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        GlassButton(
                            onClick = onCancelSession,
                            variant = GlassButtonVariant.DANGER,
                            modifier = Modifier.weight(0.85f),
                        ) {
                            Text("Сброс", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, maxLines = 1)
                        }
                    }
                }
            }
        }
    }
}
