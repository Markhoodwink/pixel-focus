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
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.MascotProgressSummary
import ru.markkun.pixelfocus.data.MascotState
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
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
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val nextStageLabel = progress.nextStage?.let {
        "До «${it.label}» (${progress.nextStageHours} ч)"
    } ?: "Максимальная ступень"

    PixelCard(alt = true, modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (isGlass) {
                val palette = FlamePalettes.forColor(mascot.flameColor)
                Box(
                    modifier = Modifier
                        .size(86.dp)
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
                        )
                        .clickable(onClick = onPoke),
                    contentAlignment = Alignment.Center,
                ) {
                    SmoothFlameCanvas(
                        stageId = progress.stage.id,
                        heatTier = progress.heatTier.id,
                        flameColor = mascot.flameColor,
                        accessory = mascot.accessory,
                        mood = mood,
                        pokeTick = pokeTick,
                        contentDescriptionLabel = "Огонёк ${mascot.name}",
                    )
                }
            } else {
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
                        color = if (isGlass) g.text else c.text,
                        fontFamily = font,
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
                    val barShape = RoundedCornerShape(if (isGlass) 999.dp else 0.dp)
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(if (isGlass) 8.dp else 10.dp)
                            .clip(barShape)
                            .background(if (isGlass) g.ringTrack else c.surface, barShape)
                            .border(
                                if (isGlass) 1.dp else 1.5.dp,
                                if (isGlass) g.borderBottom else c.border,
                                barShape,
                            ),
                    ) {
                        val fraction = (progress.stageProgressPercent / 100f).coerceIn(0f, 1f)
                        if (fraction > 0f) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth(fraction)
                                    .fillMaxHeight()
                                    .background(
                                        Brush.horizontalGradient(
                                            if (isGlass) listOf(g.ringStart, g.ringEnd) else listOf(c.accent, c.accent),
                                        ),
                                    ),
                            )
                        }
                    }
                    Text(
                        text = "${progress.effectiveXp} XP",
                        color = if (isGlass) g.textMuted else c.textMuted,
                        fontFamily = font,
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                    )
                }

                Text(
                    text = if (!speechText.isNullOrBlank()) "«$speechText»" else nextStageLabel,
                    color = if (isGlass) g.textMuted else c.textMuted,
                    fontFamily = font,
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
                    fontFamily = font,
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
                    fontFamily = font,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }
        }
    }
}
