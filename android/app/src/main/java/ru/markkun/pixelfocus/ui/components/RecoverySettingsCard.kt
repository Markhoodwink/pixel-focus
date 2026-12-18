package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import ru.markkun.pixelfocus.data.MAX_BREAK_IDEA_LENGTH
import ru.markkun.pixelfocus.data.MAX_CUSTOM_BREAK_IDEAS
import ru.markkun.pixelfocus.data.MAX_DAILY_FATIGUE_MINUTES
import ru.markkun.pixelfocus.data.MIN_DAILY_FATIGUE_MINUTES
import ru.markkun.pixelfocus.data.StudyInsights
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun RecoverySettingsCard(
    dailyFatigueMinutes: Int,
    customBreakIdeas: List<String>,
    onSetDailyFatigueMinutes: (Int) -> Unit,
    onSetCustomBreakIdeas: (List<String>) -> Unit,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    var newIdeaDraft by remember { mutableStateOf("") }
    var ideaError by remember { mutableStateOf<String?>(null) }
    val rowShape = remember { RoundedCornerShape(10.dp) }

    GlassCard(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Восстановление и порог усталости",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 16.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f).padding(end = 8.dp),
            )
            Text(
                text = StudyInsights.formatHmRu(dailyFatigueMinutes),
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
        }

        Spacer(Modifier.height(4.dp))
        Text(
            text = "Дневной лимит для предупреждений о перегрузе и свои офлайн-идеи на перерыв.",
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 13.sp,
        )

        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Порог усталости за день",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
            )
            Text(
                text = "$dailyFatigueMinutes мин",
                color = g.accent,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
        }

        Slider(
            value = dailyFatigueMinutes.toFloat(),
            onValueChange = { raw ->
                val snapped = ((raw.toInt() + 15) / 30) * 30
                onSetDailyFatigueMinutes(snapped.coerceIn(MIN_DAILY_FATIGUE_MINUTES, MAX_DAILY_FATIGUE_MINUTES))
            },
            valueRange = MIN_DAILY_FATIGUE_MINUTES.toFloat()..MAX_DAILY_FATIGUE_MINUTES.toFloat(),
            colors = SliderDefaults.colors(
                thumbColor = g.accent,
                activeTrackColor = g.accent,
                inactiveTrackColor = g.ringTrack,
            ),
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            for ((mins, label) in listOf(240 to "4 ч", 300 to "5 ч", 360 to "6 ч", 480 to "8 ч")) {
                GlassButton(
                    onClick = { onSetDailyFatigueMinutes(mins) },
                    variant = if (dailyFatigueMinutes == mins) GlassButtonVariant.PRIMARY else GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                    minHeight = 36.dp,
                ) {
                    Text(label, fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp)
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Свои идеи для перерыва",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
            )
            Text(
                text = "${customBreakIdeas.size} / $MAX_CUSTOM_BREAK_IDEAS",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 12.sp,
            )
        }

        Spacer(Modifier.height(8.dp))
        for ((idx, idea) in customBreakIdeas.withIndex()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 6.dp)
                    .clip(rowShape)
                    .background(g.surfaceRaised, rowShape)
                    .border(1.dp, g.hairline, rowShape)
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = idea,
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontSize = 13.sp,
                    modifier = Modifier.weight(1f).padding(end = 8.dp),
                )
                GlassButton(
                    onClick = {
                        onSetCustomBreakIdeas(customBreakIdeas.filterIndexed { i, _ -> i != idx })
                    },
                    variant = GlassButtonVariant.DANGER,
                    minHeight = 32.dp,
                ) {
                    Text("Удал.", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp)
                }
            }
        }

        GlassTextField(
            value = newIdeaDraft,
            onValueChange = { newIdeaDraft = it.take(MAX_BREAK_IDEA_LENGTH) },
            placeholder = "Например: Сделать 10 приседаний у окна",
        )

        if (ideaError != null) {
            Spacer(Modifier.height(4.dp))
            Text(
                text = ideaError ?: "",
                color = g.danger,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 12.sp,
            )
        }

        Spacer(Modifier.height(8.dp))
        GlassButton(
            onClick = {
                val trimmed = newIdeaDraft.trim().take(MAX_BREAK_IDEA_LENGTH).trim()
                when {
                    trimmed.isEmpty() -> ideaError = "Введите короткую идею для отдыха."
                    customBreakIdeas.size >= MAX_CUSTOM_BREAK_IDEAS ->
                        ideaError = "Можно добавить не более $MAX_CUSTOM_BREAK_IDEAS идей."
                    customBreakIdeas.any { it.lowercase() == trimmed.lowercase() } ->
                        ideaError = "Такая идея уже добавлена."
                    else -> {
                        onSetCustomBreakIdeas(customBreakIdeas + trimmed)
                        newIdeaDraft = ""
                        ideaError = null
                    }
                }
            },
            enabled = customBreakIdeas.size < MAX_CUSTOM_BREAK_IDEAS,
            variant = GlassButtonVariant.PRIMARY,
            modifier = Modifier.fillMaxWidth(),
            minHeight = 40.dp,
        ) {
            Text("+ Добавить идею", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
        }
    }
}
