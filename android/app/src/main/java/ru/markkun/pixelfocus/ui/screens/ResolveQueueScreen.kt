package ru.markkun.pixelfocus.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.UUID
import ru.markkun.pixelfocus.data.MAX_PROBLEM_NOTE_LENGTH
import ru.markkun.pixelfocus.data.OlympiadConstants
import ru.markkun.pixelfocus.data.OlympiadHelpers
import ru.markkun.pixelfocus.data.ResolveQueueItem
import ru.markkun.pixelfocus.ui.MainUiState
import ru.markkun.pixelfocus.ui.components.GlassBadge
import ru.markkun.pixelfocus.ui.components.GlassBadgeTone
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.GlassCard
import ru.markkun.pixelfocus.ui.components.GlassTextField
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private val DUE_DATE_FMT = DateTimeFormatter.ofPattern("dd.MM.yyyy")

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ResolveQueueScreen(
    uiState: MainUiState,
    onAddManual: (ResolveQueueItem) -> Unit,
    onAttempt: (itemId: String, result: String, nextDelayDays: Int) -> Unit,
    onDelete: (itemId: String) -> Unit,
) {
    val g = LocalGlassColors.current
    val queue = uiState.syncState.resolveQueue
    val nowMs = System.currentTimeMillis()
    var filter by remember { mutableStateOf("pending") }
    var showAdd by remember { mutableStateOf(false) }

    val pendingItems = remember(queue) {
        queue.filter { it.status == "pending" }.sortedBy {
            runCatching { Instant.parse(it.dueAt).toEpochMilli() }.getOrDefault(Long.MAX_VALUE)
        }
    }
    val resolvedItems = remember(queue) {
        queue.filter { it.status == "resolved" }.sortedByDescending {
            runCatching { Instant.parse(it.updatedAt).toEpochMilli() }.getOrDefault(0L)
        }
    }
    val overdueCount = remember(pendingItems, nowMs) {
        pendingItems.count { OlympiadHelpers.getResolveOverdueState(it, nowMs).isOverdue }
    }
    val visibleItems = if (filter == "pending") pendingItems else resolvedItems

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item(key = "rq_header") {
            GlassCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                        Text(
                            text = "Очередь перерешивания",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 17.sp,
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = "Решай задачи заново с чистого листа без подсказок.",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 12.sp,
                        )
                    }
                    GlassButton(onClick = { showAdd = true }, variant = GlassButtonVariant.PRIMARY, minHeight = 36.dp) {
                        Text("+ Вручную", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                    }
                }
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        GlassButton(
                            onClick = { filter = "pending" },
                            variant = if (filter == "pending") GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                            minHeight = 32.dp,
                        ) {
                            Text("Ожидают (${pendingItems.size})", fontFamily = GlassFontFamily, fontSize = 12.sp)
                        }
                        GlassButton(
                            onClick = { filter = "resolved" },
                            variant = if (filter == "resolved") GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                            minHeight = 32.dp,
                        ) {
                            Text("Решённые (${resolvedItems.size})", fontFamily = GlassFontFamily, fontSize = 12.sp)
                        }
                    }
                    if (overdueCount > 0) {
                        Text(
                            text = "Просрочено: $overdueCount",
                            color = g.warning,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 11.sp,
                        )
                    }
                }
            }
        }

        if (visibleItems.isEmpty()) {
            item(key = "rq_empty") {
                GlassCard {
                    Text(
                        text = if (filter == "pending") "Очередь пуста" else "Решённых задач пока нет",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 15.sp,
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = if (filter == "pending") {
                            "Нерешённые и самоисправленные задачи из итогов сессии попадают сюда автоматически."
                        } else {
                            "Отмеченные «Перерешал сам» задачи появятся в этом списке."
                        },
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 13.sp,
                    )
                }
            }
        } else {
            items(visibleItems, key = { it.id }) { item ->
                val overdue = OlympiadHelpers.getResolveOverdueState(item, nowMs)
                val dateText = runCatching {
                    val iso = if (item.status == "pending") item.dueAt else item.updatedAt
                    Instant.parse(iso).atZone(ZoneId.systemDefault()).format(DUE_DATE_FMT)
                }.getOrDefault("")

                GlassCard(active = overdue.isOver14Days) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top,
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                text = "${item.olympiadLabel} · №${item.problemNumber}",
                                color = g.text,
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 15.sp,
                            )
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                GlassBadge(
                                    text = if (item.status == "resolved") "Перерешана" else OlympiadHelpers.formatProblemStatusShortLabel(item.originalStatus),
                                    tone = if (item.status == "resolved") GlassBadgeTone.SUCCESS else if (item.originalStatus == "unsolved") GlassBadgeTone.WARNING else GlassBadgeTone.NEUTRAL,
                                )
                                if (overdue.isOver14Days) {
                                    GlassBadge(text = "Просрочено >14 дн", tone = GlassBadgeTone.WARNING)
                                } else if (overdue.isOverdue) {
                                    GlassBadge(text = "Просрочено (${overdue.overdueDays} дн)", tone = GlassBadgeTone.WARNING)
                                }
                            }
                            Text(
                                text = "${if (item.status == "pending") "Срок" else "Решена"}: $dateText${if (item.attempts.isNotEmpty()) " · Попыток: ${item.attempts.size}" else ""}",
                                color = g.textMuted,
                                fontFamily = GlassFontFamily,
                                fontSize = 11.sp,
                            )
                        }
                        GlassButton(onClick = { onDelete(item.id) }, variant = GlassButtonVariant.NEUTRAL, minHeight = 32.dp) {
                            Text("Убрать", fontFamily = GlassFontFamily, fontSize = 11.sp, color = g.textMuted)
                        }
                    }

                    if (item.errorTags.isNotEmpty()) {
                        Spacer(Modifier.height(6.dp))
                        val tagShape = remember { RoundedCornerShape(6.dp) }
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            for (tag in item.errorTags) {
                                Box(
                                    modifier = Modifier
                                        .clip(tagShape)
                                        .background(g.surfaceRaised, tagShape)
                                        .border(1.dp, g.hairline, tagShape)
                                        .padding(horizontal = 7.dp, vertical = 3.dp),
                                ) {
                                    Text(OlympiadHelpers.formatErrorTagLabel(tag), color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 11.sp)
                                }
                            }
                        }
                    }

                    if (!item.note.isNullOrBlank()) {
                        Spacer(Modifier.height(6.dp))
                        Text(item.note, color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 13.sp)
                    }

                    if (item.status == "pending") {
                        Spacer(Modifier.height(10.dp))
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            GlassButton(
                                onClick = { onAttempt(item.id, "solved_self", 7) },
                                variant = GlassButtonVariant.PRIMARY,
                                minHeight = 36.dp,
                                modifier = Modifier.weight(1f),
                            ) {
                                Text("Перерешал сам", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 12.sp, maxLines = 1)
                            }
                            GlassButton(
                                onClick = { onAttempt(item.id, "failed", 7) },
                                variant = GlassButtonVariant.NEUTRAL,
                                minHeight = 36.dp,
                                modifier = Modifier.weight(1f),
                            ) {
                                Text("Не вышло (+7 дн)", fontFamily = GlassFontFamily, fontSize = 12.sp, maxLines = 1)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showAdd) {
        AddResolveItemDialog(
            onDismiss = { showAdd = false },
            onAdd = { item ->
                onAddManual(item)
                showAdd = false
            },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AddResolveItemDialog(
    onDismiss: () -> Unit,
    onAdd: (ResolveQueueItem) -> Unit,
) {
    val g = LocalGlassColors.current
    val chipShape = remember { RoundedCornerShape(7.dp) }
    var olympiadLabel by remember { mutableStateOf("") }
    var problemNumber by remember { mutableStateOf("") }
    var originalStatus by remember { mutableStateOf("unsolved") }
    var errorTags by remember { mutableStateOf(emptyList<String>()) }
    var note by remember { mutableStateOf("") }
    var delayDays by remember { mutableIntStateOf(7) }

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Добавить задачу вручную", color = g.text, fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 17.sp)
                GlassTextField(olympiadLabel, { olympiadLabel = it.take(120) }, "Олимпиада / тема (Физтех 2025 · В2)")
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(Modifier.weight(0.6f)) { GlassTextField(problemNumber, { problemNumber = it.take(24) }, "№ задачи") }
                    Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        for (days in listOf(7, 14)) {
                            GlassButton(
                                onClick = { delayDays = days },
                                variant = if (delayDays == days) GlassButtonVariant.SECONDARY else GlassButtonVariant.NEUTRAL,
                                minHeight = 40.dp,
                                modifier = Modifier.weight(1f),
                            ) { Text("+${days}д", fontFamily = GlassFontFamily, fontSize = 12.sp) }
                        }
                    }
                }
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    for (opt in OlympiadConstants.PROBLEM_STATUS_OPTIONS.filter { it.id != "solved_clean" }) {
                        val sel = originalStatus == opt.id
                        Box(
                            modifier = Modifier
                                .clip(chipShape)
                                .background(if (sel) g.chipActiveBg else g.surfaceRaised, chipShape)
                                .border(1.dp, if (sel) g.chipActiveBorder else g.hairline, chipShape)
                                .clickable { originalStatus = opt.id }
                                .padding(horizontal = 9.dp, vertical = 6.dp),
                        ) { Text(opt.shortLabel, color = if (sel) g.chipActiveText else g.textSecondary, fontFamily = GlassFontFamily, fontSize = 11.sp) }
                    }
                }
                FlowRow(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    for (tag in OlympiadConstants.PROBLEM_ERROR_TAG_OPTIONS) {
                        val active = tag.id in errorTags
                        Box(
                            modifier = Modifier
                                .clip(chipShape)
                                .background(if (active) g.chipActiveBg else g.surfaceRaised, chipShape)
                                .border(1.dp, if (active) g.chipActiveBorder else g.hairline, chipShape)
                                .clickable { errorTags = if (active) errorTags - tag.id else errorTags + tag.id }
                                .padding(horizontal = 7.dp, vertical = 4.dp),
                        ) { Text(tag.label, color = if (active) g.chipActiveText else g.textMuted, fontFamily = GlassFontFamily, fontSize = 10.sp) }
                    }
                }
                GlassTextField(note, { note = it.take(MAX_PROBLEM_NOTE_LENGTH) }, "Заметка (необязательно)")
                Spacer(Modifier.height(4.dp))
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    GlassButton(onClick = onDismiss, variant = GlassButtonVariant.NEUTRAL, modifier = Modifier.weight(1f)) {
                        Text("Отмена", fontFamily = GlassFontFamily)
                    }
                    GlassButton(
                        onClick = {
                            if (olympiadLabel.isNotBlank() && problemNumber.isNotBlank()) {
                                val now = Instant.now().toString()
                                onAdd(
                                    ResolveQueueItem(
                                        id = "rq-manual-${UUID.randomUUID().toString().take(8)}",
                                        sourceSessionId = "",
                                        createdAt = now,
                                        updatedAt = now,
                                        olympiadLabel = olympiadLabel.trim(),
                                        problemNumber = problemNumber.trim(),
                                        originalStatus = originalStatus,
                                        errorTags = errorTags,
                                        note = note.trim().ifEmpty { null },
                                        dueAt = OlympiadHelpers.addDaysIso(now, delayDays),
                                        status = "pending",
                                        attempts = emptyList(),
                                    ),
                                )
                            }
                        },
                        enabled = olympiadLabel.isNotBlank() && problemNumber.isNotBlank(),
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1f),
                    ) { Text("Добавить", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold) }
                }
            }
        }
    }
}
