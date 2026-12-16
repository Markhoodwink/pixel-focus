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
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

private val JOURNAL_DATE_FMT = DateTimeFormatter.ofPattern("dd.MM · HH:mm")

@Composable
fun SessionJournalSection(
    recentSessions: List<RecentSessionItem>,
    modifier: Modifier = Modifier,
) {
    val isGlass = rememberIsGlassStyle()
    val g = LocalGlassColors.current
    val c = LocalPixelColors.current
    val font = if (isGlass) GlassFontFamily else PixelifyFontFamily

    PixelCard(alt = true, modifier = modifier) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "История сессий",
                color = if (isGlass) g.text else c.text,
                fontFamily = font,
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            PixelBadge(text = "Записей: ${recentSessions.size}", tone = PixelBadgeTone.NEUTRAL)
        }

        Spacer(Modifier.height(10.dp))

        if (recentSessions.isEmpty()) {
            Text(
                text = "Завершите первую сессию от 1 минуты — она появится в журнале вместе с заметкой.",
                color = if (isGlass) g.textMuted else c.textMuted,
                fontFamily = font,
                fontSize = 13.sp,
            )
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for (item in recentSessions) {
                    val shape = RoundedCornerShape(if (isGlass) 14.dp else 0.dp)
                    val formattedTime = runCatching {
                        Instant.parse(item.endedAt).atZone(ZoneId.systemDefault()).format(JOURNAL_DATE_FMT)
                    }.getOrDefault("")
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(shape)
                            .background(if (isGlass) g.insetBg else c.surface, shape)
                            .border(
                                if (isGlass) 1.dp else 2.dp,
                                if (isGlass) g.borderBottom else c.border,
                                shape,
                            )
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
                                PixelIcon(id = item.modeIcon, sizeDp = 16.dp)
                                Text(
                                    text = item.modeName,
                                    color = if (isGlass) g.text else c.text,
                                    fontFamily = font,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                PixelBadge(
                                    text = if (item.isClean) "Чисто" else "Срыв",
                                    tone = if (item.isClean) PixelBadgeTone.SUCCESS else PixelBadgeTone.WARNING,
                                )
                            }
                            Text(
                                text = "${Formatters.formatShortDurationRu(item.elapsedSec)}${if (formattedTime.isNotEmpty()) " · $formattedTime" else ""}",
                                color = if (isGlass) g.textMuted else c.textMuted,
                                fontFamily = font,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 11.sp,
                            )
                        }
                        if (!item.note.isNullOrBlank()) {
                            Text(
                                text = "«${item.note}»",
                                color = if (isGlass) g.textMuted else c.textMuted,
                                fontFamily = font,
                                fontStyle = FontStyle.Italic,
                                fontSize = 12.sp,
                            )
                        }
                    }
                }
            }
        }
    }
}
