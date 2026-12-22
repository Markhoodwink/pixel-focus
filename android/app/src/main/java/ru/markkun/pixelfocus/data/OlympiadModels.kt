package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.Instant
import java.time.temporal.ChronoUnit
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

const val MAX_TOPIC_LENGTH = 120
const val MAX_NEXT_STEP_LENGTH = 160
const val MAX_PROBLEM_NOTE_LENGTH = 180
const val MAX_RESOLVE_QUEUE_ITEMS = 500

@Immutable
@Serializable
data class OlympiadMeta(
    val olympiad: String,
    val yearStage: String? = null,
    val variant: String? = null,
)

@Immutable
@Serializable
data class SessionProblemEntry(
    val id: String,
    val number: String,
    val status: String,
    val score: Double? = null,
    val maxScore: Double? = null,
    val errorTags: List<String> = emptyList(),
    val check30sPassed: Boolean = false,
    val addToResolveQueue: Boolean = false,
    val resolveDelayDays: Int = 7,
    val note: String? = null,
)

@Immutable
@Serializable
data class ResolveAttempt(
    val attemptedAt: String,
    val result: String,
    val note: String? = null,
)

@Immutable
@Serializable
data class ResolveQueueItem(
    val id: String,
    val sourceSessionId: String = "",
    val createdAt: String,
    val updatedAt: String,
    val olympiadLabel: String,
    val problemNumber: String,
    val originalStatus: String,
    val errorTags: List<String> = emptyList(),
    val note: String? = null,
    val dueAt: String,
    val status: String = "pending",
    val attempts: List<ResolveAttempt> = emptyList(),
)

data class LabeledOption(val id: String, val label: String, val shortLabel: String = label)

data class PhysicsModeTemplate(
    val name: String,
    val icon: String,
    val defaultProtocol: String,
    val defaultTimerKind: String,
    val defaultDurationMinutes: Int,
    val workType: String,
    val physicsSubkind: String,
    val perProblemEnabled: Boolean,
)

data class ResolveOverdueState(
    val isOverdue: Boolean,
    val isOver14Days: Boolean,
    val overdueDays: Int,
)

data class SessionReviewInput(
    val topic: String? = null,
    val olympiadMeta: OlympiadMeta? = null,
    val checkFormat: String? = null,
    val focusQuality: Int? = null,
    val fatigueAfter: Int? = null,
    val breakContext: String? = null,
    val nextStep: String? = null,
    val note: String? = null,
    val problems: List<SessionProblemEntry>? = null,
    val isDraft: Boolean? = null,
)

object OlympiadConstants {
    val WORK_TYPE_OPTIONS = listOf(
        LabeledOption("active", "Активно", "Активно"),
        LabeledOption("review", "Разбор / ошибки", "Разбор"),
        LabeledOption("passive", "Пассивно", "Пассивно"),
    )

    val OLYMPIAD_NAMES = listOf("Физтех", "Росатом", "ВсОШ", "МОШ", "Всесиб", "Другое")

    val CHECK_FORMAT_OPTIONS = listOf(
        LabeledOption("criteria", "По критериям"),
        LabeledOption("answer_only", "Только ответ"),
        LabeledOption("unchecked", "Не проверял"),
    )

    val FOCUS_QUALITY_OPTIONS = listOf(
        1 to "1 · Рвано",
        2 to "2 · Норм",
        3 to "3 · Поток",
    )

    val FATIGUE_AFTER_OPTIONS = listOf(
        1 to "1 · Легко",
        2 to "2 · Средне",
        3 to "3 · Тяжело",
    )

    val BREAK_CONTEXT_OPTIONS = listOf(
        LabeledOption("light_move", "Свет + движение"),
        LabeledOption("bed_dark", "Кровать + темнота"),
        LabeledOption("phone", "Телефон"),
        LabeledOption("none", "Нет"),
    )

    val PROBLEM_STATUS_OPTIONS = listOf(
        LabeledOption("solved_clean", "Решил чисто", "Чисто"),
        LabeledOption("solved_hard", "Решил тяжело (в копилку)", "Тяжело"),
        LabeledOption("self_fixed", "Ошибка, нашёл сам", "Сам испр."),
        LabeledOption("unsolved", "Не решил", "Не решил"),
    )

    val PROBLEM_ERROR_TAG_OPTIONS = listOf(
        LabeledOption("arithmetic_x2", "Арифметика / ×2"),
        LabeledOption("sign_transfer", "Знак / перенос"),
        LabeledOption("misread_condition", "Не понял условие / термины"),
        LabeledOption("no_proof", "Нет доказательства / вывода"),
        LabeledOption("unknown_model", "Не знал конструкцию / модель"),
        LabeledOption("out_of_time", "Не хватило времени"),
    )

    val PHYSICS_MODE_TEMPLATES = listOf(
        PhysicsModeTemplate("физика — вариант", "target", "ultradian_90_20", "timer", 90, "active", "variant", true),
        PhysicsModeTemplate("физика — задачи", "flask", "deep_50_10", "timer", 50, "active", "problems", true),
        PhysicsModeTemplate("физика — разбор/ошибки", "pencil", "deep_50_10", "timer", 50, "review", "review", false),
        PhysicsModeTemplate("физика — веб/теория", "book", "deep_50_10", "timer", 50, "passive", "lecture", false),
    )
}

object OlympiadHelpers {
    private val VALID_WORK_TYPES = setOf("active", "review", "passive")
    private val VALID_SUBKINDS = setOf("variant", "problems", "review", "lecture")
    private val VALID_OLYMPIADS = OlympiadConstants.OLYMPIAD_NAMES.toSet()
    private val VALID_CHECK_FORMATS = setOf("criteria", "answer_only", "unchecked")
    private val VALID_BREAK_CONTEXTS = setOf("light_move", "bed_dark", "phone", "none")
    private val VALID_PROBLEM_STATUSES = setOf("solved_clean", "solved_hard", "self_fixed", "unsolved")
    private val VALID_ERROR_TAGS = OlympiadConstants.PROBLEM_ERROR_TAG_OPTIONS.map { it.id }.toSet()

    private val REVIEW_NAME_RE = Regex("разбор|ошибк|перереш|реестр", RegexOption.IGNORE_CASE)
    private val PASSIVE_NAME_RE = Regex("веб|теор|лекц", RegexOption.IGNORE_CASE)
    private val PHYSICS_NAME_RE = Regex("физик", RegexOption.IGNORE_CASE)
    private val VARIANT_NAME_RE = Regex("вариант", RegexOption.IGNORE_CASE)
    private val PROBLEMS_NAME_RE = Regex("задач", RegexOption.IGNORE_CASE)

    fun normalizeWorkType(value: String?): String? =
        if (value != null && value in VALID_WORK_TYPES) value else null

    fun normalizePhysicsSubkind(value: String?): String? =
        if (value != null && value in VALID_SUBKINDS) value else null

    fun inferWorkType(
        workType: String? = null,
        physicsSubkind: String? = null,
        name: String? = null,
    ): String {
        normalizeWorkType(workType)?.let { return it }
        when (physicsSubkind) {
            "review" -> return "review"
            "lecture" -> return "passive"
            "variant", "problems" -> return "active"
        }
        val clean = name.orEmpty().trim()
        if (REVIEW_NAME_RE.containsMatchIn(clean)) return "review"
        if (PASSIVE_NAME_RE.containsMatchIn(clean)) return "passive"
        return "active"
    }

    fun inferWorkType(mode: FocusMode?): String =
        if (mode == null) "active" else inferWorkType(mode.workType, mode.physicsSubkind, mode.name)

    fun isPhysicsMode(name: String?, physicsSubkind: String? = null): Boolean =
        !physicsSubkind.isNullOrBlank() || PHYSICS_NAME_RE.containsMatchIn(name.orEmpty())

    fun isVariantPhysicsMode(name: String?, physicsSubkind: String? = null): Boolean =
        physicsSubkind == "variant" ||
            (PHYSICS_NAME_RE.containsMatchIn(name.orEmpty()) && VARIANT_NAME_RE.containsMatchIn(name.orEmpty()))

    fun supportsPerProblemInput(
        name: String?,
        physicsSubkind: String? = null,
        perProblemEnabled: Boolean? = null,
    ): Boolean {
        if (perProblemEnabled != null) return perProblemEnabled
        if (physicsSubkind == "variant" || physicsSubkind == "problems") return true
        if (physicsSubkind == "review" || physicsSubkind == "lecture") return false
        val clean = name.orEmpty()
        return PHYSICS_NAME_RE.containsMatchIn(clean) &&
            (VARIANT_NAME_RE.containsMatchIn(clean) || PROBLEMS_NAME_RE.containsMatchIn(clean))
    }

    fun getMissingPhysicsTemplates(existingModes: List<FocusMode>): List<PhysicsModeTemplate> {
        val names = existingModes.map { it.name.trim().lowercase() }.toSet()
        val subkinds = existingModes.mapNotNull { it.physicsSubkind }.toSet()
        return OlympiadConstants.PHYSICS_MODE_TEMPLATES.filter { tpl ->
            tpl.name.lowercase() !in names && tpl.physicsSubkind !in subkinds
        }
    }

    fun formatWorkTypeLabel(workType: String?): String = when (workType) {
        "review" -> "Разбор / ошибки"
        "passive" -> "Пассивно"
        else -> "Активно"
    }

    fun formatOlympiadLabel(meta: OlympiadMeta?): String {
        if (meta == null) return ""
        val head = listOfNotNull(meta.olympiad.takeIf { it.isNotBlank() }, meta.yearStage?.takeIf { it.isNotBlank() })
            .joinToString(" ")
        return if (!meta.variant.isNullOrBlank()) "$head · ${meta.variant}" else head
    }

    fun formatProblemStatusShortLabel(status: String): String =
        OlympiadConstants.PROBLEM_STATUS_OPTIONS.find { it.id == status }?.shortLabel ?: status

    fun formatErrorTagLabel(tag: String): String =
        OlympiadConstants.PROBLEM_ERROR_TAG_OPTIONS.find { it.id == tag }?.label ?: tag

    fun normalizeOlympiadMeta(meta: OlympiadMeta?): OlympiadMeta? {
        if (meta == null || meta.olympiad !in VALID_OLYMPIADS) return null
        return OlympiadMeta(
            olympiad = meta.olympiad,
            yearStage = meta.yearStage?.trim()?.take(40)?.ifEmpty { null },
            variant = meta.variant?.trim()?.take(24)?.ifEmpty { null },
        )
    }

    fun normalizeCheckFormat(value: String?): String? =
        if (value != null && value in VALID_CHECK_FORMATS) value else null

    fun normalizeFatigueAfter(value: Int?): Int? =
        if (value != null && value in 1..3) value else null

    fun normalizeBreakContext(value: String?): String? =
        if (value != null && value in VALID_BREAK_CONTEXTS) value else null

    fun normalizeErrorTags(tags: List<String>?): List<String> {
        if (tags == null) return emptyList()
        return tags.filter { it in VALID_ERROR_TAGS }.distinct()
    }

    fun normalizeSessionProblems(raw: List<SessionProblemEntry>?): List<SessionProblemEntry> {
        if (raw == null) return emptyList()
        val seenIds = mutableSetOf<String>()
        return raw.take(40).mapIndexed { idx, p ->
            val rawId = p.id.trim().take(64).ifEmpty { "p-${idx + 1}" }
            val uniqueId = if (seenIds.add(rawId)) rawId else "$rawId-${idx + 1}"
            SessionProblemEntry(
                id = uniqueId,
                number = p.number.trim().take(24).ifEmpty { "${idx + 1}" },
                status = if (p.status in VALID_PROBLEM_STATUSES) p.status else "unsolved",
                score = p.score?.takeIf { it.isFinite() }?.coerceIn(0.0, 1000.0),
                maxScore = p.maxScore?.takeIf { it.isFinite() }?.coerceIn(0.0, 1000.0),
                errorTags = normalizeErrorTags(p.errorTags),
                check30sPassed = p.check30sPassed,
                addToResolveQueue = p.addToResolveQueue,
                resolveDelayDays = if (p.resolveDelayDays == 14) 14 else 7,
                note = p.note?.trim()?.take(MAX_PROBLEM_NOTE_LENGTH)?.ifEmpty { null },
            )
        }
    }

    fun canSaveSessionReview(
        focusQuality: Int?,
        topic: String? = null,
        olympiadMeta: OlympiadMeta? = null,
        nextStep: String? = null,
        note: String? = null,
    ): Boolean {
        if (focusQuality == null || focusQuality !in 1..3) return false
        return !topic.isNullOrBlank() ||
            (olympiadMeta != null && olympiadMeta.olympiad.isNotBlank()) ||
            !nextStep.isNullOrBlank() ||
            !note.isNullOrBlank()
    }

    fun addDaysIso(baseIso: String, days: Int): String {
        val instant = runCatching { Instant.parse(baseIso) }.getOrElse { Instant.now() }
        return instant.plus(maxOf(1, days).toLong(), ChronoUnit.DAYS).toString()
    }

    fun getResolveOverdueState(item: ResolveQueueItem, nowMs: Long = System.currentTimeMillis()): ResolveOverdueState {
        if (item.status != "pending") return ResolveOverdueState(false, false, 0)
        val dueMs = runCatching { Instant.parse(item.dueAt).toEpochMilli() }.getOrNull()
            ?: return ResolveOverdueState(false, false, 0)
        val createdMs = runCatching { Instant.parse(item.createdAt).toEpochMilli() }.getOrNull() ?: dueMs
        val isOverdue = nowMs > dueMs
        val overdueDays = if (isOverdue) maxOf(1, ((nowMs - dueMs) / 86_400_000L).toInt()) else 0
        val ageDays = ((nowMs - createdMs) / 86_400_000L).toInt()
        return ResolveOverdueState(isOverdue, isOverdue && (overdueDays >= 14 || ageDays >= 14), overdueDays)
    }
}

object OlympiadMutationFactory {
    fun sessionUpdateReview(
        id: String,
        timestamp: String,
        clientId: String,
        sessionId: String,
        review: SessionReviewInput,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "session:updateReview",
        payload = buildJsonObject {
            put("sessionId", sessionId)
            put("topic", review.topic?.trim()?.take(MAX_TOPIC_LENGTH)?.ifEmpty { null }?.let { JsonPrimitiveCompat.str(it) } ?: JsonNull)
            put("note", review.note?.trim()?.take(MAX_SESSION_NOTE_LENGTH)?.ifEmpty { null }?.let { JsonPrimitiveCompat.str(it) } ?: JsonNull)
            put("olympiadMeta", review.olympiadMeta?.let { AppJson.encodeToJsonElement(it) } ?: JsonNull)
            put("checkFormat", review.checkFormat?.let { JsonPrimitiveCompat.str(it) } ?: JsonNull)
            put("focusQuality", review.focusQuality?.let { JsonPrimitiveCompat.num(it) } ?: JsonNull)
            put("fatigueAfter", review.fatigueAfter?.let { JsonPrimitiveCompat.num(it) } ?: JsonNull)
            put("breakContext", review.breakContext?.let { JsonPrimitiveCompat.str(it) } ?: JsonNull)
            put("nextStep", review.nextStep?.trim()?.take(MAX_NEXT_STEP_LENGTH)?.ifEmpty { null }?.let { JsonPrimitiveCompat.str(it) } ?: JsonNull)
            if (review.problems != null) {
                put("problems", AppJson.encodeToJsonElement(OlympiadHelpers.normalizeSessionProblems(review.problems)))
            }
            if (review.isDraft != null) {
                put("isDraft", review.isDraft)
            }
        },
    )

    fun resolveQueueAdd(
        id: String,
        timestamp: String,
        clientId: String,
        item: ResolveQueueItem,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "resolveQueue:add",
        payload = buildJsonObject {
            put("item", AppJson.encodeToJsonElement(item))
        },
    )

    fun resolveQueueAttempt(
        id: String,
        timestamp: String,
        clientId: String,
        itemId: String,
        result: String,
        nextDelayDays: Int = 7,
        note: String? = null,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "resolveQueue:attempt",
        payload = buildJsonObject {
            put("itemId", itemId)
            put("result", result)
            put("nextDelayDays", if (nextDelayDays == 14) 14 else 7)
            if (!note.isNullOrBlank()) {
                put("note", note.trim().take(MAX_PROBLEM_NOTE_LENGTH))
            }
        },
    )

    fun resolveQueueDelete(
        id: String,
        timestamp: String,
        clientId: String,
        itemId: String,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "resolveQueue:delete",
        payload = buildJsonObject {
            put("itemId", itemId)
        },
    )
}

private object JsonPrimitiveCompat {
    fun str(value: String) = kotlinx.serialization.json.JsonPrimitive(value)
    fun num(value: Int) = kotlinx.serialization.json.JsonPrimitive(value)
}

object OlympiadReducer {
    fun applySessionUpdateReview(
        state: SyncState,
        p: JsonObject,
        timestamp: String,
        nextUpdatedAt: String,
        nextIds: List<String>,
    ): Pair<SyncState, Boolean> {
        val sessionId = p["sessionId"]?.jsonPrimitive?.contentOrNull ?: ""
        val idx = state.sessions.indexOfFirst { it.id == sessionId }
        if (idx < 0) {
            return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
        }
        val existing = state.sessions[idx]

        val workType = if (p.containsKey("workType")) {
            OlympiadHelpers.normalizeWorkType(p["workType"]?.jsonPrimitive?.contentOrNull) ?: existing.workType
        } else existing.workType

        val topic = if (p.containsKey("topic")) {
            p["topic"]?.jsonPrimitive?.contentOrNull?.trim()?.take(MAX_TOPIC_LENGTH)?.ifEmpty { null }
        } else existing.topic

        val note = if (p.containsKey("note")) {
            normalizeSessionNote(p["note"]?.jsonPrimitive?.contentOrNull)
        } else existing.note

        val olympiadMeta = if (p.containsKey("olympiadMeta")) {
            p["olympiadMeta"]?.takeUnless { it is JsonNull }?.let {
                runCatching {
                    OlympiadHelpers.normalizeOlympiadMeta(AppJson.decodeFromJsonElement<OlympiadMeta>(it))
                }.getOrNull()
            }
        } else existing.olympiadMeta

        val checkFormat = if (p.containsKey("checkFormat")) {
            OlympiadHelpers.normalizeCheckFormat(p["checkFormat"]?.jsonPrimitive?.contentOrNull)
        } else existing.checkFormat

        val focusQuality = if (p.containsKey("focusQuality")) {
            normalizeFocusQuality(p["focusQuality"]?.jsonPrimitive?.intOrNull)
        } else existing.focusQuality

        val fatigueAfter = if (p.containsKey("fatigueAfter")) {
            OlympiadHelpers.normalizeFatigueAfter(p["fatigueAfter"]?.jsonPrimitive?.intOrNull)
        } else existing.fatigueAfter

        val breakContext = if (p.containsKey("breakContext")) {
            OlympiadHelpers.normalizeBreakContext(p["breakContext"]?.jsonPrimitive?.contentOrNull)
        } else existing.breakContext

        val nextStep = if (p.containsKey("nextStep")) {
            p["nextStep"]?.jsonPrimitive?.contentOrNull?.trim()?.take(MAX_NEXT_STEP_LENGTH)?.ifEmpty { null }
        } else existing.nextStep

        val problems = if (p.containsKey("problems")) {
            p["problems"]?.jsonArray?.let { arr ->
                runCatching {
                    OlympiadHelpers.normalizeSessionProblems(
                        arr.map { AppJson.decodeFromJsonElement<SessionProblemEntry>(it) },
                    )
                }.getOrNull()
            }
        } else existing.problems

        val requestedDraft = p["isDraft"]?.jsonPrimitive?.booleanOrNull
        val canSave = OlympiadHelpers.canSaveSessionReview(focusQuality, topic, olympiadMeta, nextStep, note)
        val isDraft = when {
            requestedDraft == true -> true
            canSave -> false
            existing.isDraft == true || requestedDraft == false -> true
            else -> existing.isDraft
        }

        val updated = existing.copy(
            workType = workType,
            isDraft = isDraft,
            topic = topic,
            olympiadMeta = olympiadMeta,
            checkFormat = checkFormat,
            focusQuality = focusQuality,
            fatigueAfter = fatigueAfter,
            breakContext = breakContext,
            nextStep = nextStep,
            note = note,
            problems = problems,
        )

        val nextSessions = state.sessions.toMutableList()
        nextSessions[idx] = updated

        val nextQueue = state.resolveQueue.toMutableList()
        if (!problems.isNullOrEmpty()) {
            val sessionLabel = OlympiadHelpers.formatOlympiadLabel(updated.olympiadMeta).ifEmpty {
                updated.topic ?: updated.modeName
            }
            for (problem in problems) {
                if (!problem.addToResolveQueue) continue
                val numKey = problem.number.trim().lowercase()
                val existingQIdx = nextQueue.indexOfFirst { q ->
                    q.sourceSessionId == updated.id && q.problemNumber.trim().lowercase() == numKey
                }
                if (existingQIdx >= 0) {
                    nextQueue[existingQIdx] = nextQueue[existingQIdx].copy(
                        olympiadLabel = sessionLabel,
                        originalStatus = problem.status,
                        errorTags = problem.errorTags,
                        note = problem.note,
                        updatedAt = timestamp,
                    )
                } else {
                    val delayDays = if (problem.resolveDelayDays == 14) 14 else 7
                    nextQueue.add(
                        0,
                        ResolveQueueItem(
                            id = "rq-${updated.id}-${problem.id}",
                            sourceSessionId = updated.id,
                            createdAt = timestamp,
                            updatedAt = timestamp,
                            olympiadLabel = sessionLabel,
                            problemNumber = problem.number,
                            originalStatus = problem.status,
                            errorTags = problem.errorTags,
                            note = problem.note,
                            dueAt = OlympiadHelpers.addDaysIso(timestamp, delayDays),
                            status = "pending",
                            attempts = emptyList(),
                        ),
                    )
                }
            }
        }

        return state.copy(
            sessions = nextSessions,
            resolveQueue = nextQueue.take(MAX_RESOLVE_QUEUE_ITEMS),
            updatedAt = nextUpdatedAt,
            appliedMutationIds = nextIds,
        ) to true
    }

    fun applyResolveQueueAdd(
        state: SyncState,
        p: JsonObject,
        timestamp: String,
        nextUpdatedAt: String,
        nextIds: List<String>,
    ): Pair<SyncState, Boolean> {
        val el = p["item"] ?: return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
        val item = runCatching { AppJson.decodeFromJsonElement<ResolveQueueItem>(el) }.getOrNull()
            ?: return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
        val clean = item.copy(
            createdAt = item.createdAt.ifBlank { timestamp },
            updatedAt = item.updatedAt.ifBlank { timestamp },
            olympiadLabel = item.olympiadLabel.trim().take(120).ifEmpty { "Физика" },
            problemNumber = item.problemNumber.trim().take(24),
            errorTags = OlympiadHelpers.normalizeErrorTags(item.errorTags),
            note = item.note?.trim()?.take(MAX_PROBLEM_NOTE_LENGTH)?.ifEmpty { null },
            status = if (item.status == "resolved") "resolved" else "pending",
        )
        if (clean.id.isBlank() || clean.problemNumber.isBlank()) {
            return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
        }
        val numKey = clean.problemNumber.lowercase()
        val duplicate = state.resolveQueue.any { q ->
            q.id == clean.id ||
                (clean.sourceSessionId.isNotBlank() &&
                    q.sourceSessionId == clean.sourceSessionId &&
                    q.problemNumber.trim().lowercase() == numKey)
        }
        val nextQueue = if (duplicate) {
            state.resolveQueue
        } else {
            (listOf(clean) + state.resolveQueue).take(MAX_RESOLVE_QUEUE_ITEMS)
        }
        return state.copy(
            resolveQueue = nextQueue,
            updatedAt = nextUpdatedAt,
            appliedMutationIds = nextIds,
        ) to true
    }

    fun applyResolveQueueAttempt(
        state: SyncState,
        p: JsonObject,
        timestamp: String,
        nextUpdatedAt: String,
        nextIds: List<String>,
    ): Pair<SyncState, Boolean> {
        val itemId = p["itemId"]?.jsonPrimitive?.contentOrNull ?: ""
        val idx = state.resolveQueue.indexOfFirst { it.id == itemId }
        if (idx < 0) {
            return state.copy(updatedAt = nextUpdatedAt, appliedMutationIds = nextIds) to true
        }
        val current = state.resolveQueue[idx]
        val result = if (p["result"]?.jsonPrimitive?.contentOrNull == "solved_self") "solved_self" else "failed"
        val nextDelay = if (p["nextDelayDays"]?.jsonPrimitive?.intOrNull == 14) 14 else 7
        val note = p["note"]?.jsonPrimitive?.contentOrNull?.trim()?.take(MAX_PROBLEM_NOTE_LENGTH)?.ifEmpty { null }
        val attempt = ResolveAttempt(attemptedAt = timestamp, result = result, note = note)
        val updated = if (result == "solved_self") {
            current.copy(updatedAt = timestamp, status = "resolved", attempts = current.attempts + attempt)
        } else {
            current.copy(
                updatedAt = timestamp,
                status = "pending",
                dueAt = OlympiadHelpers.addDaysIso(timestamp, nextDelay),
                attempts = current.attempts + attempt,
            )
        }
        val nextQueue = state.resolveQueue.toMutableList()
        nextQueue[idx] = updated
        return state.copy(
            resolveQueue = nextQueue,
            updatedAt = nextUpdatedAt,
            appliedMutationIds = nextIds,
        ) to true
    }

    fun applyResolveQueueDelete(
        state: SyncState,
        p: JsonObject,
        nextUpdatedAt: String,
        nextIds: List<String>,
    ): Pair<SyncState, Boolean> {
        val itemId = p["itemId"]?.jsonPrimitive?.contentOrNull ?: ""
        return state.copy(
            resolveQueue = state.resolveQueue.filterNot { it.id == itemId },
            updatedAt = nextUpdatedAt,
            appliedMutationIds = nextIds,
        ) to true
    }
}
