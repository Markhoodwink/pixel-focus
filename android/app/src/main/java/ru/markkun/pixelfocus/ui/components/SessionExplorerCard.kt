package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.SessionExplorer
import ru.markkun.pixelfocus.data.SessionExplorerFilter
import ru.markkun.pixelfocus.data.SessionPeriodFilter
import ru.markkun.pixelfocus.data.SessionTimeBucket
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private val BUCKET_ORDER = listOf(
    SessionTimeBucket.MORNING,
    SessionTimeBucket.AFTERNOON,
    SessionTimeBucket.EVENING,
    SessionTimeBucket.NIGHT,
)

private val PROTOCOL_OPTIONS = listOf(
    "all" to "Любой",
    "pomodoro_25_5" to "25/5",
    "deep_50_10" to "50/10",
    "ultradian_90_20" to "90/20",
    "flowmodoro" to "Flow",
    "custom_cycle" to "Свой",
    "stopwatch" to "Секундомер",
)

@Composable
fun SessionExplorerCard(
    sessions: List<FocusSession>,
    modes: List<FocusMode>,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    var filter by remember { mutableStateOf(SessionExplorerFilter()) }
    val stats = remember(sessions, filter) { SessionExplorer.computeStats(sessions, filter) }
    val chipShape = remember { RoundedCornerShape(7.dp) }
    val tileShape = remember { RoundedCornerShape(10.dp) }

    GlassCard(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Счётчик сессий",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 16.sp,
            )
            if (filter.isActive) {
                Text(
                    text = "Сбросить",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                    modifier = Modifier
                        .clip(chipShape)
                        .background(g.surfaceRaised, chipShape)
                        .border(1.dp, g.hairline, chipShape)
                        .clickable { filter = SessionExplorerFilter() }
                        .padding(horizontal = 9.dp, vertical = 4.dp),
                )
            }
        }

        Spacer(Modifier.height(10.dp))

        // Modes row
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            ExplorerChip("Все", filter.modeId == "all") { filter = filter.copy(modeId = "all") }
            for (mode in modes) {
                ExplorerChip(mode.name, filter.modeId == mode.id) { filter = filter.copy(modeId = mode.id) }
            }
        }

        Spacer(Modifier.height(6.dp))

        // Time bucket row
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            for (opt in SessionTimeBucket.entries) {
                ExplorerChip(opt.labelRu, filter.timeBucket == opt) { filter = filter.copy(timeBucket = opt) }
            }
        }

        Spacer(Modifier.height(6.dp))

        // Period + Toggles row
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            for (p in SessionPeriodFilter.entries) {
                ExplorerChip(p.labelRu, filter.period == p) { filter = filter.copy(period = p) }
            }
            ExplorerChip("Только чистые", filter.onlyClean) { filter = filter.copy(onlyClean = !filter.onlyClean) }
            ExplorerChip("С заметкой", filter.onlyWithNote) { filter = filter.copy(onlyWithNote = !filter.onlyWithNote) }
        }

        Spacer(Modifier.height(6.dp))

        // Protocol row
        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            for ((id, label) in PROTOCOL_OPTIONS) {
                ExplorerChip(label, filter.protocol == id) { filter = filter.copy(protocol = id) }
            }
        }

        Spacer(Modifier.height(12.dp))

        // Readout Strip
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            ReadoutTile("Сессий", stats.count.toString(), tileShape, Modifier.weight(1f))
            ReadoutTile("Всего", Formatters.formatShortDurationRu(stats.totalDurationSec), tileShape, Modifier.weight(1f))
            ReadoutTile("Средн.", Formatters.formatShortDurationRu(stats.avgDurationSec), tileShape, Modifier.weight(1f))
            ReadoutTile("Чистых", if (stats.count > 0) "${stats.cleanRatePct}%" else "—", tileShape, Modifier.weight(1f))
        }

        Spacer(Modifier.height(10.dp))
        Box(Modifier.fillMaxWidth().height(1.dp).background(g.hairline))
        Spacer(Modifier.height(8.dp))

        // Interactive 2x2 Time-of-Day Breakdown
        for (pair in BUCKET_ORDER.chunked(2)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                for (bucket in pair) {
                    val bStat = stats.byTimeBucket[bucket]
                    val active = filter.timeBucket == bucket
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .clip(chipShape)
                            .background(if (active) g.chipActiveBg else g.surfaceRaised, chipShape)
                            .border(1.dp, if (active) g.chipActiveBorder else g.hairline, chipShape)
                            .clickable {
                                filter = filter.copy(
                                    timeBucket = if (active) SessionTimeBucket.ALL else bucket,
                                )
                            }
                            .padding(horizontal = 10.dp, vertical = 7.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = bucket.labelRu,
                            color = if (active) g.chipActiveText else g.textSecondary,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 12.sp,
                        )
                        Text(
                            text = "${bStat?.count ?: 0}",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 12.sp,
                        )
                    }
                }
            }
            if (pair == BUCKET_ORDER.take(2)) {
                Spacer(Modifier.height(6.dp))
            }
        }
    }
}

@Composable
private fun ExplorerChip(
    label: String,
    active: Boolean,
    onClick: () -> Unit,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(7.dp) }
    Text(
        text = label,
        color = if (active) g.chipActiveText else g.textSecondary,
        fontFamily = GlassFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
        modifier = Modifier
            .clip(shape)
            .background(if (active) g.chipActiveBg else g.surfaceRaised, shape)
            .border(1.dp, if (active) g.chipActiveBorder else g.hairline, shape)
            .clickable { onClick() }
            .padding(horizontal = 9.dp, vertical = 5.dp),
    )
}

@Composable
private fun ReadoutTile(
    label: String,
    value: String,
    shape: RoundedCornerShape,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    Column(
        modifier = modifier
            .clip(shape)
            .background(g.surfaceRaised, shape)
            .border(1.dp, g.hairline, shape)
            .padding(horizontal = 8.dp, vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = label,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 10.sp,
            maxLines = 1,
        )
        Spacer(Modifier.height(2.dp))
        Text(
            text = value,
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 14.sp,
            maxLines = 1,
        )
    }
}
