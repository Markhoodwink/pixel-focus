package ru.markkun.pixelfocus.ui.components

import android.app.TimePickerDialog
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Locale
import ru.markkun.pixelfocus.data.DailyWrapUpHelpers
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun DailyWrapUpSettingsCard(
    enabled: Boolean,
    timeHHmm: String,
    onSetEnabled: (Boolean) -> Unit,
    onSetTime: (String) -> Unit,
) {
    val g = LocalGlassColors.current
    val context = LocalContext.current
    val normalizedTime = DailyWrapUpHelpers.normalizeTime(timeHHmm)
    val (hour, minute) = DailyWrapUpHelpers.parseTimeHourMinute(normalizedTime)

    GlassCard {
        Text(
            text = "Итоги дня",
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 16.sp,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = "Одно спокойное напоминание вечером. Пропускается, если итоги уже записаны на ПК или Android, и откладывается во время фокуса.",
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 13.sp,
        )
        Spacer(Modifier.height(6.dp))

        GlassToggle(
            checked = enabled,
            onCheckedChange = onSetEnabled,
            label = "Напоминание об итогах дня",
            description = "По локальному времени устройства",
        )

        Spacer(Modifier.height(8.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Время напоминания",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
            )
            GlassButton(
                onClick = {
                    TimePickerDialog(
                        context,
                        { _, h, m ->
                            onSetTime(String.format(Locale.US, "%02d:%02d", h, m))
                        },
                        hour,
                        minute,
                        true,
                    ).show()
                },
                enabled = enabled,
                variant = GlassButtonVariant.SECONDARY,
                minHeight = 36.dp,
            ) {
                Text(
                    text = normalizedTime,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 14.sp,
                )
            }
        }

        Spacer(Modifier.height(8.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            for (preset in listOf("21:00", "21:30", "22:00")) {
                GlassButton(
                    onClick = { onSetTime(preset) },
                    enabled = enabled,
                    variant = if (normalizedTime == preset) {
                        GlassButtonVariant.PRIMARY
                    } else {
                        GlassButtonVariant.NEUTRAL
                    },
                    modifier = Modifier.weight(1f),
                    minHeight = 34.dp,
                ) {
                    Text(
                        text = preset,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                    )
                }
            }
        }
    }
}
