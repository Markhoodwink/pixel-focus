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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.MAX_NEXT_STEP_LENGTH
import ru.markkun.pixelfocus.data.MAX_TOPIC_LENGTH
import ru.markkun.pixelfocus.data.OlympiadConstants
import ru.markkun.pixelfocus.data.OlympiadHelpers
import ru.markkun.pixelfocus.data.OlympiadMeta
import ru.markkun.pixelfocus.data.SessionReviewInput
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SessionReviewDialog(
    mode: FocusMode? = null,
    modeNameFallback: String = "",
    initial: FocusSession? = null,
    secondaryLabel: String = "Отложить в черновик",
    onDismiss: () -> Unit,
    onSave: (SessionReviewInput) -> Unit,
    onSaveDraft: (SessionReviewInput) -> Unit,
) {
    val g = LocalGlassColors.current
    val chipShape = remember { RoundedCornerShape(8.dp) }
    val effName = mode?.name ?: modeNameFallback
    val isPhysics = OlympiadHelpers.isPhysicsMode(effName, mode?.physicsSubkind)
    val isVariant = OlympiadHelpers.isVariantPhysicsMode(effName, mode?.physicsSubkind)
    val canLogProblems = OlympiadHelpers.supportsPerProblemInput(effName, mode?.physicsSubkind, mode?.perProblemEnabled)

    var topic by remember(initial) { mutableStateOf(initial?.topic ?: initial?.note ?: "") }
    var olympiad by remember(initial) { mutableStateOf(initial?.olympiadMeta?.olympiad) }
    var yearStage by remember(initial) { mutableStateOf(initial?.olympiadMeta?.yearStage ?: "") }
    var variant by remember(initial) { mutableStateOf(initial?.olympiadMeta?.variant ?: "") }
    var checkFormat by remember(initial) { mutableStateOf(initial?.checkFormat) }
    var focusQuality by remember(initial) { mutableStateOf(initial?.focusQuality) }
    var fatigueAfter by remember(initial) { mutableStateOf(initial?.fatigueAfter) }
    var breakContext by remember(initial) { mutableStateOf(initial?.breakContext) }
    var nextStep by remember(initial) { mutableStateOf(initial?.nextStep ?: "") }
    var problems by remember(initial) { mutableStateOf(initial?.problems ?: emptyList()) }
    var showProblems by remember(initial) { mutableStateOf(!initial?.problems.isNullOrEmpty()) }

    val olympiadMeta = if (isVariant && !olympiad.isNullOrBlank()) {
        OlympiadMeta(
            olympiad = olympiad!!,
            yearStage = yearStage.trim().ifEmpty { null },
            variant = variant.trim().ifEmpty { null },
        )
    } else null

    val canSave = OlympiadHelpers.canSaveSessionReview(
        focusQuality = focusQuality,
        topic = topic,
        olympiadMeta = olympiadMeta,
        nextStep = nextStep,
        note = topic,
    )

    fun buildInput(isDraft: Boolean) = SessionReviewInput(
        topic = topic.trim().ifEmpty { null },
        note = topic.trim().ifEmpty { nextStep.trim().ifEmpty { null } },
        olympiadMeta = olympiadMeta,
        checkFormat = if (isPhysics) checkFormat else null,
        focusQuality = focusQuality,
        fatigueAfter = fatigueAfter,
        breakContext = breakContext,
        nextStep = nextStep.trim().ifEmpty { null },
        problems = if (canLogProblems) problems else null,
        isDraft = isDraft,
    )

    Dialog(onDismissRequest = onDismiss) {
        GlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = "Итог сессии (20–30 сек)",
                    color = g.text,
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 17.sp,
                )

                if (isVariant) {
                    Text("Олимпиада", color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        for (name in OlympiadConstants.OLYMPIAD_NAMES) {
                            val selected = olympiad == name
                            Box(
                                modifier = Modifier
                                    .clip(chipShape)
                                    .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                    .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                    .clickable { olympiad = if (selected) null else name }
                                    .padding(horizontal = 10.dp, vertical = 6.dp),
                            ) {
                                Text(name, color = if (selected) g.chipActiveText else g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp)
                            }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(Modifier.weight(1f)) {
                            GlassTextField(yearStage, { yearStage = it.take(40) }, "Год/этап (2025 закл)")
                        }
                        Box(Modifier.weight(0.7f)) {
                            GlassTextField(variant, { variant = it.take(24) }, "Вариант (В2)")
                        }
                    }
                } else {
                    Text("Объект / тема", color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    GlassTextField(topic, { topic = it.take(MAX_TOPIC_LENGTH) }, "Например: электростатика, диполи")
                }

                if (isPhysics) {
                    Text("Формат проверки", color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        for (opt in OlympiadConstants.CHECK_FORMAT_OPTIONS) {
                            val selected = checkFormat == opt.id
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(chipShape)
                                    .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                    .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                    .clickable { checkFormat = if (selected) null else opt.id }
                                    .padding(horizontal = 4.dp, vertical = 7.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(opt.label, color = if (selected) g.chipActiveText else g.textSecondary, fontFamily = GlassFontFamily, fontSize = 11.sp, textAlign = TextAlign.Center, maxLines = 1)
                            }
                        }
                    }
                }

                Text("Качество фокуса *", color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    for ((value, label) in OlympiadConstants.FOCUS_QUALITY_OPTIONS) {
                        val selected = focusQuality == value
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(chipShape)
                                .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                .clickable { focusQuality = if (selected) null else value }
                                .padding(horizontal = 4.dp, vertical = 8.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(label, color = if (selected) g.chipActiveText else g.textSecondary, fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 12.sp, maxLines = 1)
                        }
                    }
                }

                Text("Усталость после", color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    for ((value, label) in OlympiadConstants.FATIGUE_AFTER_OPTIONS) {
                        val selected = fatigueAfter == value
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .clip(chipShape)
                                .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                .clickable { fatigueAfter = if (selected) null else value }
                                .padding(horizontal = 4.dp, vertical = 7.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(label, color = if (selected) g.chipActiveText else g.textSecondary, fontFamily = GlassFontFamily, fontSize = 11.sp, maxLines = 1)
                        }
                    }
                }

                Text("Перерыв до/после", color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    for (opt in OlympiadConstants.BREAK_CONTEXT_OPTIONS) {
                        val selected = breakContext == opt.id
                        Box(
                            modifier = Modifier
                                .clip(chipShape)
                                .background(if (selected) g.chipActiveBg else g.surfaceRaised, chipShape)
                                .border(1.dp, if (selected) g.chipActiveBorder else g.hairline, chipShape)
                                .clickable { breakContext = if (selected) null else opt.id }
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                        ) {
                            Text(opt.label, color = if (selected) g.chipActiveText else g.textSecondary, fontFamily = GlassFontFamily, fontSize = 11.sp)
                        }
                    }
                }

                Text("Что не вышло / следующий шаг", color = g.textSecondary, fontFamily = GlassFontFamily, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                GlassTextField(nextStep, { nextStep = it.take(MAX_NEXT_STEP_LENGTH) }, "1 строка: куда двигаться дальше")

                if (canLogProblems) {
                    if (!showProblems) {
                        GlassButton(onClick = { showProblems = true }, variant = GlassButtonVariant.SECONDARY, minHeight = 36.dp) {
                            Text("+ Добавить задачи", fontFamily = GlassFontFamily, fontSize = 12.sp)
                        }
                    } else {
                        ProblemRowsEditor(problems = problems, checkFormat = checkFormat, onChange = { problems = it })
                    }
                }

                if (!canSave) {
                    Text(
                        text = "Выбери качество фокуса и укажи тему/олимпиаду или следующий шаг — либо отложи в черновик.",
                        color = g.textMuted,
                        fontFamily = GlassFontFamily,
                        fontSize = 11.sp,
                    )
                }

                Spacer(Modifier.height(2.dp))
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    GlassButton(
                        onClick = { onSaveDraft(buildInput(true)) },
                        variant = GlassButtonVariant.NEUTRAL,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(secondaryLabel, fontFamily = GlassFontFamily, fontSize = 12.sp, maxLines = 1)
                    }
                    GlassButton(
                        onClick = { if (canSave) onSave(buildInput(false)) },
                        enabled = canSave,
                        variant = GlassButtonVariant.PRIMARY,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Сохранить", fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    }
                }
            }
        }
    }
}
