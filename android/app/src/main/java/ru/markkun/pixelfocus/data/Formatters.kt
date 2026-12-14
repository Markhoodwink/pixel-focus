package ru.markkun.pixelfocus.data

object Formatters {
    fun pluralizeRu(count: Int, one: String, few: String, many: String): String {
        val abs = kotlin.math.abs(count) % 100
        val mod10 = abs % 10
        if (abs in 11..19) return many
        if (mod10 == 1) return one
        if (mod10 in 2..4) return few
        return many
    }

    fun formatClock(totalSec: Int): String {
        val safe = maxOf(0, totalSec)
        val hours = safe / 3600
        val mins = (safe % 3600) / 60
        val secs = safe % 60
        return if (hours > 0) {
            "%02d:%02d:%02d".format(hours, mins, secs)
        } else {
            "%02d:%02d".format(mins, secs)
        }
    }

    fun formatDurationRu(totalSec: Int): String {
        val safe = maxOf(0, totalSec)
        if (safe < 60) return "$safe сек"
        val totalMin = safe / 60
        val hours = totalMin / 60
        val mins = totalMin % 60
        if (hours == 0) return "$mins мин"
        if (mins == 0) return "$hours ${pluralizeRu(hours, "час", "часа", "часов")}"
        return "$hours ч $mins мин"
    }

    fun formatShortDurationRu(totalSec: Int): String {
        val safe = maxOf(0, totalSec)
        val totalMin = safe / 60
        if (totalMin < 60) return "${totalMin}м"
        val hours = totalMin / 60
        val mins = totalMin % 60
        return if (mins > 0) "${hours}ч ${mins}м" else "${hours}ч"
    }
}
