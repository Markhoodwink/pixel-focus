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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.roundToInt
import ru.markkun.pixelfocus.service.AmbientAudioPlayer
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AmbientSoundBar(
    sound: String,
    volume: Double,
    onSelectSound: (String) -> Unit,
    onChangeVolume: (Double) -> Unit,
    modifier: Modifier = Modifier,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val shape = RoundedCornerShape(if (isGlass) 16.dp else 0.dp)

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(if (isGlass) g.insetBg else c.bgAlt, shape)
            .border(if (isGlass) 1.dp else 2.dp, if (isGlass) g.borderBottom else c.border, shape)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Фоновый звук",
                color = if (isGlass) g.textMuted else c.textMuted,
                fontFamily = font,
                fontWeight = FontWeight.SemiBold,
                fontSize = 12.sp,
            )
            Text(
                text = if (sound == "off") "Выкл" else "${(volume * 100).roundToInt()}%",
                color = if (sound == "off") {
                    if (isGlass) g.textMuted else c.textMuted
                } else {
                    if (isGlass) g.accent else c.accent
                },
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
            )
        }

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            val options = listOf("off" to "Выкл") + AmbientAudioPlayer.SOUND_OPTIONS
            for ((id, label) in options) {
                val selected = sound == id
                val chipShape = RoundedCornerShape(if (isGlass) 10.dp else 0.dp)
                Box(
                    modifier = Modifier
                        .clip(chipShape)
                        .background(
                            color = when {
                                selected && isGlass -> g.accent.copy(alpha = 0.22f)
                                selected -> c.headerBg
                                isGlass -> g.panelTop.copy(alpha = 0.6f)
                                else -> c.surface
                            },
                            shape = chipShape,
                        )
                        .border(
                            width = if (isGlass) 1.dp else 2.dp,
                            color = when {
                                selected && isGlass -> g.accent
                                selected -> c.accent
                                isGlass -> g.borderBottom
                                else -> c.border
                            },
                            shape = chipShape,
                        )
                        .clickable { onSelectSound(id) }
                        .padding(horizontal = 10.dp, vertical = 5.dp),
                ) {
                    Text(
                        text = label,
                        color = if (selected) {
                            if (isGlass) g.text else c.text
                        } else {
                            if (isGlass) g.textMuted else c.textMuted
                        },
                        fontFamily = font,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 12.sp,
                    )
                }
            }
        }

        if (sound != "off") {
            Slider(
                value = volume.toFloat().coerceIn(0f, 1f),
                onValueChange = { onChangeVolume(it.toDouble()) },
                colors = SliderDefaults.colors(
                    thumbColor = if (isGlass) g.accent else c.accent,
                    activeTrackColor = if (isGlass) g.accent else c.accent,
                    inactiveTrackColor = if (isGlass) g.ringTrack else c.surface,
                ),
            )
        }
    }
}
