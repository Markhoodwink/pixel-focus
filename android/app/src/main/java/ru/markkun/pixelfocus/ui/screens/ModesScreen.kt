package ru.markkun.pixelfocus.ui.screens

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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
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
import ru.markkun.pixelfocus.data.FOCUS_ICON_CATALOG
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.FocusIcon
import ru.markkun.pixelfocus.ui.components.GlassBadge
import ru.markkun.pixelfocus.ui.components.GlassBadgeTone
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.GlassTextField
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun ModesScreen(
    uiState: MainUiState,
    onCreateMode: (String, String, String, Int) -> Unit,
    onUpdateMode: (String, String, String, String, Int) -> Unit,
    onDeleteMode: (String) -> Unit,
) {
    val g = LocalGlassColors.current
    val modes = uiState.syncState.modes
    var showCreate by remember { mutableStateOf(false) }
    var editingMode by remember { mutableStateOf<FocusMode?>(null) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(key = "modes_header", contentType = "header") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Мои режимы фокуса",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 18.sp,
                        )
                        Text(
                            text = "Синхронизируются между ПК и телефоном в реальном времени.",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 14.sp,
                        )
                    }
                    GlassButton(
                        onClick = { showCreate = true },
                        variant = GlassButtonVariant.PRIMARY,
                    ) {
                        Text(
                            text = "+ Создать",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                        )
                    }
                }
            }
        }

        if (modes.isEmpty()) {
            item(key = "modes_empty", contentType = "empty") {
                GlassCard {
                    Text(
                        text = "Режимов пока нет",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 17.sp,
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Создайте собственный режим с иконкой и удобной длительностью таймера.",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 14.sp,
                    )
                }
            }
        } else {
            items(
                items = modes,
                key = { it.id },
                contentType = { "mode_card" },
            ) { mode ->
                GlassCard {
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
                            FocusIcon(id = mode.icon, sizeDp = 24.dp)
                            Column {
                                Text(
                                    text = mode.name,
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 17.sp,
                                )
                                Text(
                                    text = if (mode.defaultTimerKind == "timer") {
                                        "Таймер · ${mode.defaultDurationMinutes} мин"
                                    } else {
                                        "Секундомер"
                                    },
                                    color = g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 13.sp,
                                )
                            }
                        }
                        GlassBadge(
                            text = if (mode.defaultTimerKind == "timer") "${mode.defaultDurationMinutes}м" else "∞",
                            tone = GlassBadgeTone.SECONDARY,
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        GlassButton(
                            onClick = { editingMode = mode },
                            variant = GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Изменить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                        }
                        GlassButton(
                            onClick = { onDeleteMode(mode.id) },
                            variant = GlassButtonVariant.DANGER,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Удалить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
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
    val g = LocalGlassColors.current
    var name by remember(initialMode) { mutableStateOf(initialMode?.name ?: "") }
    var icon by remember(initialMode) { mutableStateOf(initialMode?.icon ?: "code") }
    var timerKind by remember(initialMode) { mutableStateOf(initialMode?.defaultTimerKind ?: "timer") }
    var minutes by remember(initialMode) { mutableIntStateOf(initialMode?.defaultDurationMinutes ?: 25) }
    var error by remember { mutableStateOf<String?>(null) }

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = title,
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 19.sp,
            )
            Spacer(Modifier.height(10.dp))

            Text(
                text = "Название режима",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(4.dp))
            GlassTextField(
                value = name,
                onValueChange = {
                    name = it
                    error = null
                },
                placeholder = "Например: Алгоритмы или Чтение",
            )

            Spacer(Modifier.height(10.dp))
            Text(
                text = "Иконка режима",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(6.dp))
            val iconShape = remember { RoundedCornerShape(14.dp) }
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                for (opt in FOCUS_ICON_CATALOG) {
                    val selected = icon == opt.id
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(iconShape)
                            .background(
                                color = if (selected) g.accentContainer else g.insetBg,
                                shape = iconShape,
                            )
                            .border(
                                width = 1.dp,
                                color = if (selected) g.accent else g.borderBottom,
                                shape = iconShape,
                            )
                            .clickable { icon = opt.id },
                        contentAlignment = Alignment.Center,
                    ) {
                        FocusIcon(id = opt.id, sizeDp = 22.dp)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GlassButton(
                    onClick = { timerKind = "timer" },
                    variant = if (timerKind == "timer") GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Таймер", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                }
                GlassButton(
                    onClick = { timerKind = "stopwatch" },
                    variant = if (timerKind == "stopwatch") GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Секундомер", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                }
            }

            if (timerKind == "timer") {
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    GlassButton(
                        onClick = { minutes = maxOf(5, minutes - 5) },
                        variant = GlassButtonVariant.NEUTRAL,
                    ) {
                        Text("−5", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                    }
                    Text(
                        text = "$minutes мин",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 17.sp,
                    )
                    GlassButton(
                        onClick = { minutes = minOf(480, minutes + 5) },
                        variant = GlassButtonVariant.NEUTRAL,
                    ) {
                        Text("+5", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold)
                    }
                }
            }

            if (error != null) {
                Spacer(Modifier.height(6.dp))
                Text(
                    text = error ?: "",
                    color = g.danger,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }

            Spacer(Modifier.height(14.dp))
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
                    onClick = {
                        val trimmed = name.trim()
                        if (trimmed.isEmpty()) {
                            error = "Введите название режима."
                        } else {
                            onSave(trimmed, icon, timerKind, minutes)
                        }
                    },
                    variant = GlassButtonVariant.PRIMARY,
                    modifier = Modifier.weight(1f),
                ) {
                    Text(
                        text = if (initialMode == null) "Создать" else "Сохранить",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}
