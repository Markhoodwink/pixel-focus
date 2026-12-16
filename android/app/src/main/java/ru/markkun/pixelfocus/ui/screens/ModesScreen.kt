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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.PIXEL_ICON_CATALOG
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelButton
import ru.markkun.pixelfocus.ui.components.PixelButtonVariant
import ru.markkun.pixelfocus.ui.components.PixelCard
import ru.markkun.pixelfocus.ui.components.PixelIcon
import ru.markkun.pixelfocus.ui.components.PixelTextField
import ru.markkun.pixelfocus.ui.components.rememberIsGlassStyle
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@Composable
fun ModesScreen(
    uiState: MainUiState,
    onCreateMode: (String, String, String, Int) -> Unit,
    onUpdateMode: (String, String, String, String, Int) -> Unit,
    onDeleteMode: (String) -> Unit,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val modes = uiState.syncState.modes
    var showCreate by remember { mutableStateOf(false) }
    var editingMode by remember { mutableStateOf<FocusMode?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        PixelCard(alt = true) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Мои режимы фокуса",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                    )
                    Text(
                        text = "Синхронизируются между ПК и телефоном в реальном времени.",
                        color = if (isGlass) g.textMuted else c.textMuted,
                        fontFamily = font,
                        fontSize = 14.sp,
                    )
                }
                PixelButton(
                    onClick = { showCreate = true },
                    variant = PixelButtonVariant.PRIMARY,
                ) {
                    Text(
                        text = "+ Создать",
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                    )
                }
            }
        }

        if (modes.isEmpty()) {
            PixelCard {
                Text(
                    text = "Режимов пока нет",
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp,
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = if (isGlass) {
                        "Создайте собственный режим с иконкой и удобной длительностью таймера."
                    } else {
                        "Создайте собственный режим с пиксельной иконкой и удобной длительностью таймера."
                    },
                    color = if (isGlass) g.textMuted else c.textMuted,
                    fontFamily = font,
                    fontSize = 14.sp,
                )
            }
        } else {
            for (mode in modes) {
                PixelCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            PixelIcon(id = mode.icon, sizeDp = 24.dp)
                            Column {
                                Text(
                                    text = mode.name,
                                    color = if (isGlass) g.text else c.text,
                                    fontFamily = font,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 17.sp,
                                )
                                Text(
                                    text = if (mode.defaultTimerKind == "timer") {
                                        "Таймер · ${mode.defaultDurationMinutes} мин"
                                    } else {
                                        "Секундомер"
                                    },
                                    color = if (isGlass) g.textMuted else c.textMuted,
                                    fontFamily = font,
                                    fontSize = 13.sp,
                                )
                            }
                        }
                        PixelBadge(
                            text = if (mode.defaultTimerKind == "timer") "${mode.defaultDurationMinutes}м" else "∞",
                            tone = PixelBadgeTone.SECONDARY,
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        PixelButton(
                            onClick = { editingMode = mode },
                            variant = PixelButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Изменить", fontFamily = font, fontWeight = FontWeight.Bold)
                        }
                        PixelButton(
                            onClick = { onDeleteMode(mode.id) },
                            variant = PixelButtonVariant.DANGER,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Удалить", fontFamily = font, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }

    if (showCreate) {
        ModeEditorDialog(
            title = "Создать режим",
            initialMode = null,
            onDismiss = { showCreate = false },
            onSave = { name, icon, kind, mins ->
                onCreateMode(name, icon, kind, mins)
                showCreate = false
            },
        )
    }

    val target = editingMode
    if (target != null) {
        ModeEditorDialog(
            title = "Редактировать режим",
            initialMode = target,
            onDismiss = { editingMode = null },
            onSave = { name, icon, kind, mins ->
                onUpdateMode(target.id, name, icon, kind, mins)
                editingMode = null
            },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ModeEditorDialog(
    title: String,
    initialMode: FocusMode?,
    onDismiss: () -> Unit,
    onSave: (String, String, String, Int) -> Unit,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    var name by remember(initialMode) { mutableStateOf(initialMode?.name ?: "") }
    var icon by remember(initialMode) { mutableStateOf(initialMode?.icon ?: "code") }
    var timerKind by remember(initialMode) { mutableStateOf(initialMode?.defaultTimerKind ?: "timer") }
    var minutes by remember(initialMode) { mutableIntStateOf(initialMode?.defaultDurationMinutes ?: 25) }
    var error by remember { mutableStateOf<String?>(null) }

    Dialog(onDismissRequest = onDismiss) {
        PixelCard(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = title,
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 19.sp,
            )
            Spacer(Modifier.height(10.dp))

            Text(
                text = "Название режима",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.SemiBold,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(4.dp))
            PixelTextField(
                value = name,
                onValueChange = {
                    name = it
                    error = null
                },
                placeholder = "Например: Алгоритмы или Чтение",
            )

            Spacer(Modifier.height(10.dp))
            Text(
                text = if (isGlass) "Иконка режима" else "Пиксельная иконка",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.SemiBold,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(6.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                for (opt in PIXEL_ICON_CATALOG) {
                    val selected = icon == opt.id
                    val iconShape = RoundedCornerShape(if (isGlass) 14.dp else 0.dp)
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(iconShape)
                            .background(
                                color = when {
                                    isGlass && selected -> g.accent.copy(alpha = 0.22f)
                                    isGlass -> g.insetBg
                                    selected -> c.headerBg
                                    else -> c.bgAlt
                                },
                                shape = iconShape,
                            )
                            .border(
                                width = if (isGlass) 1.dp else 2.dp,
                                color = when {
                                    isGlass && selected -> g.accent
                                    isGlass -> g.borderBottom
                                    selected -> c.accent
                                    else -> c.border
                                },
                                shape = iconShape,
                            )
                            .clickable { icon = opt.id },
                        contentAlignment = Alignment.Center,
                    ) {
                        PixelIcon(id = opt.id, sizeDp = 22.dp)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                PixelButton(
                    onClick = { timerKind = "timer" },
                    variant = if (timerKind == "timer") PixelButtonVariant.SECONDARY else PixelButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Таймер", fontFamily = font, fontWeight = FontWeight.Bold)
                }
                PixelButton(
                    onClick = { timerKind = "stopwatch" },
                    variant = if (timerKind == "stopwatch") PixelButtonVariant.SECONDARY else PixelButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Секундомер", fontFamily = font, fontWeight = FontWeight.Bold)
                }
            }

            if (timerKind == "timer") {
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    PixelButton(
                        onClick = { minutes = maxOf(5, minutes - 5) },
                        variant = PixelButtonVariant.NEUTRAL,
                    ) {
                        Text("−5", fontFamily = font, fontWeight = FontWeight.Bold)
                    }
                    Text(
                        text = "$minutes мин",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 17.sp,
                    )
                    PixelButton(
                        onClick = { minutes = minOf(480, minutes + 5) },
                        variant = PixelButtonVariant.NEUTRAL,
                    ) {
                        Text("+5", fontFamily = font, fontWeight = FontWeight.Bold)
                    }
                }
            }

            if (error != null) {
                Spacer(Modifier.height(6.dp))
                Text(
                    text = error ?: "",
                    color = if (isGlass) g.danger else c.danger,
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }

            Spacer(Modifier.height(14.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                PixelButton(
                    onClick = onDismiss,
                    variant = PixelButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Отмена", fontFamily = font, fontWeight = FontWeight.Bold)
                }
                PixelButton(
                    onClick = {
                        val trimmed = name.trim()
                        if (trimmed.isEmpty()) {
                            error = "Введите название режима."
                        } else {
                            onSave(trimmed, icon, timerKind, minutes)
                        }
                    },
                    variant = PixelButtonVariant.PRIMARY,
                    modifier = Modifier.weight(1f),
                ) {
                    Text(
                        text = if (initialMode == null) "Создать" else "Сохранить",
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}
