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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.MascotMicroScene
import ru.markkun.pixelfocus.ui.components.MascotMood
import ru.markkun.pixelfocus.ui.components.MascotPanel
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelButton
import ru.markkun.pixelfocus.ui.components.PixelButtonVariant
import ru.markkun.pixelfocus.ui.components.PixelCard
import ru.markkun.pixelfocus.ui.components.PixelIcon
import ru.markkun.pixelfocus.ui.components.PixelSceneBanner
import ru.markkun.pixelfocus.ui.components.SceneMascotConfig
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily
import ru.markkun.pixelfocus.ui.theme.PressStartFontFamily

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FocusPixelContent(
    uiState: MainUiState,
    selectedMode: FocusMode?,
    draftTimerKind: String,
    draftMinutes: Int,
    effectiveMood: MascotMood,
    effectiveMicroScene: MascotMicroScene,
    speechText: String?,
    pokeTick: Int,
    sceneConfig: SceneMascotConfig,
    onSelectMode: (String) -> Unit,
    onSelectTimerKind: (String) -> Unit,
    onChangeMinutes: (Int) -> Unit,
    onStartSession: (FocusMode, String, Int) -> Unit,
    onPauseSession: () -> Unit,
    onResumeSession: () -> Unit,
    onRequestFinish: () -> Unit,
    onCancelSession: () -> Unit,
    onOpenCreateMode: () -> Unit,
    onPoke: () -> Unit,
    onFeed: () -> Unit,
    onOpenWardrobe: () -> Unit,
    onGoToStats: () -> Unit,
) {
    val c = LocalPixelColors.current
    val modes = uiState.syncState.modes
    val active = uiState.syncState.activeSession
    val mascot = uiState.syncState.mascot
    val mascotProgress = uiState.mascotProgress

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
            onPoke = onPoke,
            onFeed = onFeed,
            onOpenWardrobe = onOpenWardrobe,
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
                        onClick = onRequestFinish,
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
                                .clickable { onSelectMode(mode.id) }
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
                            onClick = { onSelectTimerKind("timer") },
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
                            onClick = { onSelectTimerKind("stopwatch") },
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
                                onClick = { onChangeMinutes(maxOf(5, draftMinutes - 5)) },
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
                                onClick = { onChangeMinutes(minOf(480, draftMinutes + 5)) },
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
