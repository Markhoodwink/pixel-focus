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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.UUID
import ru.markkun.pixelfocus.data.MAX_PROBLEM_NOTE_LENGTH
import ru.markkun.pixelfocus.data.OlympiadConstants
import ru.markkun.pixelfocus.data.SessionProblemEntry
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

private fun newProblem(number: String) = SessionProblemEntry(
    id = "p-${UUID.randomUUID().toString().take(8)}",
    number = number,
    status = "solved_clean",
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProblemRowsEditor(
    problems: List<SessionProblemEntry>,
    checkFormat: String?,
    onChange: (List<SessionProblemEntry>) -> Unit,
) {
    val g = LocalGlassColors.current
    val chipShape = remember { RoundedCornerShape(7.dp) }
    val cardShape = remember { RoundedCornerShape(10.dp) }
    val showScore = checkFormat == "criteria"

    fun updateAt(index: Int, transform: (SessionProblemEntry) -> SessionProblemEntry) {
        val next = problems.toMutableList()
        next[index] = transform(next[index])
        onChange(next)
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Задачи варианта (${problems.size})",
                color = g.textSecondary,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 12.sp,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                GlassButton(
                    onClick = {
                        val existing = problems.map { it.number.trim() }.toSet()
                        val added = (1..5).map { it.toString() }.filterNot { it in existing }.map { newProblem(it) }
                        if (added.isNotEmpty()) onChange(problems + added)
                    },
                    variant = GlassButtonVariant.NEUTRAL,
                    minHeight = 32.dp,
                ) {
                    Text("1–5", fontFamily = GlassFontFamily, fontSize = 12.sp)
                }
                GlassButton(
                    onClick = { onChange(problems + newProblem("${problems.size + 1}")) },
                    variant = GlassButtonVariant.SECONDARY,
                    minHeight = 32.dp,
                ) {
                    Text("+ Задача", fontFamily = GlassFontFamily, fontSize = 12.sp)
                }
            }
        }

        if (problems.isEmpty()) {
            Text(
                text = "Нажми «1–5» или «+ Задача», чтобы отметить результат по номерам.",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontSize = 12.sp,
            )
        } else {
            problems.forEachIndexed { idx, row ->
                val hasErrors = row.status != "solved_clean"
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(cardShape)
                        .background(g.surfaceRaised, cardShape)
                        .border(1.dp, g.hairline, cardShape)
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(modifier = Modifier.width(56.dp)) {
                            GlassTextField(
                                value = row.number,
                                onValueChange = { v -> updateAt(idx) { it.copy(number = v.take(12)) } },
                                placeholder = "№",
                            )
                        }
                        Spacer(Modifier.width(8.dp))
                        GlassButton(
                            onClick = { onChange(problems.filterIndexed { i, _ -> i != idx }) },
                            variant = GlassButtonVariant.NEUTRAL,
                            minHeight = 32.dp,
                        ) {
                            Text("Убрать", fontFamily = GlassFontFamily, fontSize = 11.sp, color = g.textMuted)
                        }
                    }

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        for (opt in OlympiadConstants.PROBLEM_STATUS_OPTIONS) {
                            val selected = row.status == opt.id
                            val tone = when (opt.id) {
                                "solved_clean" -> g.success
                                "unsolved" -> g.danger
                                else -> g.warning
                            }
                            Box(
                                modifier = Modifier
                                    .clip(chipShape)
                                    .background(if (selected) tone.copy(alpha = 0.16f) else g.surface, chipShape)
                                    .border(1.dp, if (selected) tone.copy(alpha = 0.6f) else g.hairline, chipShape)
                                    .clickable {
                                        val autoQueue = opt.id == "unsolved" || opt.id == "self_fixed"
                                        updateAt(idx) {
                                            it.copy(
                                                status = opt.id,
                                                addToResolveQueue = when {
                                                    opt.id == "solved_clean" -> false
                                                    autoQueue -> true
                                                    else -> it.addToResolveQueue
                                                },
                                                errorTags = if (opt.id == "solved_clean") emptyList() else it.errorTags,
                                            )
                                        }
                                    }
                                    .padding(horizontal = 8.dp, vertical = 5.dp),
                            ) {
                                Text(
                                    text = opt.shortLabel,
                                    color = if (selected) g.text else g.textSecondary,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.Medium,
                                    fontSize = 11.sp,
                                    maxLines = 1,
                                )
                            }
                        }
                    }

                    if (showScore) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(modifier = Modifier.weight(1f)) {
                                GlassTextField(
                                    value = row.score?.let { if (it % 1.0 == 0.0) it.toInt().toString() else it.toString() } ?: "",
                                    onValueChange = { v -> updateAt(idx) { it.copy(score = v.replace(',', '.').toDoubleOrNull()) } },
                                    placeholder = "Балл",
                                )
                            }
                            Text("/", color = g.textMuted, fontFamily = GlassFontFamily, fontSize = 13.sp)
                            Box(modifier = Modifier.weight(1f)) {
                                GlassTextField(
                                    value = row.maxScore?.let { if (it % 1.0 == 0.0) it.toInt().toString() else it.toString() } ?: "",
                                    onValueChange = { v -> updateAt(idx) { it.copy(maxScore = v.replace(',', '.').toDoubleOrNull()) } },
                                    placeholder = "Макс",
                                )
                            }
                        }
                    }

                    if (hasErrors) {
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            for (tag in OlympiadConstants.PROBLEM_ERROR_TAG_OPTIONS) {
                                val active = tag.id in row.errorTags
                                Box(
                                    modifier = Modifier
                                        .clip(chipShape)
                                        .background(if (active) g.chipActiveBg else g.surface, chipShape)
                                        .border(1.dp, if (active) g.chipActiveBorder else g.hairline, chipShape)
                                        .clickable {
                                            updateAt(idx) {
                                                val nextTags = if (active) it.errorTags - tag.id else it.errorTags + tag.id
                                                it.copy(errorTags = nextTags)
                                            }
                                        }
                                        .padding(horizontal = 7.dp, vertical = 4.dp),
                                ) {
                                    Text(
                                        text = tag.label,
                                        color = if (active) g.chipActiveText else g.textMuted,
                                        fontFamily = GlassFontFamily,
                                        fontSize = 10.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }

                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .clip(chipShape)
                                .background(if (row.check30sPassed) g.chipActiveBg else g.surface, chipShape)
                                .border(1.dp, if (row.check30sPassed) g.chipActiveBorder else g.hairline, chipShape)
                                .clickable { updateAt(idx) { it.copy(check30sPassed = !it.check30sPassed) } }
                                .padding(horizontal = 8.dp, vertical = 5.dp),
                        ) {
                            Text(
                                text = if (row.check30sPassed) "✓ Чек 30 сек" else "Чек 30 сек",
                                color = if (row.check30sPassed) g.chipActiveText else g.textSecondary,
                                fontFamily = GlassFontFamily,
                                fontSize = 11.sp,
                            )
                        }
                        Box(
                            modifier = Modifier
                                .clip(chipShape)
                                .background(if (row.addToResolveQueue) g.chipActiveBg else g.surface, chipShape)
                                .border(1.dp, if (row.addToResolveQueue) g.chipActiveBorder else g.hairline, chipShape)
                                .clickable { updateAt(idx) { it.copy(addToResolveQueue = !it.addToResolveQueue) } }
                                .padding(horizontal = 8.dp, vertical = 5.dp),
                        ) {
                            Text(
                                text = if (row.addToResolveQueue) "✓ В очередь" else "В очередь",
                                color = if (row.addToResolveQueue) g.chipActiveText else g.textSecondary,
                                fontFamily = GlassFontFamily,
                                fontSize = 11.sp,
                            )
                        }
                        if (row.addToResolveQueue) {
                            for (days in listOf(7, 14)) {
                                val sel = row.resolveDelayDays == days
                                Box(
                                    modifier = Modifier
                                        .clip(chipShape)
                                        .background(if (sel) g.chipActiveBg else g.surface, chipShape)
                                        .border(1.dp, if (sel) g.chipActiveBorder else g.hairline, chipShape)
                                        .clickable { updateAt(idx) { it.copy(resolveDelayDays = days) } }
                                        .padding(horizontal = 7.dp, vertical = 5.dp),
                                ) {
                                    Text(
                                        text = "+${days}д",
                                        color = if (sel) g.chipActiveText else g.textMuted,
                                        fontFamily = GlassFontFamily,
                                        fontSize = 10.sp,
                                    )
                                }
                            }
                        }
                    }

                    if (hasErrors) {
                        GlassTextField(
                            value = row.note ?: "",
                            onValueChange = { v -> updateAt(idx) { it.copy(note = v.take(MAX_PROBLEM_NOTE_LENGTH).ifEmpty { null }) } },
                            placeholder = "Коротко: где затык или идея",
                        )
                    }
                }
            }
        }
    }
}
