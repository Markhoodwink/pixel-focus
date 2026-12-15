package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.MascotProgressSummary
import ru.markkun.pixelfocus.data.MascotState
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MascotPanel(
    mascot: MascotState,
    progress: MascotProgressSummary,
    mood: MascotMood,
    microScene: MascotMicroScene,
    isFocusing: Boolean,
    speechText: String?,
    pokeTick: Int,
    onPoke: () -> Unit,
    onFeed: () -> Unit,
    onOpenWardrobe: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val c = LocalPixelColors.current
    val nextStageLabel = progress.nextStage?.let {
        "До «${it.label}» (${progress.nextStageHours} ч)"
    } ?: "Максимальная ступень"

    PixelCard(alt = true, modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            MascotShowcaseFrame(
                flameColor = mascot.flameColor,
                sizeDp = 84.dp,
                onClick = onPoke,
                contentDescriptionLabel = "Огонёк ${mascot.name}",
            ) {
                PixelFlameCanvas(
                    stageId = progress.stage.id,
                    heatTier = progress.heatTier.id,
                    flameColor = mascot.flameColor,
                    accessory = mascot.accessory,
                    mood = mood,
                    microScene = microScene,
                    pokeTick = pokeTick,
                )
            }

            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Text(
                        text = mascot.name,
                        color = c.text,
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    PixelBadge(
                        text = progress.stage.label,
                        tone = PixelBadgeTone.SECONDARY,
                    )
                    if (isFocusing) {
                        PixelBadge(
                            text = progress.heatTier.label,
                            tone = PixelBadgeTone.ACCENT,
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(10.dp)
                            .background(c.surface)
                            .border(1.5.dp, c.border),
                    ) {
                        val fraction = (progress.stageProgressPercent / 100f).coerceIn(0f, 1f)
                        if (fraction > 0f) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth(fraction)
                                    .fillMaxHeight()
                                    .background(c.accent),
                            )
                        }
                    }
                    Text(
                        text = "${progress.effectiveXp} XP",
                        color = c.textMuted,
                        fontFamily = PixelifyFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                    )
                }

                Text(
                    text = if (!speechText.isNullOrBlank()) "«$speechText»" else nextStageLabel,
                    color = c.textMuted,
                    fontFamily = PixelifyFontFamily,
                    fontSize = 13.sp,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }

        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            PixelButton(
                onClick = onFeed,
                enabled = mascot.treats > 0,
                variant = if (mascot.treats > 0) PixelButtonVariant.PRIMARY else PixelButtonVariant.NEUTRAL,
                modifier = Modifier.weight(1f),
            ) {
                Text(
                    text = "Покормить (${mascot.treats})",
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }

            PixelButton(
                onClick = onOpenWardrobe,
                variant = PixelButtonVariant.SECONDARY,
                modifier = Modifier.weight(1f),
            ) {
                Text(
                    text = "Гардероб",
                    fontFamily = PixelifyFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }
        }
    }
}
