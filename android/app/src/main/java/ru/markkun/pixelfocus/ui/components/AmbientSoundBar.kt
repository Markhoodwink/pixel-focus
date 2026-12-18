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
    embedded: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(10.dp) }
    val chipShape = remember { RoundedCornerShape(8.dp) }
    val unselectedChipBg = if (embedded) g.surfaceRaised else g.surface

    val containerModifier = if (embedded) {
        modifier.fillMaxWidth()
    } else {
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(g.surfaceRaised, shape)
            .border(1.dp, g.hairline, shape)
            .padding(12.dp)
    }

    Column(
        modifier = containerModifier,
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Фоновый звук",
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
            Text(
                text = if (sound == "off") "Выкл" else "${(volume * 100).roundToInt()}%",
                color = if (sound == "off") g.textMuted else g.accent,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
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
                            color = if (selected) g.chipActiveBg else unselectedChipBg,
                            shape = chipShape,
                        )
                        .border(
                            width = 1.dp,
                            color = if (selected) g.chipActiveBorder else g.hairline,
                            shape = chipShape,
                        )
                        .clickable { onSelectSound(id) }
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                ) {
                    Text(
                        text = label,
                        color = if (selected) g.chipActiveText else g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                        maxLines = 1,
                    )
                }
            }

            for (track in customSounds) {
                val customSoundId = "custom:${track.id}"
                val selected = sound == customSoundId
                Row(
                    modifier = Modifier
                        .widthIn(max = 156.dp)
                        .clip(chipShape)
                        .background(
                            color = if (selected) g.chipActiveBg else unselectedChipBg,
                            shape = chipShape,
                        )
                        .border(
                            width = 1.dp,
                            color = if (selected) g.chipActiveBorder else g.hairline,
                            shape = chipShape,
                        )
                        .clickable { onSelectSound(if (selected) "off" else customSoundId) }
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    FocusIcon(
                        id = "music",
                        sizeDp = 13.dp,
                        tint = if (selected) g.chipActiveText else g.textMuted,
                    )
                    Text(
                        text = track.name,
                        color = if (selected) g.chipActiveText else g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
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
                        .background(unselectedChipBg, chipShape)
                        .border(1.dp, g.hairlineStrong, chipShape)
                        .clickable(onClick = onAddCustomSound)
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                ) {
                    Text(
                        text = "+ Свой звук",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                        maxLines = 1,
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
