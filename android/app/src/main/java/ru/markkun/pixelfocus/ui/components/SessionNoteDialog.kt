package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import ru.markkun.pixelfocus.data.MAX_SESSION_NOTE_LENGTH
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@Composable
fun SessionNoteDialog(
    onDismiss: () -> Unit,
    onConfirm: (note: String?) -> Unit,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    var noteDraft by remember { mutableStateOf("") }

    Dialog(onDismissRequest = onDismiss) {
        PixelCard(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = "Заметка к сессии",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Необязательно — запишите, что удалось изучить или сделать.",
                color = if (isGlass) g.textMuted else c.textMuted,
                fontFamily = font,
                fontSize = 13.sp,
            )
            Spacer(Modifier.height(10.dp))
            PixelTextField(
                value = noteDraft,
                onValueChange = { noteDraft = it.take(MAX_SESSION_NOTE_LENGTH) },
                placeholder = "Например: решил 8 задач по физике",
            )
            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                PixelButton(
                    onClick = { onConfirm(null) },
                    variant = PixelButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Пропустить", fontFamily = font, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                }
                PixelButton(
                    onClick = { onConfirm(noteDraft.trim().ifEmpty { null }) },
                    variant = PixelButtonVariant.PRIMARY,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Сохранить", fontFamily = font, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                }
            }
        }
    }
}
