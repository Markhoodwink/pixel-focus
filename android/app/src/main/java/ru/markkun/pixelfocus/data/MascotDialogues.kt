package ru.markkun.pixelfocus.data

import java.time.LocalTime
import kotlin.math.abs
import kotlin.random.Random

enum class MascotDialogueCategory {
    IDLE,
    FOCUS_WARMUP,
    FOCUS_STEADY,
    FOCUS_HYPER,
    POKE_SINGLE,
    POKE_SPAM,
    FEED,
    SESSION_COMPLETE,
    NIGHT_TIME,
    MORNING,
    DISTRACTION_OVERLAY,
    DISTRACTION_RESISTED,
}

object MascotDialogues {
    private val DIALOGUE_BANK: Map<MascotDialogueCategory, List<String>> = mapOf(
        MascotDialogueCategory.IDLE to listOf(
            "Ну и сколько мы ещё будем смотреть на пустой таймер?",
            "Я тут вообще-то остываю. Может, хоть 15 минут поработаем?",
            "Таймер сам себя не нажмёт. Давай уже начнём.",
            "Если долго сидеть без дела, я превращусь в грустный уголёк.",
            "Планы звучат красиво, но я предпочитаю кнопку «Запустить».",
            "Договаривались же учиться, а не просто любоваться сценой.",
        ),
        MascotDialogueCategory.FOCUS_WARMUP to listOf(
            "О, пошла жара! Первые минуты самые вредные — не сдавайся.",
            "Разогреваемся. Главное сейчас — не открывать «на секундочку» чаты.",
            "Полетели! Пока держим темп, я даже ворчать не буду.",
            "Хороший старт. Осталось не слиться на пятой минуте.",
            "Дыши ровно, решай задачу — я прикрою твой фланг.",
        ),
        MascotDialogueCategory.FOCUS_STEADY to listOf(
            "Вот это уже ровное пламя. Уважаю, продолжаем.",
            "Пятнадцать минут позади — мозг только вошёл во вкус.",
            "Смотри-ка, ты реально работаешь! Я даже горжусь… чуть-чуть.",
            "Темп отличный. Не спугни концентрацию всякой ерундой.",
            "Так держать! Ещё немного, и включим режим гиперфокуса.",
        ),
        MascotDialogueCategory.FOCUS_HYPER to listOf(
            "Ого, белое ядро! Вот теперь это настоящий гиперфокус.",
            "Мы сейчас на одной волне — искры во все стороны!",
            "Сорок пять минут чистого дела. Монстр продуктивности в здании.",
            "Я горю как сверхновая! Не останавливайся на финишной прямой.",
            "Ты сегодня просто машина. Даже придраться не к чему.",
        ),
        MascotDialogueCategory.POKE_SINGLE to listOf(
            "Ай! Осторожнее, я вообще-то горячий парень.",
            "Тыкать в огонёк — это не засчитывается как фокус-сессия.",
            "Да-да, я тут. А ты точно задачей занят?",
            "Пальцы не обожги, кликер нашёлся.",
            "Хей, я не кнопка «сделать всё за тебя».",
            "Щекотно вообще-то! Но я всё равно слежу за тобой.",
        ),
        MascotDialogueCategory.POKE_SPAM to listOf(
            "Эй, я тебе не кликер! Иди учись!",
            "Ещё раз тыкнешь — подожгу твой список задач!",
            "Хватит меня тискать, я сейчас взорвусь искрами!",
            "Ты серьёзно тратишь фокус на клики по пиксельному огню?!",
            "Стоп! Я Огонёк, а не печенька из кликера!",
        ),
        MascotDialogueCategory.FEED to listOf(
            "Ммм, хрустящая зефирка! Ладно, можешь ещё немного поучиться.",
            "Вот это топливо! Спасибо, теперь горю на все сто.",
            "Подкинул дровишек — уважаю. За такое отработаю на максимум!",
            "Ом-ном-ном… Так бы и питался твоей дисциплиной.",
            "Зачётный перекус! Погнали дальше покорять дедлайны.",
        ),
        MascotDialogueCategory.SESSION_COMPLETE to listOf(
            "Готово! Сессия в копилке, и я стал чуть ярче.",
            "Красота! Вот бы всегда так без срывов.",
            "Финиш! Заслуженная зефирка уже почти в кармане.",
            "Отлично поработали. Можно выдохнуть… но ненадолго!",
            "Чистая победа. Я знал, что ты не сольёшься (почти знал).",
        ),
        MascotDialogueCategory.NIGHT_TIME to listOf(
            "Поздновато уже… Может, сохраним мозг и пойдём спать?",
            "Ночной дозор? Ладно, но завтра не жалуйся на недосып.",
            "Я уже зеваю искрами. Не засиживайся до рассвета.",
            "Ночь на дворе — даже совам пора выключать монитор.",
            "Тсс… Если доделываешь важное — жму лапку, но потом сразу в кровать.",
        ),
        MascotDialogueCategory.MORNING to listOf(
            "Доброе утро! Потягиваемся и разжигаем первый фокус дня.",
            "Ранний старт — это мощно. Кофе налил? Тогда погнали!",
            "Свежая голова — лучшее топливо. Начнём с малого?",
            "Утро доброе! Я уже проснулся и жду команду на старт.",
            "Пока все спят, мы уже набираем серию. Люблю такой настрой.",
        ),
        MascotDialogueCategory.DISTRACTION_OVERLAY to listOf(
            "Эй! Мы вообще-то договаривались фокусироваться. Закрывай давай!",
            "Серьёзно? Вот ради этого ты сейчас срываешь таймер?",
            "Я тут тухну вообще-то! Быстро обратно к задаче.",
            "Ловушка внимания обнаружена. Не ведись, закрывай!",
            "Каждая лишняя секунда здесь — минус одна искра у меня.",
        ),
        MascotDialogueCategory.DISTRACTION_RESISTED to listOf(
            "Красавец! Не поддался соблазну — плюсик к дисциплине.",
            "Вот так бы сразу! Продолжаем в том же духе.",
            "Отбили атаку на концентрацию. Горжусь тобой!",
            "Минус одно отвлечение, плюс к уважению.",
            "Так их! Возвращаемся в поток.",
        ),
    )

    private data class AppDialogueEntry(
        val keywords: List<String>,
        val lines: List<String>,
    )

    private val APP_DISTRACTION_LINES: List<AppDialogueEntry> = listOf(
        AppDialogueEntry(
            keywords = listOf("telegram", "ayugram", "kotatogram", "телеграм"),
            lines = listOf(
                "Серьёзно променял меня на телегу? Закрывай давай!",
                "Мемы и кружочки никуда не денутся, а фокус — улетит. Сворачивай!",
                "Опять «просто проверю сообщения» в Telegram? Я тебе не верю!",
            ),
        ),
        AppDialogueEntry(
            keywords = listOf("youtube", "shorts", "ютуб"),
            lines = listOf(
                "О, опять «одно видео на 5 минут»? Я тут тухну вообще-то!",
                "YouTube сам себя посмотрит позже. Закрывай вкладку, пока не затянуло!",
                "Shorts — это чёрная дыра для времени. Спасайся, пока не поздно!",
            ),
        ),
        AppDialogueEntry(
            keywords = listOf("vk", "вконтакте", "vkontakte"),
            lines = listOf(
                "Лента ВКонтакте не убежит, а вот твоя концентрация — уже на старте.",
                "Опять музыка и посты в ВК вместо дела? Возвращаемся!",
            ),
        ),
        AppDialogueEntry(
            keywords = listOf("twitch", "tiktok", "тикток", "твич", "musically"),
            lines = listOf(
                "Стримы и рилсы подождут до перерыва. Закрывай сейчас!",
                "Нет, ну серьёзно — мы сейчас будем залипать в ленту вместо фокуса?",
            ),
        ),
        AppDialogueEntry(
            keywords = listOf("discord", "steam", "дискорд", "стим"),
            lines = listOf(
                "Катка и войс подождут окончания таймера! Возвращаемся в строй.",
                "Стим/Дискорд никуда не денется — добей сначала фокус-сессию!",
            ),
        ),
    )

    private fun pickBySeed(items: List<String>, seed: Int?): String {
        if (items.isEmpty()) return ""
        val idx = if (seed != null) abs(seed) % items.size else Random.nextInt(items.size)
        return items[idx]
    }

    fun getTimeOfDayCategory(hour: Int = LocalTime.now().hour): MascotDialogueCategory = when {
        hour >= 23 || hour < 5 -> MascotDialogueCategory.NIGHT_TIME
        hour in 6..9 -> MascotDialogueCategory.MORNING
        else -> MascotDialogueCategory.IDLE
    }

    fun pickMascotDialogue(category: MascotDialogueCategory, seed: Int? = null): String =
        pickBySeed(DIALOGUE_BANK[category].orEmpty(), seed)

    fun pickDistractionDialogue(
        targetLabel: String,
        processName: String = "",
        windowTitle: String = "",
        seed: Int? = null,
    ): String {
        val haystack = "$targetLabel $processName $windowTitle".lowercase()
        for (entry in APP_DISTRACTION_LINES) {
            if (entry.keywords.any { haystack.contains(it) }) {
                return pickBySeed(entry.lines, seed)
            }
        }
        val cleanLabel = targetLabel.trim()
        if (cleanLabel.isNotEmpty() && seed != null && abs(seed) % 2 == 0) {
            return "Серьёзно сейчас полез в $cleanLabel? Закрывай давай — я тут остываю!"
        }
        return pickBySeed(DIALOGUE_BANK[MascotDialogueCategory.DISTRACTION_OVERLAY].orEmpty(), seed)
    }
}
