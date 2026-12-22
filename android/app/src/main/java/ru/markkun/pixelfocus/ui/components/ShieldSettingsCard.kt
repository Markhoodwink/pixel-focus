package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun ShieldExtraSettings(
    shieldStartGraceSec: Int,
    messengerSnoozeLimitPerBlock: Int,
    onSetShieldStartGraceSec: (Int) -> Unit,
    onSetMessengerSnoozeLimitPerBlock: (Int) -> Unit,
) {
    val g = LocalGlassColors.current
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = "Буфер старта щита: $shieldStartGraceSec сек",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
            )
            Spacer(Modifier.height(4.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                for (preset in listOf(0, 30, 60, 120)) {
                    GlassButton(
                        onClick = { onSetShieldStartGraceSec(preset) },
                        variant = if (shieldStartGraceSec == preset) GlassButtonVariant.PRIMARY else GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1f),
                        minHeight = 32.dp,
                    ) {
                        Text("${preset}с", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp)
                    }
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Лимит «Отложить» (мессенджеры)",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
                modifier = Modifier.weight(1f).padding(end = 8.dp),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                for (limit in listOf(0, 1, 2)) {
                    GlassButton(
                        onClick = { onSetMessengerSnoozeLimitPerBlock(limit) },
                        variant = if (messengerSnoozeLimitPerBlock == limit) GlassButtonVariant.PRIMARY else GlassButtonVariant.NEUTRAL,
                        minHeight = 32.dp,
                    ) {
                        Text("$limit", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}
