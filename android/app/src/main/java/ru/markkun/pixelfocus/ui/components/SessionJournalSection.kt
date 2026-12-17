package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import ru.markkun.pixelfocus.data.Formatters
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
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            GlassBadge(text = "Записей: ${recentSessions.size}", tone = GlassBadgeTone.NEUTRAL)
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
) {
    val g = LocalGlassColors.current
    val shape = RoundedCornerShape(14.dp)
    val formattedTime = runCatching {
        Instant.parse(item.endedAt).atZone(ZoneId.systemDefault()).format(JOURNAL_DATE_FMT)
    }.getOrDefault("")
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(g.insetBg, shape)
            .border(1.dp, g.borderBottom, shape)
            .padding(horizontal = 12.dp, vertical = 9.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = Modifier.weight(1f),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                FocusIcon(id = item.modeIcon, sizeDp = 16.dp)
                Text(
                    text = item.modeName,
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                GlassBadge(
                    text = if (item.isClean) "Чисто" else "Срыв",
                    tone = if (item.isClean) GlassBadgeTone.SUCCESS else GlassBadgeTone.WARNING,
                )
                if (!item.protocol.isNullOrBlank()) {
                    GlassBadge(
                        text = StudyCycles.formatProtocolShortLabel(item.protocol),
                        tone = GlassBadgeTone.SECONDARY,
                    )
                }
            }
            Text(
                text = "${Formatters.formatShortDurationRu(item.elapsedSec)}${if (formattedTime.isNotEmpty()) " · $formattedTime" else ""}",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 11.sp,
            )
        }
        if (item.focusQuality != null || !item.cycleGoal.isNullOrBlank()) {
            val details = buildList {
                item.focusQuality?.let { add("Фокус: ${StudyCycles.formatFocusQualityLabel(it)}") }
                item.cycleGoal?.let { add("Цель: $it") }
            }.joinToString(" · ")
            Text(
                text = details,
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
            )
        }
        if (!item.note.isNullOrBlank()) {
            Text(
                text = "«${item.note}»",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontStyle = FontStyle.Italic,
                fontSize = 12.sp,
            )
        }
    }
}
