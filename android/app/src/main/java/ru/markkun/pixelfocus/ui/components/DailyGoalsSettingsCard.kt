package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.MAX_DAILY_GOAL_MINUTES
import ru.markkun.pixelfocus.data.MIN_DAILY_GOAL_MINUTES
import ru.markkun.pixelfocus.data.normalizeWeekdayGoalMin
import ru.markkun.pixelfocus.data.normalizeWeekendGoalMin
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun DailyGoalsSettingsCard(
    dailyGoalMinutes: Int,
    weekdayGoalMin: Int?,
    weekendGoalMin: Int,
    onSetWeekdayGoalMin: (Int) -> Unit,
    onSetWeekendGoalMin: (Int) -> Unit,
) {
    val g = LocalGlassColors.current
    val weekday = normalizeWeekdayGoalMin(weekdayGoalMin, dailyGoalMinutes)
    val weekend = normalizeWeekendGoalMin(weekendGoalMin)

    Column(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Цель в будни (Пн–Пт)",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
            )
            Text(
                text = "$weekday мин",
                color = g.accent,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
        }
        Slider(
            value = weekday.toFloat(),
            onValueChange = { onSetWeekdayGoalMin((it.toInt() / 15) * 15) },
            valueRange = MIN_DAILY_GOAL_MINUTES.toFloat()..MAX_DAILY_GOAL_MINUTES.toFloat(),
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
            for (preset in listOf(60, 120, 180, 240)) {
                GlassButton(
                    onClick = { onSetWeekdayGoalMin(preset) },
                    variant = if (weekday == preset) GlassButtonVariant.PRIMARY else GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                    minHeight = 34.dp,
                ) {
                    Text("${preset}м", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp)
                }
            }
        }

        Spacer(Modifier.height(10.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Цель в выходные (Сб–Вс)",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
            )
            Text(
                text = "$weekend мин",
                color = g.accent,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
        }
        Slider(
            value = weekend.toFloat(),
            onValueChange = { onSetWeekendGoalMin((it.toInt() / 15) * 15) },
            valueRange = MIN_DAILY_GOAL_MINUTES.toFloat()..MAX_DAILY_GOAL_MINUTES.toFloat(),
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
            for (preset in listOf(180, 240, 300, 360)) {
                GlassButton(
                    onClick = { onSetWeekendGoalMin(preset) },
                    variant = if (weekend == preset) GlassButtonVariant.PRIMARY else GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                    minHeight = 34.dp,
                ) {
                    Text("${preset}м", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp)
                }
            }
        }
    }
}
