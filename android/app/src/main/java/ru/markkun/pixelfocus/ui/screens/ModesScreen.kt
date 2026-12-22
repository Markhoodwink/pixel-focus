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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import ru.markkun.pixelfocus.data.CustomCycleConfig
import ru.markkun.pixelfocus.data.FOCUS_ICON_CATALOG
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.OlympiadConstants
import ru.markkun.pixelfocus.data.OlympiadHelpers
import ru.markkun.pixelfocus.data.StudyCycles
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.FocusIcon
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.GlassTextField
import ru.markkun.pixelfocus.ui.components.ProtocolSelectorSection
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun ModesScreen(
    uiState: MainUiState,
    onCreateMode: (String, String, String, Int, String?, CustomCycleConfig?, String?, String?, Boolean?) -> Unit,
    onUpdateMode: (String, String, String, String, Int, String?, CustomCycleConfig?, String?, String?, Boolean?) -> Unit,
    onAddPhysicsTemplates: () -> Unit,
    onDeleteMode: (String) -> Unit,
) {
    val g = LocalGlassColors.current
    val modes = uiState.syncState.modes
    val missingTemplates = remember(modes) { OlympiadHelpers.getMissingPhysicsTemplates(modes) }
    var showCreate by remember { mutableStateOf(false) }
    var editingMode by remember { mutableStateOf<FocusMode?>(null) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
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
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 17.sp,
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = "Синхронизируются между ПК и телефоном в реальном времени.",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 13.sp,
                        )
                    }
                    Spacer(Modifier.width(12.dp))
                    GlassButton(
                        onClick = { showCreate = true },
                        variant = GlassButtonVariant.PRIMARY,
                    ) {
                        Text(
                            text = "+ Создать",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp,
                            maxLines = 1,
                        )
                    }
                }
                if (missingTemplates.isNotEmpty()) {
                    Spacer(Modifier.height(10.dp))
                    GlassButton(
                        onClick = onAddPhysicsTemplates,
                        variant = GlassButtonVariant.SECONDARY,
                        minHeight = 36.dp,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = "Добавить шаблоны физики (${missingTemplates.size})",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 12.sp,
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
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 16.sp,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "Создайте собственный режим с иконкой и удобным учебным протоколом.",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 13.sp,
                    )
                }
            }
        } else {
            items(
                items = modes,
                key = { it.id },
                contentType = { "mode_card" },
            ) { mode ->
                val resolved = StudyCycles.resolveProtocolFromMode(mode)
                val protoShort = StudyCycles.formatProtocolShortLabel(resolved.protocol)
                val protoFull = StudyCycles.formatProtocolFullLabel(resolved.protocol)
                val workLabel = OlympiadHelpers.formatWorkTypeLabel(OlympiadHelpers.inferWorkType(mode))
                val subtitle = when (resolved.protocol) {
                    "custom_cycle" ->
                        "$workLabel · $protoFull · ${resolved.customCycle.focusMin}/${resolved.customCycle.shortBreakMin} мин"
                    "flowmodoro", "stopwatch" -> "$workLabel · $protoFull"
                    else -> "$workLabel · $protoFull · ${resolved.durationMinutes} мин"
                }

                GlassCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f).padding(end = 8.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(g.surfaceRaised)
                                    .border(1.dp, g.hairline, RoundedCornerShape(10.dp)),
                                contentAlignment = Alignment.Center,
                            ) {
                                FocusIcon(id = mode.icon, sizeDp = 18.dp, tint = g.textSecondary)
                            }
                            Column {
                                Text(
                                    text = mode.name,
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 16.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = subtitle,
                                    color = g.textMuted,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 13.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                        Text(
                            text = if (resolved.protocol == "stopwatch") "∞" else protoShort,
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 12.sp,
                            maxLines = 1,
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
                            Text("Изменить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium)
                        }
                        GlassButton(
                            onClick = { onDeleteMode(mode.id) },
                            variant = GlassButtonVariant.DANGER,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Удалить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium)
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
            onSave = { name, icon, kind, mins, proto, customCycle, workType, subkind, perProblem ->
                onCreateMode(name, icon, kind, mins, proto, customCycle, workType, subkind, perProblem)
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
            onSave = { name, icon, kind, mins, proto, customCycle, workType, subkind, perProblem ->
                onUpdateMode(target.id, name, icon, kind, mins, proto, customCycle, workType, subkind, perProblem)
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
    onSave: (String, String, String, Int, String?, CustomCycleConfig?, String?, String?, Boolean?) -> Unit,
) {
    val g = LocalGlassColors.current
    val initialResolved = remember(initialMode) {
        initialMode?.let { StudyCycles.resolveProtocolFromMode(it) }
    }
    var name by remember(initialMode) { mutableStateOf(initialMode?.name ?: "") }
    var icon by remember(initialMode) { mutableStateOf(initialMode?.icon ?: "code") }
    var protocol by remember(initialMode) { mutableStateOf(initialResolved?.protocol ?: "pomodoro_25_5") }
    var customCycle by remember(initialMode) {
        mutableStateOf(initialResolved?.customCycle ?: StudyCycles.DEFAULT_CUSTOM_CYCLE)
    }
    var timerKind by remember(initialMode) {
        mutableStateOf(StudyCycles.getPreset(initialResolved?.protocol ?: "pomodoro_25_5").timerKind)
    }
    var minutes by remember(initialMode) {
        mutableIntStateOf(initialResolved?.durationMinutes ?: 25)
    }
    var workType by remember(initialMode) {
        mutableStateOf(OlympiadHelpers.inferWorkType(initialMode))
    }
    var perProblemEnabled by remember(initialMode) {
        mutableStateOf(
            OlympiadHelpers.supportsPerProblemInput(
                initialMode?.name,
                initialMode?.physicsSubkind,
                initialMode?.perProblemEnabled,
            ),
        )
    }
    var error by remember { mutableStateOf<String?>(null) }

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
            ) {
                Text(
                    text = title,
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 18.sp,
                )
                Spacer(Modifier.height(12.dp))

                Text(
                    text = "Название режима",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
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

                Spacer(Modifier.height(12.dp))
                Text(
                    text = "Иконка режима",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
                )
                Spacer(Modifier.height(6.dp))
                val iconShape = remember { RoundedCornerShape(10.dp) }
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    for (opt in FOCUS_ICON_CATALOG) {
                        val selected = icon == opt.id
                        Box(
                            modifier = Modifier
                                .size(44.dp)
                                .clip(iconShape)
                                .background(
                                    color = if (selected) g.chipActiveBg else g.surfaceRaised,
                                    shape = iconShape,
                                )
                                .border(
                                    width = 1.dp,
                                    color = if (selected) g.chipActiveBorder else g.hairline,
                                    shape = iconShape,
                                )
                                .clickable { icon = opt.id },
                            contentAlignment = Alignment.Center,
                        ) {
                            FocusIcon(
                                id = opt.id,
                                sizeDp = 20.dp,
                                tint = if (selected) g.chipActiveText else g.textSecondary,
                            )
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))
                Text(
                    text = "Тип нагрузки",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
                )
                Spacer(Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    for (opt in OlympiadConstants.WORK_TYPE_OPTIONS) {
                        val sel = workType == opt.id
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(iconShape)
                                .background(if (sel) g.chipActiveBg else g.surfaceRaised, iconShape)
                                .border(1.dp, if (sel) g.chipActiveBorder else g.hairline, iconShape)
                                .clickable { workType = opt.id }
                                .padding(horizontal = 4.dp, vertical = 8.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = opt.shortLabel,
                                color = if (sel) g.chipActiveText else g.textSecondary,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                maxLines = 1,
                            )
                        }
                    }
                }

                Spacer(Modifier.height(8.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(iconShape)
                        .background(if (perProblemEnabled) g.chipActiveBg else g.surfaceRaised, iconShape)
                        .border(1.dp, if (perProblemEnabled) g.chipActiveBorder else g.hairline, iconShape)
                        .clickable { perProblemEnabled = !perProblemEnabled }
                        .padding(horizontal = 10.dp, vertical = 8.dp),
                ) {
                    Text(
                        text = if (perProblemEnabled) "✓ Позадачный ввод физики включён" else "Позадачный ввод физики (выкл.)",
                        color = if (perProblemEnabled) g.chipActiveText else g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                    )
                }

                Spacer(Modifier.height(12.dp))
                Text(
                    text = "Учебный протокол",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
                )
                Spacer(Modifier.height(6.dp))
                ProtocolSelectorSection(
                    selectedProtocol = protocol,
                    customCycle = customCycle,
                    onSelectProtocol = { nextProto ->
                        protocol = nextProto
                        val preset = StudyCycles.getPreset(nextProto)
                        timerKind = preset.timerKind
                        minutes = if (nextProto == "custom_cycle") {
                            customCycle.focusMin
                        } else {
                            preset.config?.focusMin ?: minutes
                        }
                    },
                    onChangeCustomCycle = { nextCfg ->
                        customCycle = nextCfg
                        if (protocol == "custom_cycle") {
                            minutes = nextCfg.focusMin
                        }
                    },
                    showGoalInput = false,
                )

                if (error != null) {
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = error ?: "",
                        color = g.danger,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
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
                        Text("Отмена", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium)
                    }
                    GlassButton(
                        onClick = {
                            val trimmed = name.trim()
                            if (trimmed.isEmpty()) {
                                error = "Введите название режима."
                            } else {
                                val finalCycle = if (protocol == "custom_cycle") customCycle else null
                                val finalMinutes = if (protocol == "custom_cycle") {
                                    customCycle.focusMin
                                } else {
                                    StudyCycles.resolveCycleConfig(protocol, customCycle)?.focusMin ?: minutes
                                }
                                onSave(
                                    trimmed,
                                    icon,
                                    timerKind,
                                    finalMinutes,
                                    protocol,
                                    finalCycle,
                                    workType,
                                    initialMode?.physicsSubkind,
                                    perProblemEnabled,
                                )
                            }
                        },
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = if (initialMode == null) "Создать" else "Сохранить",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }
    }
}
