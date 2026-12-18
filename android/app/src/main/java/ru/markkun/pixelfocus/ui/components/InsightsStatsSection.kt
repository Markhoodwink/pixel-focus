package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.StudyInsight
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private fun categoryTagRu(category: String): String = when (category) {
    "overwork_daily", "continuous_overload" -> "Перегруз"
    "weekly_slump", "inactivity_gap" -> "Спад"
    "late_night_fatigue" -> "Ритм"
    "subject_imbalance" -> "Баланс"
    "best_protocol_peak" -> "Инсайт"
    "positive_momentum" -> "Прогресс"
    else -> "Совет"
}

private fun severityTone(severity: String): GlassBadgeTone = when (severity) {
    "warning" -> GlassBadgeTone.ACCENT
    "nudge" -> GlassBadgeTone.WARNING
    "positive" -> GlassBadgeTone.SUCCESS
    else -> GlassBadgeTone.SECONDARY
}

@Composable
fun InsightRowCard(
    insight: StudyInsight,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    GlassCard(
        modifier = modifier.fillMaxWidth(),
        contentPadding = PaddingValues(14.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    modifier = Modifier.weight(1f).padding(end = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    GlassBadge(
                        text = categoryTagRu(insight.category),
                        tone = severityTone(insight.severity),
                    )
                    Text(
                        text = insight.title,
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                if (!insight.metricBadge.isNullOrBlank()) {
                    Text(
                        text = insight.metricBadge,
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                        maxLines = 1,
                    )
                }
            }

            Text(
                text = insight.message,
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontSize = 13.sp,
            )
        }
    }
}
