package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import ru.markkun.pixelfocus.data.MAX_SESSION_NOTE_LENGTH
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private val QUALITY_OPTIONS = listOf(
    1 to "Рассеянно",
    2 to "Норм",
    3 to "Глубокий поток",
)

@Composable
fun SessionNoteDialog(
    onDismiss: () -> Unit,
    onConfirm: (note: String?, focusQuality: Int?) -> Unit,
) {
    val g = LocalGlassColors.current
    var noteDraft by remember { mutableStateOf("") }
    var selectedQuality by remember { mutableStateOf<Int?>(null) }
    val pillShape = remember { RoundedCornerShape(8.dp) }

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = "Итоги и заметка к сессии",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 17.sp,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "Оцените концентрацию и при желании запишите, что удалось изучить.",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 13.sp,
            )

            Spacer(Modifier.height(12.dp))
            Text(
                text = "Качество фокуса",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                for ((value, label) in QUALITY_OPTIONS) {
                    val selected = selectedQuality == value
                    val toneColor = when (value) {
                        1 -> g.warning
                        2 -> g.accent
                        else -> g.success
                    }
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .clip(pillShape)
                            .background(
                                color = if (selected) toneColor.copy(alpha = if (g.isDark) 0.18f else 0.12f) else g.surfaceRaised,
                                shape = pillShape,
                            )
                            .border(
                                width = 1.dp,
                                color = if (selected) toneColor.copy(alpha = 0.55f) else g.hairline,
                                shape = pillShape,
                            )
                            .clickable {
                                selectedQuality = if (selected) null else value
                            }
                            .padding(horizontal = 6.dp, vertical = 8.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = label,
                            color = if (selected) (if (g.isDark) g.text else toneColor) else g.textSecondary,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 11.sp,
                            textAlign = TextAlign.Center,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }

            Spacer(Modifier.height(10.dp))
            GlassTextField(
                value = noteDraft,
                onValueChange = { noteDraft = it.take(MAX_SESSION_NOTE_LENGTH) },
                placeholder = "Например: решил 8 задач по физике",
            )
            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                GlassButton(
                    onClick = { onConfirm(null, null) },
                    variant = GlassButtonVariant.NEUTRAL,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Пропустить", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 13.sp)
                }
                GlassButton(
                    onClick = { onConfirm(noteDraft.trim().ifEmpty { null }, selectedQuality) },
                    variant = GlassButtonVariant.PRIMARY,
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Сохранить", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }
            }
        }
    }
}
