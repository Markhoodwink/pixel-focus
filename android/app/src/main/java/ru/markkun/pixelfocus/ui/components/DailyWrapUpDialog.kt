package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.UUID
import ru.markkun.pixelfocus.data.DailyWrapUp
import ru.markkun.pixelfocus.data.DailyWrapUpConstants
import ru.markkun.pixelfocus.data.DailyWrapUpHelpers
import ru.markkun.pixelfocus.data.DailyWrapUpInput
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.MAX_OFF_TIMER_ARTIFACT_LENGTH
import ru.markkun.pixelfocus.data.MAX_OFF_TIMER_DURATION_MIN
import ru.markkun.pixelfocus.data.MAX_WRAPUP_MAIN_RESULT_LENGTH
import ru.markkun.pixelfocus.data.MAX_WRAPUP_NEXT_STEP_LENGTH
import ru.markkun.pixelfocus.data.MIN_OFF_TIMER_DURATION_MIN
import ru.markkun.pixelfocus.data.OFF_TIMER_QUICK_MINUTES
import ru.markkun.pixelfocus.data.OffTimerLogEntry
import ru.markkun.pixelfocus.data.OlympiadConstants
import ru.markkun.pixelfocus.data.OlympiadHelpers
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DailyWrapUpDialog(
    initialDateKey: String,
    modes: List<FocusMode>,
    sessions: List<FocusSession>,
    dailyWrapUps: Map<String, DailyWrapUp>,
    onDismiss: () -> Unit,
    onSave: (DailyWrapUpInput) -> Unit,
) {
    val g = LocalGlassColors.current
    val chipShape = remember { RoundedCornerShape(8.dp) }
    val boxShape = remember { RoundedCornerShape(10.dp) }

    val now = remember { LocalDateTime.now() }
    val todayKey = now.toLocalDate().toString()
    val yesterdayKey = now.toLocalDate().minusDays(1).toString()
    val canOfferYesterday = now.hour < 12 && !dailyWrapUps.containsKey(yesterdayKey)

    var dateKey by remember(initialDateKey) { mutableStateOf(initialDateKey) }
    val existing = dailyWrapUps[dateKey]

    var dayOutcome by remember(dateKey, existing) { mutableStateOf(existing?.dayOutcome) }
    var energyEvening by remember(dateKey, existing) { mutableStateOf(existing?.energyEvening) }
    var blockers by remember(dateKey, existing) { mutableStateOf(existing?.blockers ?: listOf("none")) }
    var offTimerEntries by remember(dateKey, existing) {
        mutableStateOf(existing?.offTimerEntries ?: emptyList())
    }
    var mainResult by remember(dateKey, existing) { mutableStateOf(existing?.mainResult ?: "") }
    var nextDayFirstStep by remember(dateKey, existing) { mutableStateOf(existing?.nextDayFirstStep ?: "") }

    val anchor = remember(sessions, modes, dateKey) {
        DailyWrapUpHelpers.computeDayTimerAnchor(sessions, modes, dateKey)
    }

    val canSave = DailyWrapUpHelpers.canSaveDailyWrapUp(
        dayOutcome = dayOutcome,
        energyEvening = energyEvening,
        mainResult = mainResult,
        offTimerEntries = offTimerEntries,
    )
    val hasEmptyArtifact = offTimerEntries.any { it.artifact.trim().isEmpty() }
    val resultRequired = dayOutcome == "done" || dayOutcome == "partial"

    fun toggleBlocker(id: String) {
        blockers = if (id == "none") {
            listOf("none")
        } else {
            val withoutNone = blockers.filter { it != "none" }
            val next = if (id in withoutNone) withoutNone - id else withoutNone + id
            next.ifEmpty { listOf("none") }
        }
    }

    fun addOffTimerEntry() {
        val firstMode = modes.firstOrNull()
        val entry = OffTimerLogEntry(
            id = "off-${UUID.randomUUID().toString().take(8)}",
            modeId = firstMode?.id ?: "custom",
            modeName = firstMode?.name ?: "Занятие вне таймера",
            workType = OlympiadHelpers.inferWorkType(firstMode),
            durationMin = 25,
            artifact = "",
        )
        offTimerEntries = offTimerEntries + entry
    }

    fun updateEntry(id: String, transform: (OffTimerLogEntry) -> OffTimerLogEntry) {
        offTimerEntries = offTimerEntries.map { if (it.id == id) transform(it) else it }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        GlassCard(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 24.dp),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Итоги дня · ${formatWrapDateLabel(dateKey)}",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 17.sp,
                        modifier = Modifier.weight(1f),
                    )
                    Text(
                        text = "Закрыть",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 13.sp,
                        modifier = Modifier
                            .clip(chipShape)
                            .clickable(onClick = onDismiss)
                            .padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                }

                if (canOfferYesterday && (initialDateKey == todayKey || initialDateKey == yesterdayKey)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        for ((key, label) in listOf(todayKey to "Сегодня", yesterdayKey to "Вчера")) {
                            val selected = dateKey == key
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(chipShape)
                                    .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                    .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                    .clickable { dateKey = key }
                                    .padding(vertical = 7.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = label,
                                    color = if (selected) g.chipActiveText else g.textSecondary,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 12.sp,
                                )
                            }
                        }
                    }
                }

                // Fact Anchor Strip
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(boxShape)
                        .background(g.surfaceRaised, boxShape)
                        .border(1.dp, g.hairline, boxShape)
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Text(
                        text = "По таймеру за день: ${Formatters.formatShortDurationRu(anchor.totalTimerSec)}",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                    )
                    val breakdown = if (anchor.byMode.isNotEmpty()) {
                        anchor.byMode.joinToString(" · ") { (name, sec) ->
                            "$name ${Formatters.formatShortDurationRu(sec)}"
                        }
                    } else {
                        "сессий по таймеру пока нет"
                    }
                    Text(
                        text = breakdown,
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                    )
                    if (anchor.draftCount > 0) {
                        Text(
                            text = "Незаполненных черновиков: ${anchor.draftCount}",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 11.sp,
                        )
                    }
                }

                // Off-timer block
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Вне таймера (по памяти)",
                            color = g.text,
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                        )
                        GlassButton(
                            onClick = ::addOffTimerEntry,
                            variant = GlassButtonVariant.SECONDARY,
                            minHeight = 32.dp,
                        ) {
                            Text(
                                "+ Добавить подход",
                                fontFamily = GlassFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                            )
                        }
                    }

                    for ((idx, entry) in offTimerEntries.withIndex()) {
                        val missingArtifact = entry.artifact.trim().isEmpty()
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(boxShape)
                                .background(g.surfaceRaised, boxShape)
                                .border(
                                    1.dp,
                                    if (missingArtifact) g.warning else g.hairline,
                                    boxShape,
                                )
                                .padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = "Подход ${idx + 1} · ${entry.modeName}",
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f),
                                )
                                Text(
                                    text = "Удалить",
                                    color = g.danger,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 12.sp,
                                    modifier = Modifier
                                        .clickable { offTimerEntries = offTimerEntries.filterNot { it.id == entry.id } }
                                        .padding(horizontal = 4.dp),
                                )
                            }

                            if (modes.isNotEmpty()) {
                                FlowRow(
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                    verticalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    for (mode in modes) {
                                        val selected = entry.modeId == mode.id
                                        Box(
                                            modifier = Modifier
                                                .clip(chipShape)
                                                .background(if (selected) g.chipActiveBg else g.surface, chipShape)
                                                .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                                .clickable {
                                                    updateEntry(entry.id) {
                                                        it.copy(
                                                            modeId = mode.id,
                                                            modeName = mode.name,
                                                            workType = OlympiadHelpers.inferWorkType(mode),
                                                        )
                                                    }
                                                }
                                                .padding(horizontal = 8.dp, vertical = 4.dp),
                                        ) {
                                            Text(
                                                text = mode.name,
                                                color = if (selected) g.chipActiveText else g.textSecondary,
                                                fontFamily = GlassFontFamily,
                                                fontSize = 11.sp,
                                                maxLines = 1,
                                            )
                                        }
                                    }
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                for (opt in OlympiadConstants.WORK_TYPE_OPTIONS) {
                                    val selected = entry.workType == opt.id
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(chipShape)
                                            .background(if (selected) g.chipActiveBg else g.surface, chipShape)
                                            .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                            .clickable { updateEntry(entry.id) { it.copy(workType = opt.id) } }
                                            .padding(vertical = 5.dp),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Text(
                                            text = opt.label.substringBefore(" /"),
                                            color = if (selected) g.chipActiveText else g.textSecondary,
                                            fontFamily = GlassFontFamily,
                                            fontSize = 11.sp,
                                            maxLines = 1,
                                        )
                                    }
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                for (mins in OFF_TIMER_QUICK_MINUTES) {
                                    val selected = entry.durationMin == mins
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(chipShape)
                                            .background(if (selected) g.chipActiveBg else g.surface, chipShape)
                                            .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                            .clickable { updateEntry(entry.id) { it.copy(durationMin = mins) } }
                                            .padding(vertical = 6.dp),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Text(
                                            text = "${mins}м",
                                            color = if (selected) g.chipActiveText else g.textSecondary,
                                            fontFamily = GlassFontFamily,
                                            fontSize = 11.sp,
                                            maxLines = 1,
                                        )
                                    }
                                }
                                Spacer(Modifier.width(4.dp))
                                Box(modifier = Modifier.width(62.dp)) {
                                    GlassTextField(
                                        value = entry.durationMin.toString(),
                                        onValueChange = { raw ->
                                            val num = raw.filter { it.isDigit() }.toIntOrNull() ?: return@GlassTextField
                                            updateEntry(entry.id) {
                                                it.copy(
                                                    durationMin = num.coerceIn(
                                                        MIN_OFF_TIMER_DURATION_MIN,
                                                        MAX_OFF_TIMER_DURATION_MIN,
                                                    ),
                                                )
                                            }
                                        },
                                        placeholder = "мин",
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    )
                                }
                            }

                            GlassTextField(
                                value = entry.artifact,
                                onValueChange = { text ->
                                    updateEntry(entry.id) {
                                        it.copy(artifact = text.take(MAX_OFF_TIMER_ARTIFACT_LENGTH))
                                    }
                                },
                                placeholder = "Конкретно что сделано? Напр.: 2 задачи на динамику",
                            )
                        }
                    }

                    if (offTimerEntries.isNotEmpty()) {
                        Text(
                            text = "Хранится отдельно от таймера, чтобы не искажать точную статистику.",
                            color = g.textMuted,
                            fontFamily = GlassFontFamily,
                            fontSize = 11.sp,
                        )
                    }
                }

                // 1-tap Outcome
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Итог дня",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        for (opt in DailyWrapUpConstants.OUTCOME_OPTIONS) {
                            val selected = dayOutcome == opt.id
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(chipShape)
                                    .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                    .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                    .clickable { dayOutcome = opt.id }
                                    .padding(horizontal = 4.dp, vertical = 9.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = opt.shortLabel,
                                    color = if (selected) g.chipActiveText else g.textSecondary,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 12.sp,
                                    textAlign = TextAlign.Center,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }

                // Energy
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Энергия вечером",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        for ((value, label) in DailyWrapUpConstants.ENERGY_OPTIONS) {
                            val selected = energyEvening == value
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(chipShape)
                                    .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                    .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                    .clickable { energyEvening = value }
                                    .padding(horizontal = 4.dp, vertical = 9.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = label,
                                    color = if (selected) g.chipActiveText else g.textSecondary,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 11.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }

                // Blockers
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Главный затык",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        for (opt in DailyWrapUpConstants.BLOCKER_OPTIONS) {
                            val selected = opt.id in blockers
                            Box(
                                modifier = Modifier
                                    .clip(chipShape)
                                    .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                    .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                    .clickable { toggleBlocker(opt.id) }
                                    .padding(horizontal = 10.dp, vertical = 7.dp),
                            ) {
                                Text(
                                    text = opt.label,
                                    color = if (selected) g.chipActiveText else g.textSecondary,
                                    fontFamily = GlassFontFamily,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                )
                            }
                        }
                    }
                }

                // Two crisp 1-line anchors
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = "Главный факт дня${if (resultRequired) "" else " (опционально)"}",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                    )
                    GlassTextField(
                        value = mainResult,
                        onValueChange = { mainResult = it.take(MAX_WRAPUP_MAIN_RESULT_LENGTH) },
                        placeholder = "Конкретный результат, без «просто поботал»",
                    )
                }

                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = "Первый шаг на завтра (опционально)",
                        color = g.text,
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                    )
                    GlassTextField(
                        value = nextDayFirstStep,
                        onValueChange = { nextDayFirstStep = it.take(MAX_WRAPUP_NEXT_STEP_LENGTH) },
                        placeholder = "С чего начнёшь завтра",
                    )
                }

                if (hasEmptyArtifact) {
                    Text(
                        text = "Укажи конкретный результат для каждого подхода вне таймера или удали пустую строку.",
                        color = g.warning,
                        fontFamily = GlassFontFamily,
                        fontSize = 12.sp,
                    )
                }

                Spacer(Modifier.height(2.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    GlassButton(
                        onClick = onDismiss,
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(0.8f),
                    ) {
                        Text("Отмена", fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium)
                    }
                    GlassButton(
                        onClick = {
                            val outcome = dayOutcome ?: return@GlassButton
                            val energy = energyEvening ?: return@GlassButton
                            onSave(
                                DailyWrapUpInput(
                                    dateKey = dateKey,
                                    dayOutcome = outcome,
                                    energyEvening = energy,
                                    blockers = blockers,
                                    offTimerEntries = offTimerEntries.map {
                                        it.copy(
                                            durationMin = DailyWrapUpHelpers.clampOffTimerDuration(it.durationMin),
                                            artifact = it.artifact.trim(),
                                        )
                                    },
                                    mainResult = mainResult.trim(),
                                    nextDayFirstStep = nextDayFirstStep.trim().ifEmpty { null },
                                ),
                            )
                            onDismiss()
                        },
                        enabled = canSave,
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1.2f),
                    ) {
                        Text(
                            "Сохранить итоги",
                            fontFamily = GlassFontFamily,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                        )
                    }
                }
            }
        }
    }
}

private fun formatWrapDateLabel(dateKey: String): String {
    val date = runCatching { LocalDate.parse(dateKey) }.getOrNull() ?: return dateKey
    return "${date.dayOfMonth}.${date.monthValue.toString().padStart(2, '0')}"
}
