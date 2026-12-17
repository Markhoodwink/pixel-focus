package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import ru.markkun.pixelfocus.service.AmbientAudioPlayer
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private const val EYE_RESET_SECONDS = 20

@Composable
fun EyeReset2020Dialog(
    onDismiss: () -> Unit,
) {
    val g = LocalGlassColors.current
    var remainingSec by remember { mutableIntStateOf(EYE_RESET_SECONDS) }
    var running by remember { mutableStateOf(true) }
    var chimed by remember { mutableStateOf(false) }

    LaunchedEffect(running, remainingSec) {
        if (!running || remainingSec <= 0) return@LaunchedEffect
        while (isActive && remainingSec > 0) {
            delay(1000L)
            remainingSec = maxOf(0, remainingSec - 1)
            if (remainingSec == 0) {
                running = false
                if (!chimed) {
                    chimed = true
                    AmbientAudioPlayer.playEyeResetChime()
                }
                break
            }
        }
    }

    val barShape = remember { RoundedCornerShape(999.dp) }
    val progress = ((EYE_RESET_SECONDS - remainingSec).toFloat() / EYE_RESET_SECONDS.toFloat()).coerceIn(0f, 1f)

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = "Перезагрузка зрения (20-20-20)",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 17.sp,
                    textAlign = TextAlign.Center,
                )

                Box(
                    modifier = Modifier
                        .size(132.dp)
                        .clip(CircleShape)
                        .background(g.insetBg, CircleShape)
                        .border(
                            width = 2.dp,
                            color = if (remainingSec == 0) g.success else g.accent,
                            shape = CircleShape,
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "00:%02d".format(remainingSec),
                            color = g.text,
                            style = TextStyle(
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 36.sp,
                                fontFeatureSettings = "tnum",
                            ),
                        )
                        Text(
                            text = if (remainingSec == 0) "Глаза отдохнули" else "20-20-20",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 11.sp,
                        )
                    }
                }

                Text(
                    text = if (remainingSec == 0) {
                        "Готово! Можно вернуться к экрану или закрыть глаза ещё на минуту."
                    } else {
                        "Переведите взгляд на предмет вдали (6+ м) — по окончании прозвучит мягкий сигнал."
                    },
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontSize = 13.sp,
                    textAlign = TextAlign.Center,
                )

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(8.dp)
                        .clip(barShape)
                        .background(g.ringTrack, barShape)
                        .border(1.dp, g.borderBottom, barShape),
                ) {
                    if (progress > 0f) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(progress)
                                .fillMaxHeight()
                                .background(Brush.horizontalGradient(listOf(g.ringStart, g.success))),
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    GlassButton(
                        onClick = {
                            chimed = false
                            remainingSec = EYE_RESET_SECONDS
                            running = true
                        },
                        variant = GlassButtonVariant.SECONDARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Повторить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                    GlassButton(
                        onClick = onDismiss,
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Закрыть", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                }
            }
        }
    }
}
