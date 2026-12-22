package ru.markkun.pixelfocus.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.FileProvider
import java.io.File
import java.time.LocalDate
import ru.markkun.pixelfocus.data.ExportPeriod
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.SessionReviewInput
import ru.markkun.pixelfocus.data.StatsExporter
import ru.markkun.pixelfocus.domain.ScreenTimeReport
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.AchievementFilterBar
import ru.markkun.pixelfocus.ui.components.AchievementPairRow
import ru.markkun.pixelfocus.ui.components.AchievementStatusFilter
import ru.markkun.pixelfocus.ui.components.FocusIcon
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.InsightRowCard
import ru.markkun.pixelfocus.ui.components.ScreenTimeCard
import ru.markkun.pixelfocus.ui.components.SessionExplorerCard
import ru.markkun.pixelfocus.ui.components.SessionJournalRow
import ru.markkun.pixelfocus.ui.components.SessionReviewDialog
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun StatsScreen(
    uiState: MainUiState,
    screenTimeReport: ScreenTimeReport? = null,
    onRefreshScreenTime: (Boolean) -> Unit = {},
    onAddPackageToShield: (String) -> Unit = {},
    onUpdateSessionReview: (String, SessionReviewInput) -> Unit = { _, _ -> },
) {
    val g = LocalGlassColors.current
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val stats = uiState.stats
    val dailyGoal = uiState.dailyGoal
    val settings = uiState.syncState.settings
    val blockedPackages = remember(uiState.localConfig.blockedPackages) {
        uiState.localConfig.blockedPackages.toSet()
    }

    LaunchedEffect(Unit) {
        onRefreshScreenTime(false)
    }
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                onRefreshScreenTime(false)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    var exportPeriod by remember { mutableStateOf(ExportPeriod.DAYS_30) }
    var achievementFilter by remember { mutableStateOf(AchievementStatusFilter.ALL) }
    var editingSessionId by remember { mutableStateOf<String?>(null) }
    val unlockedCount = remember(uiState.achievements) { uiState.achievements.count { it.unlocked } }
    val filteredAchievements = remember(uiState.achievements, achievementFilter) {
        val base = when (achievementFilter) {
            AchievementStatusFilter.ALL -> uiState.achievements
            AchievementStatusFilter.UNLOCKED -> uiState.achievements.filter { it.unlocked }
            AchievementStatusFilter.IN_PROGRESS -> uiState.achievements.filter { !it.unlocked }
        }
        base.sortedWith(
            compareByDescending<ru.markkun.pixelfocus.data.AchievementBadge> { it.unlocked }
                .thenByDescending {
                    it.progressCurrent.toFloat() / maxOf(1, it.progressTarget).toFloat()
                },
        )
    }
    val achievementPairs = remember(filteredAchievements) { filteredAchievements.chunked(2) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(key = "screen_time", contentType = "screen_time") {
            ScreenTimeCard(
                report = screenTimeReport,
                todayFocusSec = stats.todaySec,
                blockedPackages = blockedPackages,
                onRefresh = { onRefreshScreenTime(true) },
                onAddToShield = onAddPackageToShield,
            )
        }

        item(key = "session_explorer", contentType = "session_explorer") {
            SessionExplorerCard(
                sessions = uiState.syncState.sessions,
                modes = uiState.syncState.modes,
            )
        }

        item(key = "ai_export", contentType = "ai_export") {
            AiExportSection(
                period = exportPeriod,
                onSelectPeriod = { exportPeriod = it },
                onCopyAiPrompt = {
                    val md = StatsExporter.buildAiMarkdownReport(
                        sessions = uiState.syncState.sessions,
                        distractionEvents = uiState.syncState.distractionEvents,
                        modes = uiState.syncState.modes,
                        dailyGoalMinutes = settings.dailyGoalMinutes,
                        period = exportPeriod,
                        dailyFatigueMinutes = settings.dailyFatigueMinutes,
                    )
                    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    clipboard.setPrimaryClip(ClipData.newPlainText("PixelFocus отчёт для ИИ", md))
                    Toast.makeText(context, "Отчёт для ИИ скопирован", Toast.LENGTH_SHORT).show()
                },
                onShareFormat = { format ->
                    val dateSlug = LocalDate.now().toString()
                    val (ext, mime, content) = if (format == "md") {
                        Triple(
                            "md",
                            "text/markdown",
                            StatsExporter.buildAiMarkdownReport(
                                sessions = uiState.syncState.sessions,
                                distractionEvents = uiState.syncState.distractionEvents,
                                modes = uiState.syncState.modes,
                                dailyGoalMinutes = settings.dailyGoalMinutes,
                                period = exportPeriod,
                                dailyFatigueMinutes = settings.dailyFatigueMinutes,
                            ),
                        )
                    } else {
                        Triple(
                            "json",
                            "application/json",
                            StatsExporter.buildAnalyticsJsonExport(
                                sessions = uiState.syncState.sessions,
                                distractionEvents = uiState.syncState.distractionEvents,
                                modes = uiState.syncState.modes,
                                dailyGoalMinutes = settings.dailyGoalMinutes,
                                period = exportPeriod,
                                dailyFatigueMinutes = settings.dailyFatigueMinutes,
                            ),
                        )
                    }
                    shareExportFile(
                        context = context,
                        fileName = "pixelfocus-stats-${exportPeriod.id}-$dateSlug.$ext",
                        mimeType = mime,
                        content = content,
                    )
                },
            )
        }

        item(key = "insights_header", contentType = "section_header") {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 2.dp, vertical = 2.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Анализ и рекомендации",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 16.sp,
                )
                Text(
                    text = if (uiState.insights.isNotEmpty()) "Выводов: ${uiState.insights.size}" else "В балансе",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                )
            }
        }

        if (uiState.insights.isEmpty()) {
            item(key = "insights_empty", contentType = "empty") {
                GlassCard {
                    Text(
                        text = "Показатели ровные, перегруза не обнаружено. Продолжай заниматься в комфортном темпе.",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 13.sp,
                    )
                }
            }
        } else {
            items(
                items = uiState.insights,
                key = { "insight_${it.id}" },
                contentType = { "insight_row" },
            ) { insight ->
                InsightRowCard(insight = insight)
            }
        }

        item(key = "kpi_1", contentType = "kpi_pair") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                KpiCard(
                    label = "Сегодня",
                    value = Formatters.formatDurationRu(stats.todaySec),
                    modifier = Modifier.weight(1f),
                )
                KpiCard(
                    label = "За 7 дней",
                    value = Formatters.formatDurationRu(stats.last7DaysSec),
                    modifier = Modifier.weight(1f),
                )
            }
        }

        item(key = "kpi_2", contentType = "kpi_pair") {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                KpiCard(
                    label = "За 30 дней",
                    value = Formatters.formatDurationRu(stats.last30DaysSec),
                    modifier = Modifier.weight(1f),
                )
                KpiCard(
                    label = "Всё время",
                    value = Formatters.formatDurationRu(stats.allTimeSec),
                    modifier = Modifier.weight(1f),
                )
            }
        }

        item(key = "daily_goal", contentType = "daily_goal") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                        Text(
                            text = "Цель дня: ${dailyGoal.todayMinutes} из ${dailyGoal.goalMinutes} мин",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 15.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text(
                            text = if (dailyGoal.todayGoalCompleted) {
                                "Дневная цель выполнена"
                            } else {
                                "Осталось ${maxOf(0, dailyGoal.goalMinutes - dailyGoal.todayMinutes)} мин до цели"
                            },
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 12.sp,
                        )
                    }
                    Text(
                        text = "${dailyGoal.todayGoalPercent}%",
                        color = if (dailyGoal.todayGoalCompleted) g.success else g.accent,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp,
                    )
                }
                Spacer(Modifier.height(10.dp))
                val goalShape = remember { RoundedCornerShape(999.dp) }
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .clip(goalShape)
                        .background(g.ringTrack, goalShape),
                ) {
                    val frac = (dailyGoal.todayGoalPercent / 100f).coerceIn(0f, 1f)
                    if (frac > 0f) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(frac)
                                .fillMaxHeight()
                                .background(if (dailyGoal.todayGoalCompleted) g.success else g.accent),
                        )
                    }
                }
            }
        }

        item(key = "streaks", contentType = "streaks") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text(
                            text = "Текущая серия",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 12.sp,
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = "${stats.currentStreakDays} ${Formatters.pluralizeRu(stats.currentStreakDays, "день", "дня", "дней")}",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 18.sp,
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "Лучшая серия",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 12.sp,
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = "${stats.bestStreakDays} ${Formatters.pluralizeRu(stats.bestStreakDays, "день", "дня", "дней")}",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 18.sp,
                        )
                    }
                }
            }
        }

        item(key = "heatmap", contentType = "heatmap") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Календарь активности (12 нед.)",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 15.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f).padding(end = 8.dp),
                    )
                    Text(
                        text = "${stats.totalCompletedSessions} сессий",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                    )
                }
                Spacer(Modifier.height(10.dp))

                val weeks = remember(stats.heatmapDays) { stats.heatmapDays.chunked(7) }
                val cellShape = remember { RoundedCornerShape(4.dp) }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    for (week in weeks) {
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            for (day in week) {
                                val cellColor = when (day.level) {
                                    1 -> g.accent.copy(alpha = 0.22f)
                                    2 -> g.accent.copy(alpha = 0.44f)
                                    3 -> g.accent.copy(alpha = 0.70f)
                                    4 -> g.accent.copy(alpha = 0.96f)
                                    else -> g.surfaceRaised
                                }
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(14.dp)
                                        .clip(cellShape)
                                        .background(cellColor, cellShape),
                                )
                            }
                        }
                    }
                }
            }
        }

        item(key = "daily_bars", contentType = "daily_bars") {
            GlassCard {
                Text(
                    text = "Последние 14 дней",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp,
                )
                Spacer(Modifier.height(10.dp))

                val maxSec = maxOf(60, stats.dailyBars.maxOfOrNull { it.totalSec } ?: 60)
                val barShape = remember { RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp) }
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(110.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    verticalAlignment = Alignment.Bottom,
                ) {
                    for (point in stats.dailyBars) {
                        val fraction = (point.totalSec.toFloat() / maxSec.toFloat()).coerceIn(0.05f, 1f)
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxHeight(),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Bottom,
                        ) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .weight(1f),
                                contentAlignment = Alignment.BottomCenter,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .fillMaxHeight(if (point.totalSec > 0) fraction else 0.06f)
                                        .clip(barShape)
                                        .background(
                                            if (point.totalSec > 0) g.accent else g.surfaceRaised,
                                            barShape,
                                        ),
                                )
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = point.label,
                                color = g.textMuted,
                                fontFamily = GlassFontFamily,
                                fontSize = 10.sp,
                                maxLines = 1,
                            )
                        }
                    }
                }
            }
        }

        item(key = "discipline", contentType = "discipline") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Дисциплина и анти-отвлечения",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 15.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f).padding(end = 8.dp),
                    )
                    Text(
                        text = "${stats.discipline.cleanPercent}% чистых",
                        color = if (stats.discipline.cleanPercent >= 80) g.success else g.warning,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                    )
                }
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    DisciplineTile("Отбито", stats.discipline.resistedCount, g.success, Modifier.weight(1f))
                    DisciplineTile("Отложено", stats.discipline.snoozedCount, g.warning, Modifier.weight(1f))
                    DisciplineTile("Сорвано", stats.discipline.brokenCount, g.danger, Modifier.weight(1f))
                }
            }
        }

        item(key = "mode_breakdown", contentType = "mode_breakdown") {
            GlassCard {
                Text(
                    text = "По пользовательским режимам",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 15.sp,
                )
                Spacer(Modifier.height(8.dp))
                if (stats.modeBreakdown.isEmpty()) {
                    Text(
                        text = "Завершённых сессий длительностью от 1 минуты пока нет.",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 13.sp,
                    )
                } else {
                    for (item in stats.modeBreakdown) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                modifier = Modifier.weight(1f).padding(end = 8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                FocusIcon(id = item.modeIcon, sizeDp = 16.dp, tint = g.textMuted)
                                Text(
                                    text = "${item.modeName} (${item.sessionCount})",
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 14.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                            Text(
                                text = "${Formatters.formatShortDurationRu(item.totalSec)} · ${item.percent}%",
                                color = g.textMuted,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 13.sp,
                                maxLines = 1,
                            )
                        }
                    }
                }
            }
        }

        item(key = "achievements_header", contentType = "section_header") {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 2.dp, vertical = 2.dp),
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
                    text = "$unlockedCount из ${uiState.achievements.size}",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                )
            }
        }

        item(key = "achievements_filter", contentType = "achievements_filter") {
            AchievementFilterBar(
                selected = achievementFilter,
                onSelect = { achievementFilter = it },
            )
        }

        if (achievementPairs.isEmpty()) {
            item(key = "achievements_empty", contentType = "empty") {
                GlassCard {
                    Text(
                        text = if (achievementFilter == AchievementStatusFilter.UNLOCKED) {
                            "Открытых достижений пока нет — начни первую сессию."
                        } else {
                            "Все достижения уже открыты."
                        },
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 13.sp,
                    )
                }
            }
        } else {
            itemsIndexed(
                items = achievementPairs,
                key = { idx, pair -> "ach_${achievementFilter.id}_${pair.firstOrNull()?.id ?: idx}" },
                contentType = { _, _ -> "achievement_pair" },
            ) { _, pair ->
                AchievementPairRow(pair = pair)
            }
        }

        item(key = "journal_header", contentType = "section_header") {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 2.dp, vertical = 2.dp),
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
                    text = "Записей: ${uiState.recentSessions.size}",
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                )
            }
        }

        if (uiState.recentSessions.isEmpty()) {
            item(key = "journal_empty", contentType = "empty") {
                GlassCard {
                    Text(
                        text = "Завершите первую сессию от 1 минуты — она появится в журнале вместе с заметкой.",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 13.sp,
                    )
                }
            }
        } else {
            items(
                items = uiState.recentSessions,
                key = { "sess_${it.id}" },
                contentType = { "journal_row" },
            ) { sessionItem ->
                SessionJournalRow(
                    item = sessionItem,
                    onEdit = { editingSessionId = it },
                )
            }
        }
    }

    val editingSession = editingSessionId?.let { id -> uiState.syncState.sessions.find { it.id == id } }
    if (editingSession != null) {
        val editingMode = uiState.syncState.modes.find { it.id == editingSession.modeId }
        SessionReviewDialog(
            mode = editingMode,
            modeNameFallback = editingSession.modeName,
            initial = editingSession,
            secondaryLabel = if (editingSession.isDraft == true) "Оставить черновиком" else "Отмена",
            onDismiss = { editingSessionId = null },
            onSave = { review ->
                onUpdateSessionReview(editingSession.id, review.copy(isDraft = false))
                editingSessionId = null
            },
            onSaveDraft = { partial ->
                if (editingSession.isDraft == true) {
                    onUpdateSessionReview(editingSession.id, partial.copy(isDraft = true))
                }
                editingSessionId = null
            },
        )
    }
}

@Composable
private fun AiExportSection(
    period: ExportPeriod,
    onSelectPeriod: (ExportPeriod) -> Unit,
    onCopyAiPrompt: () -> Unit,
    onShareFormat: (String) -> Unit,
) {
    val g = LocalGlassColors.current
    val pillShape = remember { RoundedCornerShape(8.dp) }

    GlassCard {
        Text(
            text = "Экспорт для анализа в ИИ",
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 16.sp,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = "Готовый промпт и сводка по режимам, пикам продуктивности и отвлечениям для Gemini, ChatGPT или Python.",
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 13.sp,
        )
        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            for (opt in ExportPeriod.entries) {
                val selected = period == opt
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(pillShape)
                        .background(if (selected) g.chipActiveBg else g.surfaceRaised, pillShape)
                        .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, pillShape)
                        .clickable { onSelectPeriod(opt) }
                        .padding(vertical = 8.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = opt.labelRu,
                        color = if (selected) g.chipActiveText else g.textSecondary,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                        maxLines = 1,
                    )
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        GlassButton(
            onClick = onCopyAiPrompt,
            variant = GlassButtonVariant.PRIMARY,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text("Скопировать для ИИ", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold)
        }

        Spacer(Modifier.height(8.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            GlassButton(
                onClick = { onShareFormat("md") },
                variant = GlassButtonVariant.SECONDARY,
                modifier = Modifier.weight(1f),
            ) {
                Text("Поделиться .md", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 13.sp)
            }
            GlassButton(
                onClick = { onShareFormat("json") },
                variant = GlassButtonVariant.NEUTRAL,
                modifier = Modifier.weight(1f),
            ) {
                Text("Поделиться .json", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 13.sp)
            }
        }
    }
}

private fun shareExportFile(
    context: Context,
    fileName: String,
    mimeType: String,
    content: String,
) {
    runCatching {
        val dir = File(context.cacheDir, "exports")
        dir.mkdirs()
        val file = File(dir, fileName)
        file.writeText(content, Charsets.UTF_8)

        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file,
        )
        val sendIntent = Intent(Intent.ACTION_SEND).apply {
            type = mimeType
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, "Статистика PixelFocus")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(sendIntent, "Поделиться статистикой PixelFocus")
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(chooser)
    }.onFailure { err ->
        Toast.makeText(
            context,
            "Не удалось экспортировать файл: ${err.message ?: "ошибка"}",
            Toast.LENGTH_LONG,
        ).show()
    }
}

@Composable
private fun KpiCard(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    GlassCard(modifier = modifier) {
        Text(
            text = label,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 12.sp,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = value,
            color = g.text,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 18.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun DisciplineTile(
    label: String,
    count: Int,
    accentColor: Color,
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
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = count.toString(),
            color = accentColor,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 19.sp,
        )
        Text(
            text = label,
            color = g.textMuted,
            fontFamily = GlassFontFamily,
            fontSize = 12.sp,
        )
    }
}
