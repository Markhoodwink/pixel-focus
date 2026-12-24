package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.AuditExportPeriod
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun AuditExportCard(
    period: AuditExportPeriod,
    lastAuditDateHint: String?,
    notebookNewCount: Int,
    onSelectPeriod: (AuditExportPeriod) -> Unit,
    onCopyAudit: () -> Unit,
    onShareAuditMd: () -> Unit,
    onCopyNotebook: () -> Unit,
) {
    val g = LocalGlassColors.current
    val pillShape = remember { RoundedCornerShape(8.dp) }
    val boxShape = remember { RoundedCornerShape(10.dp) }

    GlassCard {
        Text(
            text = "Экспорт для ИИ-аудита",
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 16.sp,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = "7 фактических таблиц Markdown (Δ к прошлому периоду, задачи, ошибки, очередь, журнал и итоги дня)" +
                if (lastAuditDateHint != null) " · прошлый: $lastAuditDateHint" else " · экспорта не было (7 дн.)",
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 12.sp,
        )
        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            for (opt in AuditExportPeriod.entries) {
                val selected = period == opt
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(pillShape)
                        .background(if (selected) g.chipActiveBg else g.surfaceRaised, pillShape)
                        .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, pillShape)
                        .clickable { onSelectPeriod(opt) }
                        .padding(vertical = 8.dp, horizontal = 4.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = if (opt == AuditExportPeriod.SINCE_LAST) "С прошлого" else opt.labelRu,
                        color = if (selected) g.chipActiveText else g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }

        Spacer(Modifier.height(10.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            GlassButton(
                onClick = onCopyAudit,
                variant = GlassButtonVariant.PRIMARY,
                modifier = Modifier.weight(1.3f),
            ) {
                Text(
                    "Скопировать для ИИ-аудита",
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 12.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            GlassButton(
                onClick = onShareAuditMd,
                variant = GlassButtonVariant.SECONDARY,
                modifier = Modifier.weight(0.7f),
            ) {
                Text(".md", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 13.sp)
            }
        }

        Spacer(Modifier.height(10.dp))
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(boxShape)
                .background(g.surfaceRaised, boxShape)
                .border(1.dp, g.hairline, boxShape)
                .padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Новые задачи для блокнота",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
                )
                Text(
                    text = "Новых: $notebookNewCount",
                    color = if (notebookNewCount > 0) g.accent else g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                )
            }
            GlassButton(
                onClick = onCopyNotebook,
                enabled = notebookNewCount > 0,
                variant = GlassButtonVariant.SECONDARY,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    "Экспорт новых задач для блокнота",
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                )
            }
        }
    }
}
