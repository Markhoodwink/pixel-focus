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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.roundToInt
import ru.markkun.pixelfocus.data.CustomSoundTrack
import ru.markkun.pixelfocus.service.AmbientAudioPlayer
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AmbientSoundBar(
    sound: String,
    volume: Double,
    customSounds: List<CustomSoundTrack> = emptyList(),
    onSelectSound: (String) -> Unit,
    onChangeVolume: (Double) -> Unit,
    onAddCustomSound: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(16.dp) }
    val chipShape = remember { RoundedCornerShape(10.dp) }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(g.insetBg, shape)
            .border(1.dp, g.borderBottom, shape)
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
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 12.sp,
            )
            Text(
                text = if (sound == "off") "Выкл" else "${(volume * 100).roundToInt()}%",
                color = if (sound == "off") g.textMuted else g.accent,
                fontFamily = GlassFontFamily,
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
                Box(
                    modifier = Modifier
                        .clip(chipShape)
                        .background(
                            color = if (selected) g.accentContainer else g.panelTop.copy(alpha = 0.6f),
                            shape = chipShape,
                        )
                        .border(
                            width = 1.dp,
                            color = if (selected) g.accent else g.borderBottom,
                            shape = chipShape,
                        )
                        .clickable { onSelectSound(id) }
                        .padding(horizontal = 10.dp, vertical = 5.dp),
                ) {
                    Text(
                        text = label,
                        color = if (selected) g.text else g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 12.sp,
                    )
                }
            }

            for (track in customSounds) {
                val customSoundId = "custom:${track.id}"
                val selected = sound == customSoundId
                Box(
                    modifier = Modifier
                        .widthIn(max = 150.dp)
                        .clip(chipShape)
                        .background(
                            color = if (selected) g.accentContainer else g.panelTop.copy(alpha = 0.6f),
                            shape = chipShape,
                        )
                        .border(
                            width = 1.dp,
                            color = if (selected) g.accent else g.borderBottom,
                            shape = chipShape,
                        )
                        .clickable { onSelectSound(if (selected) "off" else customSoundId) }
                        .padding(horizontal = 10.dp, vertical = 5.dp),
                ) {
                    Text(
                        text = "♪ ${track.name}",
                        color = if (selected) g.text else g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 12.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }

            if (onAddCustomSound != null) {
                Box(
                    modifier = Modifier
                        .clip(chipShape)
                        .background(g.panelTop.copy(alpha = 0.4f), chipShape)
                        .border(1.dp, g.accent.copy(alpha = 0.55f), chipShape)
                        .clickable(onClick = onAddCustomSound)
                        .padding(horizontal = 10.dp, vertical = 5.dp),
                ) {
                    Text(
                        text = "+ Свой звук",
                        color = g.accent,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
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
                    thumbColor = g.accent,
                    activeTrackColor = g.accent,
                    inactiveTrackColor = g.ringTrack,
                ),
            )
        }
    }
}
