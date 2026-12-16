package ru.markkun.pixelfocus.ui.components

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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import ru.markkun.pixelfocus.data.MascotProgressSummary
import ru.markkun.pixelfocus.data.MascotProgression
import ru.markkun.pixelfocus.data.MascotState
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MascotWardrobeDialog(
    mascot: MascotState,
    progress: MascotProgressSummary,
    mood: MascotMood,
    onDismiss: () -> Unit,
    onRename: (String) -> Unit,
    onCustomize: (flameColor: String?, accessory: String?) -> Unit,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    var nameDraft by remember(mascot.name) { mutableStateOf(mascot.name) }
    var savedNotice by remember { mutableStateOf(false) }

    Dialog(onDismissRequest = onDismiss) {
        PixelCard(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 640.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Гардероб Огонька",
                    color = if (isGlass) g.text else c.text,
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 19.sp,
                )
                PixelButton(
                    onClick = onDismiss,
                    variant = PixelButtonVariant.NEUTRAL,
                    minHeight = 36.dp,
                ) {
                    Text("Закрыть", fontFamily = font, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                }
            }

            Spacer(Modifier.height(10.dp))

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                // Превью
                val previewShape = RoundedCornerShape(if (isGlass) 16.dp else 0.dp)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(previewShape)
                        .background(if (isGlass) g.insetBg else c.bgAlt, previewShape)
                        .border(if (isGlass) 1.dp else 2.dp, if (isGlass) g.borderBottom else c.border, previewShape)
                        .padding(10.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (isGlass) {
                        val palette = FlamePalettes.forColor(mascot.flameColor)
                        Box(
                            modifier = Modifier
                                .size(88.dp)
                                .clip(CircleShape)
                                .background(
                                    Brush.radialGradient(
                                        listOf(
                                            Color(palette.showcaseTint),
                                            Color(0xFF1A1530),
                                            Color(0xFF0D1124),
                                        ),
                                    ),
                                    CircleShape,
                                )
                                .border(
                                    1.5.dp,
                                    Brush.linearGradient(
                                        listOf(
                                            Color(palette.mid).copy(alpha = 0.72f),
                                            g.borderTop,
                                        ),
                                    ),
                                    CircleShape,
                                ),
                            contentAlignment = Alignment.Center,
                        ) {
                            SmoothFlameCanvas(
                                stageId = progress.stage.id,
                                heatTier = progress.heatTier.id,
                                flameColor = mascot.flameColor,
                                accessory = mascot.accessory,
                                mood = if (mood == MascotMood.PAUSED) MascotMood.IDLE else mood,
                            )
                        }
                    } else {
                        MascotShowcaseFrame(
                            flameColor = mascot.flameColor,
                            sizeDp = 88.dp,
                        ) {
                            PixelFlameCanvas(
                                stageId = progress.stage.id,
                                heatTier = progress.heatTier.id,
                                flameColor = mascot.flameColor,
                                accessory = mascot.accessory,
                                mood = if (mood == MascotMood.PAUSED) MascotMood.IDLE else mood,
                            )
                        }
                    }

                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text(
                                text = mascot.name,
                                color = if (isGlass) g.text else c.text,
                                fontFamily = font,
                                fontWeight = FontWeight.Bold,
                                fontSize = 17.sp,
                            )
                            PixelBadge(text = progress.stage.label, tone = PixelBadgeTone.SECONDARY)
                        }
                        Text(
                            text = progress.stage.description,
                            color = if (isGlass) g.textMuted else c.textMuted,
                            fontFamily = font,
                            fontSize = 13.sp,
                        )
                        Text(
                            text = "Зефир: ${mascot.treats} · Кормлений: ${mascot.totalFeeds} · ${progress.effectiveXp} XP",
                            color = if (isGlass) g.textMuted else c.textMuted,
                            fontFamily = font,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                        )
                    }
                }

                // Имя маскота
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Имя маскота",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    PixelTextField(
                        value = nameDraft,
                        onValueChange = {
                            if (it.length <= 24) {
                                nameDraft = it
                                savedNotice = false
                            }
                        },
                        placeholder = "Искорка",
                    )
                    PixelButton(
                        onClick = {
                            val trimmed = nameDraft.trim()
                            if (trimmed.isNotEmpty()) {
                                onRename(trimmed)
                                savedNotice = true
                            }
                        },
                        variant = PixelButtonVariant.PRIMARY,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Сохранить имя", fontFamily = font, fontWeight = FontWeight.Bold)
                    }
                    if (savedNotice) {
                        Text(
                            text = "Имя обновлено!",
                            color = if (isGlass) g.success else c.success,
                            fontFamily = font,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                        )
                    }
                }

                // Цвет пламени
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Цвет пламени",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    for (item in MascotProgression.MASCOT_FLAME_COLORS) {
                        val unlocked = progress.unlocks.colors[item.id] == true
                        val selected = mascot.flameColor == item.id
                        val itemShape = RoundedCornerShape(if (isGlass) 14.dp else 0.dp)
                        val swatchShape = if (isGlass) CircleShape else RoundedCornerShape(0.dp)
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(itemShape)
                                .background(
                                    color = when {
                                        selected && isGlass -> g.accent.copy(alpha = 0.16f)
                                        selected -> c.headerBg
                                        isGlass -> g.insetBg
                                        else -> c.surface
                                    },
                                    shape = itemShape,
                                )
                                .border(
                                    if (isGlass) 1.dp else 2.dp,
                                    if (selected) {
                                        if (isGlass) g.accent else c.accent
                                    } else {
                                        if (isGlass) g.borderBottom else c.border
                                    },
                                    itemShape,
                                )
                                .clickable(enabled = unlocked) {
                                    onCustomize(item.id, null)
                                }
                                .padding(10.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = item.label,
                                    color = if (unlocked) {
                                        if (isGlass) g.text else c.text
                                    } else {
                                        if (isGlass) g.textMuted else c.textMuted
                                    },
                                    fontFamily = font,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    for (hex in item.swatches) {
                                        Box(
                                            modifier = Modifier
                                                .size(14.dp)
                                                .clip(swatchShape)
                                                .background(Color(hex), swatchShape)
                                                .border(1.dp, if (isGlass) g.borderBottom else c.border, swatchShape),
                                        )
                                    }
                                }
                            }
                            Spacer(Modifier.height(3.dp))
                            Text(
                                text = when {
                                    selected -> "Выбран сейчас"
                                    unlocked -> "Открыт"
                                    else -> "Открывается: ${item.requirement}"
                                },
                                color = if (isGlass) g.textMuted else c.textMuted,
                                fontFamily = font,
                                fontSize = 12.sp,
                            )
                        }
                    }
                }

                // Аксессуары
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Аксессуары",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    for (item in MascotProgression.MASCOT_ACCESSORIES) {
                        val unlocked = progress.unlocks.accessories[item.id] == true
                        val selected = mascot.accessory == item.id
                        val itemShape = RoundedCornerShape(if (isGlass) 14.dp else 0.dp)
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(itemShape)
                                .background(
                                    color = when {
                                        selected && isGlass -> g.accent.copy(alpha = 0.16f)
                                        selected -> c.headerBg
                                        isGlass -> g.insetBg
                                        else -> c.surface
                                    },
                                    shape = itemShape,
                                )
                                .border(
                                    if (isGlass) 1.dp else 2.dp,
                                    if (selected) {
                                        if (isGlass) g.accent else c.accent
                                    } else {
                                        if (isGlass) g.borderBottom else c.border
                                    },
                                    itemShape,
                                )
                                .clickable(enabled = unlocked) {
                                    onCustomize(null, item.id)
                                }
                                .padding(10.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = item.label,
                                    color = if (unlocked) {
                                        if (isGlass) g.text else c.text
                                    } else {
                                        if (isGlass) g.textMuted else c.textMuted
                                    },
                                    fontFamily = font,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                )
                                if (selected) {
                                    PixelBadge(text = "Надето", tone = PixelBadgeTone.ACCENT)
                                }
                            }
                            Spacer(Modifier.height(3.dp))
                            Text(
                                text = if (unlocked) "Доступно" else "Открывается: ${item.requirement}",
                                color = if (isGlass) g.textMuted else c.textMuted,
                                fontFamily = font,
                                fontSize = 12.sp,
                            )
                        }
                    }
                }

                // Ступени эволюции
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Ступени эволюции",
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        MascotProgression.MASCOT_STAGES.forEachIndexed { idx, stage ->
                            val reached = idx <= progress.stageIndex
                            PixelBadge(
                                text = "${stage.label} (${stage.minHours}ч)",
                                tone = when {
                                    idx == progress.stageIndex -> PixelBadgeTone.ACCENT
                                    reached -> PixelBadgeTone.SUCCESS
                                    else -> PixelBadgeTone.NEUTRAL
                                },
                            )
                        }
                    }
                }
            }
        }
    }
}
