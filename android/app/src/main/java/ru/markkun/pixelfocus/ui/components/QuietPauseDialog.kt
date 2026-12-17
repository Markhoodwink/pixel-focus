package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily

@Composable
fun QuietPauseDialog(
    activeSession: ActiveSession,
    onDismiss: () -> Unit,
) {
    var remainingSec by remember(activeSession.id, activeSession.phaseTargetSec, activeSession.phaseAccumulatedSec) {
        mutableIntStateOf(StateReducer.computePhaseRemainingSec(activeSession) ?: 0)
    }

    LaunchedEffect(activeSession.id, activeSession.status, activeSession.phaseStartedAt, activeSession.phaseTargetSec) {
        remainingSec = StateReducer.computePhaseRemainingSec(activeSession) ?: 0
        if (activeSession.status == "running") {
            while (isActive) {
                delay(1000L)
                remainingSec = StateReducer.computePhaseRemainingSec(activeSession) ?: 0
            }
        }
    }

    val scrimBrush = remember {
        Brush.radialGradient(
            colors = listOf(Color(0xF2151E30), Color(0xFA060A13)),
        )
    }
    val btnShape = remember { RoundedCornerShape(999.dp) }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(scrimBrush)
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = onDismiss,
                )
                .padding(28.dp),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text(
                    text = "ТИХАЯ ПАУЗА",
                    color = Color(0x90E2E8F0),
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 12.sp,
                    letterSpacing = 2.sp,
                )

                Text(
                    text = Formatters.formatClock(remainingSec),
                    color = Color(0xDBF1FAEE),
                    style = TextStyle(
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 58.sp,
                        fontFeatureSettings = "tnum",
                        letterSpacing = (-1.2).sp,
                    ),
                )

                Text(
                    text = "Закрой глаза и посиди в тишине — мозг сейчас закрепляет выученное без новых раздражителей.",
                    color = Color(0xADE2E8F0),
                    fontFamily = GlassFontFamily,
                    fontSize = 15.sp,
                    textAlign = TextAlign.Center,
                )

                Spacer(Modifier.height(6.dp))

                Box(
                    modifier = Modifier
                        .clip(btnShape)
                        .background(Color(0x14FFFFFF), btnShape)
                        .border(1.dp, Color(0x28FFFFFF), btnShape)
                        .clickable(onClick = onDismiss)
                        .padding(horizontal = 22.dp, vertical = 10.dp),
                ) {
                    Text(
                        text = "Закрыть",
                        color = Color(0xCCF1FAEE),
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                    )
                }
            }
        }
    }
}
