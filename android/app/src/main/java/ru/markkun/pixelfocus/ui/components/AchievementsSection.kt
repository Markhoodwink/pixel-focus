package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

@Composable
fun AchievementsSection(
    achievements: List<AchievementBadge>,
    modifier: Modifier = Modifier,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val unlockedCount = achievements.count { it.unlocked }

    PixelCard(alt = true, modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Достижения",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            PixelBadge(
                text = "$unlockedCount из ${achievements.size}",
                tone = if (unlockedCount > 0) PixelBadgeTone.ACCENT else PixelBadgeTone.NEUTRAL,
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
private fun AchievementTile(
    badge: AchievementBadge,
    modifier: Modifier = Modifier,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily
    val shape = RoundedCornerShape(if (isGlass) 14.dp else 0.dp)
    val frac = (badge.progressCurrent.toFloat() / maxOf(1, badge.progressTarget).toFloat()).coerceIn(0f, 1f)

    Column(
        modifier = modifier
            .clip(shape)
            .background(
                color = when {
                    badge.unlocked && isGlass -> g.accent.copy(alpha = 0.16f)
                    badge.unlocked -> c.headerBg
                    isGlass -> g.insetBg
                    else -> c.surface
                },
                shape = shape,
            )
            .border(
                width = if (isGlass) 1.dp else 2.dp,
                color = when {
                    badge.unlocked && isGlass -> g.accent.copy(alpha = 0.55f)
                    badge.unlocked -> c.accent
                    isGlass -> g.borderBottom
                    else -> c.border
                },
                shape = shape,
            )
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .size(26.dp)
                    .clip(RoundedCornerShape(if (isGlass) 8.dp else 0.dp))
                    .background(if (isGlass) g.insetBg else c.bgAlt),
                contentAlignment = Alignment.Center,
            ) {
                PixelIcon(
                    id = badge.icon,
                    sizeDp = 15.dp,
                    tint = if (badge.unlocked) {
                        if (isGlass) g.accent else c.accent
                    } else {
                        if (isGlass) g.textMuted else c.textMuted
                    },
                )
            }
            Text(
                text = badge.title,
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }

        Text(
            text = badge.description,
            color = if (isGlass) g.textMuted else c.textMuted,
            fontFamily = font,
            fontSize = 11.sp,
            lineHeight = 14.sp,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
        )

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(if (isGlass) 999.dp else 0.dp))
                .background(if (isGlass) g.ringTrack else c.bgAlt),
        ) {
            if (frac > 0f) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(frac)
                        .fillMaxHeight()
                        .background(if (isGlass) g.accent else c.accent),
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = if (badge.unlocked) "Открыто" else "Прогресс",
                color = if (badge.unlocked) {
                    if (isGlass) g.success else c.success
                } else {
                    if (isGlass) g.textMuted else c.textMuted
                },
                fontFamily = font,
                fontWeight = FontWeight.SemiBold,
                fontSize = 10.sp,
            )
            Text(
                text = "${badge.progressCurrent}/${badge.progressTarget}",
                color = if (isGlass) g.textMuted else c.textMuted,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 10.sp,
            )
        }
    }
}
