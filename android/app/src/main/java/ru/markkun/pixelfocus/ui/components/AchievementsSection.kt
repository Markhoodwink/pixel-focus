package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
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
import ru.markkun.pixelfocus.data.AchievementBadge
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

enum class AchievementStatusFilter(val id: String, val labelRu: String) {
    ALL("all", "Все"),
    UNLOCKED("unlocked", "Открытые"),
    IN_PROGRESS("in_progress", "В процессе"),
}

@Composable
fun AchievementFilterBar(
    selected: AchievementStatusFilter,
    onSelect: (AchievementStatusFilter) -> Unit,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val shape = RoundedCornerShape(8.dp)
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        for (tab in AchievementStatusFilter.entries) {
            val active = selected == tab
            Box(
                modifier = Modifier
                    .weight(1f)
                    .clip(shape)
                    .background(if (active) g.chipActiveBg else g.surfaceRaised, shape)
                    .border(1.dp, if (active) g.chipActiveBorder else g.hairline, shape)
                    .clickable { onSelect(tab) }
                    .padding(vertical = 7.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = tab.labelRu,
                    color = if (active) g.chipActiveText else g.textSecondary,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                    maxLines = 1,
                )
            }
        }
    }
}

@Composable
fun AchievementsSection(
    achievements: List<AchievementBadge>,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val unlockedCount = achievements.count { it.unlocked }

    GlassCard(modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Достижения",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 16.sp,
            )
            Text(
                text = "$unlockedCount / ${achievements.size}",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
        }

        Spacer(Modifier.height(10.dp))

        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            for (pair in achievements.chunked(2)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    for (badge in pair) {
                        AchievementTile(
                            badge = badge,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    if (pair.size == 1) {
                        Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
fun AchievementPairRow(
    pair: List<AchievementBadge>,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        for (badge in pair) {
            AchievementTile(
                badge = badge,
                modifier = Modifier.weight(1f),
            )
        }
        if (pair.size == 1) {
            Spacer(Modifier.weight(1f))
        }
    }
}

@Composable
fun AchievementTile(
    badge: AchievementBadge,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val shape = RoundedCornerShape(12.dp)
    val frac = (badge.progressCurrent.toFloat() / maxOf(1, badge.progressTarget).toFloat()).coerceIn(0f, 1f)

    Column(
        modifier = modifier
            .clip(shape)
            .background(
                color = if (badge.unlocked) g.surface else g.surfaceRaised,
                shape = shape,
            )
            .border(
                width = 1.dp,
                color = if (badge.unlocked) g.activeBorder else g.hairline,
                shape = shape,
            )
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .size(26.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(g.surfaceRaised)
                    .border(1.dp, g.hairline, RoundedCornerShape(8.dp)),
                contentAlignment = Alignment.Center,
            ) {
                FocusIcon(
                    id = badge.icon,
                    sizeDp = 15.dp,
                    tint = if (badge.unlocked) g.accent else g.textMuted,
                )
            }
            Text(
                text = badge.title,
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 13.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }

        Text(
            text = badge.description,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 11.sp,
            lineHeight = 14.sp,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
        )

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(4.dp)
                .clip(RoundedCornerShape(999.dp))
                .background(g.ringTrack),
        ) {
            if (frac > 0f) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(frac)
                        .fillMaxHeight()
                        .background(g.accent),
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = if (badge.unlocked) "Открыто" else "Прогресс",
                color = if (badge.unlocked) g.success else g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 11.sp,
            )
            Text(
                text = "${badge.progressCurrent}/${badge.progressTarget}",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 11.sp,
            )
        }
    }
}
