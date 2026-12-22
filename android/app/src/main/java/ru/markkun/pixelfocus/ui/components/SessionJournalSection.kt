package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.OlympiadHelpers
import ru.markkun.pixelfocus.data.RecentSessionItem
import ru.markkun.pixelfocus.data.StudyCycles
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private val JOURNAL_DATE_FMT = DateTimeFormatter.ofPattern("dd.MM · HH:mm")

@Composable
fun SessionJournalSection(
    recentSessions: List<RecentSessionItem>,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current

    GlassCard(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "История сессий",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 16.sp,
            )
            Text(
                text = "Записей: ${recentSessions.size}",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 12.sp,
            )
        }

        Spacer(Modifier.height(10.dp))

        if (recentSessions.isEmpty()) {
            Text(
                text = "Завершите первую сессию от 1 минуты — она появится в журнале вместе с заметкой.",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 13.sp,
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for (item in recentSessions) {
                    SessionJournalRow(item = item)
                }
            }
        }
    }
}

@Composable
fun SessionJournalRow(
    item: RecentSessionItem,
    modifier: Modifier = Modifier,
    onEdit: ((String) -> Unit)? = null,
) {
    val g = LocalGlassColors.current
    val shape = RoundedCornerShape(10.dp)
    val formattedTime = runCatching {
        Instant.parse(item.endedAt).atZone(ZoneId.systemDefault()).format(JOURNAL_DATE_FMT)
    }.getOrDefault("")
    val statusDotColor = if (item.isClean) g.success else g.warning
    val statusLabel = if (item.isClean) "Чисто" else "Срыв"
    val protoLabel = item.protocol?.takeIf { it.isNotBlank() }?.let {
        StudyCycles.formatProtocolShortLabel(it)
    }

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(g.surfaceRaised, shape)
            .border(1.dp, g.hairline, shape)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = Modifier.weight(1f).padding(end = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                FocusIcon(id = item.modeIcon, sizeDp = 15.dp, tint = g.textMuted)
                Text(
                    text = item.modeName,
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 14.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .clip(CircleShape)
                        .background(statusDotColor),
                )
                Text(
                    text = if (protoLabel != null) "$statusLabel · $protoLabel" else statusLabel,
                    color = statusDotColor,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 11.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Text(
                text = "${Formatters.formatShortDurationRu(item.elapsedSec)}${if (formattedTime.isNotEmpty()) " · $formattedTime" else ""}",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 11.sp,
                maxLines = 1,
            )
        }
        if (item.isDraft || item.problemsCount > 0 || !item.workType.isNullOrBlank() || onEdit != null) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (!item.workType.isNullOrBlank()) {
                        Text(
                            text = OlympiadHelpers.formatWorkTypeLabel(item.workType),
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 11.sp,
                        )
                    }
                    if (item.isDraft) {
                        GlassBadge(text = "Черновик", tone = GlassBadgeTone.WARNING)
                    }
                    if (item.problemsCount > 0) {
                        Text(
                            text = "Задач: ${item.problemsCount}",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 11.sp,
                        )
                    }
                }
                if (onEdit != null) {
                    GlassButton(
                        onClick = { onEdit(item.id) },
                        variant = if (item.isDraft) GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                        minHeight = 28.dp,
                    ) {
                        Text(
                            text = if (item.isDraft) "Заполнить" else "Изменить",
                            fontFamily = GlassFontFamily,
                            fontSize = 11.sp,
                        )
                    }
                }
            }
        }
        val olympiadTitle = OlympiadHelpers.formatOlympiadLabel(item.olympiadMeta).ifEmpty { item.topic.orEmpty() }
        if (olympiadTitle.isNotBlank()) {
            Text(
                text = olympiadTitle,
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 12.sp,
            )
        }
        if (item.focusQuality != null || !item.cycleGoal.isNullOrBlank()) {
            val details = buildList {
                item.focusQuality?.let { add("Фокус: ${StudyCycles.formatFocusQualityLabel(it)}") }
                item.cycleGoal?.let { add("Цель: $it") }
            }.joinToString(" · ")
            Text(
                text = details,
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
            )
        }
        if (!item.nextStep.isNullOrBlank()) {
            Text(
                text = "Дальше: ${item.nextStep}",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
            )
        }
        if (!item.note.isNullOrBlank() && item.note != item.topic && item.note != item.nextStep) {
            Text(
                text = "«${item.note}»",
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
            )
        }
    }
}
