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
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Locale
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.HonestAnalyticsResult
import ru.markkun.pixelfocus.data.MIN_HONEST_SAMPLE_SIZE
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun HonestMetricsSection(honest: HonestAnalyticsResult) {
    val g = LocalGlassColors.current
    val innerShape = remember { RoundedCornerShape(10.dp) }
    val peakBucket = honest.peakTimeBucketId?.let { id -> honest.timeOfDayBuckets.find { it.id == id } }

    GlassCard {
        Text(
            text = "Фактические показатели (7 дней)",
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 16.sp,
        )
        Spacer(Modifier.height(2.dp))
        Text(
            text = "Незавершённый сегодня исключён из % цели и средних · пики только при n≥$MIN_HONEST_SAMPLE_SIZE",
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 12.sp,
        )
        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            MetricMiniTile(
                title = "Будни (${honest.weekdayGoalMin}м)",
                value = honest.completedDays.weekdayAvgMin?.let { "$it мин/дн" } ?: "—",
                sub = "n=${honest.completedDays.weekdayDaysCount} заверш.",
                modifier = Modifier.weight(1f),
            )
            MetricMiniTile(
                title = "Выходные (${honest.weekendGoalMin}м)",
                value = honest.completedDays.weekendAvgMin?.let { "$it мин/дн" } ?: "—",
                sub = "n=${honest.completedDays.weekendDaysCount} заверш.",
                modifier = Modifier.weight(1f),
            )
        }
        Spacer(Modifier.height(8.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            MetricMiniTile(
                title = "Выполнение цели",
                value = honest.completedDays.goalCompletionPercent?.let { "$it%" } ?: "—",
                sub = "${honest.completedDays.daysMetGoal}/${honest.completedDays.totalCompletedDays} заверш. дн",
                modifier = Modifier.weight(1f),
            )
            MetricMiniTile(
                title = "Разбор от физики",
                value = honest.physics.physicsReviewSharePercent?.let { "$it%" } ?: "—",
                sub = "Акт ${honest.workType.activePercent}% · Разб ${honest.workType.reviewPercent}% · Пасс ${honest.workType.passivePercent}%",
                modifier = Modifier.weight(1f),
            )
        }

        Spacer(Modifier.height(10.dp))
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(innerShape)
                .background(g.surfaceRaised, innerShape)
                .border(1.dp, g.hairline, innerShape)
                .padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Время суток",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
                )
                Text(
                    text = if (peakBucket != null) {
                        "Пик (n=${peakBucket.sessionCount}): ${peakBucket.label}"
                    } else {
                        "Пик: мало данных (n<$MIN_HONEST_SAMPLE_SIZE)"
                    },
                    color = if (peakBucket != null) g.accent else g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontSize = 11.sp,
                )
            }
            for (b in honest.timeOfDayBuckets) {
                val qual = b.avgFocusQuality?.let { String.format(Locale.US, "%.1f", it) } ?: "—"
                val dph = b.realDistractionsPerHour?.let { String.format(Locale.US, "%.1f", it) } ?: "—"
                val sampleNote = if (!b.hasEnoughData && b.sessionCount > 0) " (мало данных)" else ""
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = "${b.label}$sampleNote",
                        color = if (b.id == honest.peakTimeBucketId) g.accent else g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                    )
                    Text(
                        text = "${b.totalMinutes}м · n=${b.sessionCount} · к:$qual · о:$dph/ч",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                    )
                }
            }
            if (honest.distractions.excludedMusicCount > 0) {
                Text(
                    text = "Исключено событий фоновой музыки: ${honest.distractions.excludedMusicCount}",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontSize = 11.sp,
                )
            }
        }

        Spacer(Modifier.height(6.dp))
        Text(
            text = "Активно: ${Formatters.formatDurationRu(honest.workType.activeSec)} · Разбор: ${Formatters.formatDurationRu(honest.workType.reviewSec)} · Пассив: ${Formatters.formatDurationRu(honest.workType.passiveSec)}",
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 11.sp,
        )
    }
}

@Composable
private fun MetricMiniTile(
    title: String,
    value: String,
    sub: String,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(10.dp) }
    Column(
        modifier = modifier
            .clip(shape)
            .background(g.surfaceRaised, shape)
            .border(1.dp, g.hairline, shape)
            .padding(10.dp),
    ) {
        Text(
            text = title,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 11.sp,
        )
        Spacer(Modifier.height(2.dp))
        Text(
            text = value,
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 15.sp,
        )
        Text(
            text = sub,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 10.sp,
        )
    }
}
