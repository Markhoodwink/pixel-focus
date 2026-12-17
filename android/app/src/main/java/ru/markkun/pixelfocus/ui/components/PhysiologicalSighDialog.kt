package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import kotlin.math.PI
import kotlin.math.cos
import ru.markkun.pixelfocus.service.AmbientAudioPlayer
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private const val INHALE1_MS = 2500L
private const val INHALE2_MS = 1000L
private const val EXHALE_MS = 5500L
private const val CYCLE_MS = INHALE1_MS + INHALE2_MS + EXHALE_MS

private data class SighPhaseVisual(
    val phaseId: String,
    val label: String,
    val subLabel: String,
    val scale: Float,
)

private fun resolveSighPhase(elapsedInCycleMs: Long): SighPhaseVisual = when {
    elapsedInCycleMs < INHALE1_MS -> {
        val t = elapsedInCycleMs.toFloat() / INHALE1_MS.toFloat()
        val eased = (0.5 - 0.5 * cos(PI * t)).toFloat()
        SighPhaseVisual("inhale1", "Вдох носом", "2.5 сек · глубоко", 0.62f + eased * 0.26f)
    }
    elapsedInCycleMs < INHALE1_MS + INHALE2_MS -> {
        val t = (elapsedInCycleMs - INHALE1_MS).toFloat() / INHALE2_MS.toFloat()
        val eased = (0.5 - 0.5 * cos(PI * t)).toFloat()
        SighPhaseVisual("inhale2", "Короткий довдох", "1.0 сек · до конца", 0.88f + eased * 0.12f)
    }
    else -> {
        val t = (elapsedInCycleMs - INHALE1_MS - INHALE2_MS).toFloat() / EXHALE_MS.toFloat()
        val eased = (0.5 - 0.5 * cos(PI * t)).toFloat()
        SighPhaseVisual("exhale", "Длинный спокойный выдох", "5.5 сек · мягко через рот", 1.0f - eased * 0.38f)
    }
}

@Composable
fun PhysiologicalSighDialog(
    onDismiss: () -> Unit,
) {
    val g = LocalGlassColors.current
    var totalCycles by remember { mutableIntStateOf(6) }
    var running by remember { mutableStateOf(true) }
    var soundCue by remember { mutableStateOf(false) }
    var elapsedMs by remember { mutableLongStateOf(0L) }
    var lastCueToken by remember { mutableStateOf<String?>(null) }

    val totalTargetMs = totalCycles * CYCLE_MS
    val completed = elapsedMs >= totalTargetMs

    LaunchedEffect(running, totalTargetMs) {
        if (!running || elapsedMs >= totalTargetMs) return@LaunchedEffect
        val baseElapsed = elapsedMs
        val startFrameMs = withFrameMillis { it }
        while (running) {
            val nowFrameMs = withFrameMillis { it }
            val next = minOf(totalTargetMs, baseElapsed + maxOf(0L, nowFrameMs - startFrameMs))
            elapsedMs = next
            if (next >= totalTargetMs) {
                running = false
                break
            }
        }
    }

    val currentCycle = minOf(totalCycles, (elapsedMs / CYCLE_MS).toInt() + 1)
    val inCycleMs = if (completed) 0L else elapsedMs % CYCLE_MS
    val phase = if (completed) {
        SighPhaseVisual("exhale", "Готово", "Пульс и фокус выровнены", 0.72f)
    } else {
        resolveSighPhase(inCycleMs)
    }

    LaunchedEffect(running, completed, soundCue, currentCycle, phase.phaseId) {
        if (!running || completed || !soundCue) {
            lastCueToken = null
            return@LaunchedEffect
        }
        val token = "$currentCycle:${phase.phaseId}"
        if (lastCueToken != token) {
            lastCueToken = token
            AmbientAudioPlayer.playBreathCue(phase.phaseId)
        }
    }

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = "Физиологический вздох",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 18.sp,
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    for (count in listOf(6, 12, 18)) {
                        GlassButton(
                            onClick = {
                                totalCycles = count
                                elapsedMs = 0L
                                lastCueToken = null
                                running = true
                            },
                            variant = if (totalCycles == count) GlassButtonVariant.PRIMARY else GlassButtonVariant.NEUTRAL,
                            modifier = Modifier.weight(1f),
                            minHeight = 34.dp,
                        ) {
                            Text(
                                text = "$count циклов",
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 12.sp,
                            )
                        }
                    }
                }

                Box(
                    modifier = Modifier.size(182.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Spacer(
                        modifier = Modifier
                            .size(176.dp)
                            .graphicsLayer {
                                scaleX = phase.scale
                                scaleY = phase.scale
                            }
                            .drawWithCache {
                                val r = size.minDimension / 2f
                                val fillBrush = Brush.radialGradient(
                                    colors = listOf(
                                        g.accent.copy(alpha = 0.28f),
                                        g.secondary.copy(alpha = 0.14f),
                                        Color.Transparent,
                                    ),
                                )
                                val stroke = Stroke(width = 2.dp.toPx())
                                onDrawBehind {
                                    drawCircle(brush = fillBrush, radius = r)
                                    drawCircle(
                                        color = g.accent.copy(alpha = 0.52f),
                                        radius = r - 1.dp.toPx(),
                                        style = stroke,
                                    )
                                }
                            },
                    )
                    Column(
                        modifier = Modifier.padding(horizontal = 16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text(
                            text = "Цикл $currentCycle из $totalCycles",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 11.sp,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = phase.label,
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = phase.subLabel,
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 11.sp,
                            textAlign = TextAlign.Center,
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    if (completed) {
                        GlassButton(
                            onClick = {
                                elapsedMs = 0L
                                lastCueToken = null
                                running = true
                            },
                            variant = GlassButtonVariant.PRIMARY,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Повторить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    } else {
                        GlassButton(
                            onClick = { running = !running },
                            variant = if (running) GlassButtonVariant.SECONDARY else GlassButtonVariant.PRIMARY,
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(
                                text = if (running) "Пауза" else "Продолжить",
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                            )
                        }
                    }
                    GlassButton(
                        onClick = { soundCue = !soundCue },
                        variant = if (soundCue) GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = if (soundCue) "Сигнал: вкл" else "Сигнал: выкл",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 12.sp,
                        )
                    }
                }

                GlassButton(
                    onClick = onDismiss,
                    variant = GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.fillMaxWidth(),
                    minHeight = 38.dp,
                ) {
                    Text("Закрыть", fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                }
            }
        }
    }
}
