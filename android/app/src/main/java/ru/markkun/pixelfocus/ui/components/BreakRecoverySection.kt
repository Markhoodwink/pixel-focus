package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.getAllBreakIdeas
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BreakRecoverySection(
    customBreakIdeas: List<String>,
    onOpenQuietPause: () -> Unit,
    onOpenBreathing: () -> Unit,
    onOpenEyeReset: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val ideas = remember(customBreakIdeas) { getAllBreakIdeas(customBreakIdeas) }
    var ideaIndex by remember { mutableIntStateOf(0) }

    LaunchedEffect(ideas.size) {
        ideaIndex = 0
    }

    val currentIdea = ideas.getOrNull(ideaIndex % maxOf(1, ideas.size)).orEmpty()

    GlassCard(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(14.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(3.dp),
                ) {
                    Text(
                        text = "ВОССТАНОВЛЕНИЕ",
                        color = g.secondary,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                        letterSpacing = 0.8.sp,
                    )
                    Text(
                        text = currentIdea,
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                    )
                }

                if (ideas.size > 1) {
                    GlassButton(
                        onClick = { ideaIndex = (ideaIndex + 1) % ideas.size },
                        variant = GlassButtonVariant.NEUTRAL,
                        minHeight = 32.dp,
                    ) {
                        Text(
                            text = "↻ Другая",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 12.sp,
                        )
                    }
                }
            }

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GlassButton(
                    onClick = onOpenQuietPause,
                    variant = GlassButtonVariant.SECONDARY,
                    minHeight = 36.dp,
                ) {
                    Text(
                        text = "Тихая пауза",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 12.sp,
                    )
                }
                GlassButton(
                    onClick = onOpenBreathing,
                    variant = GlassButtonVariant.NEUTRAL,
                    minHeight = 36.dp,
                ) {
                    Text(
                        text = "Дыхание",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 12.sp,
                    )
                }
                GlassButton(
                    onClick = onOpenEyeReset,
                    variant = GlassButtonVariant.NEUTRAL,
                    minHeight = 36.dp,
                ) {
                    Text(
                        text = "Глаза 20-20-20",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 12.sp,
                    )
                }
            }
        }
    }
}
