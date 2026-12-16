package ru.markkun.pixelfocus.service

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * Pure Kotlin procedural ambient soundscape generator using AudioTrack (zero external assets).
 * Runs strictly while active focus session is running and ambientSound != "off".
 */
class AmbientAudioPlayer {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var playJob: Job? = null

    @Volatile
    private var currentSound: String = "off"

    @Volatile
    private var currentVolume: Float = 0.35f

    fun syncState(sound: String, volume: Double, shouldPlay: Boolean) {
        val normalizedSound = if (shouldPlay) sound else "off"
        currentVolume = volume.toFloat().coerceIn(0f, 1f)

        if (normalizedSound == "off" || normalizedSound !in SUPPORTED_SOUNDS) {
            stop()
            return
        }

        if (currentSound == normalizedSound && playJob?.isActive == true) {
            return
        }

        stop()
        currentSound = normalizedSound
        playJob = scope.launch {
            runLoop(normalizedSound)
        }
    }

    fun stop() {
        currentSound = "off"
        playJob?.cancel()
        playJob = null
    }

    private fun runLoop(sound: String) {
        val minBuf = AudioTrack.getMinBufferSize(
            SAMPLE_RATE,
            AudioFormat.CHANNEL_OUT_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
        ).coerceAtLeast(4096)

        val track = runCatching {
            AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build(),
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(SAMPLE_RATE)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build(),
                )
                .setBufferSizeInBytes(minBuf * 2)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build()
        }.getOrNull() ?: return

        val chunk = ShortArray(1024)
        var brown = 0f
        var pinkB0 = 0f
        var pinkB1 = 0f
        var pinkB2 = 0f
        var lpRain = 0f
        var lpWind = 0f
        var lfoPhase = 0.0
        var crackleEnergy = 0f
        var crackleCooldown = 0

        try {
            track.play()
            while (scope.isActive && currentSound == sound) {
                val vol = currentVolume * 0.7f
                for (i in chunk.indices) {
                    val white = Random.nextFloat() * 2f - 1f
                    val sample = when (sound) {
                        "brown_noise" -> {
                            brown = (brown + 0.025f * white) / 1.025f
                            brown * 2.4f
                        }
                        "rain" -> {
                            pinkB0 = 0.99765f * pinkB0 + white * 0.099f
                            pinkB1 = 0.963f * pinkB1 + white * 0.296f
                            pinkB2 = 0.57f * pinkB2 + white * 1.052f
                            val pink = (pinkB0 + pinkB1 + pinkB2 + white * 0.18f) * 0.12f
                            lpRain = lpRain * 0.72f + pink * 0.28f
                            lpRain * 1.3f
                        }
                        "fireplace" -> {
                            brown = (brown + 0.022f * white) / 1.022f
                            if (crackleCooldown > 0) {
                                crackleCooldown -= 1
                            } else if (Random.nextFloat() < 0.0012f) {
                                crackleEnergy = 0.35f + Random.nextFloat() * 0.45f
                                crackleCooldown = 450
                            }
                            crackleEnergy *= 0.965f
                            brown * 2.1f + white * crackleEnergy
                        }
                        "wind" -> {
                            pinkB0 = 0.997f * pinkB0 + white * 0.099f
                            pinkB1 = 0.96f * pinkB1 + white * 0.296f
                            val pink = (pinkB0 + pinkB1) * 0.14f
                            lfoPhase += 2.0 * PI * 0.11 / SAMPLE_RATE
                            val alpha = 0.06f + 0.10f * ((sin(lfoPhase).toFloat() + 1f) * 0.5f)
                            lpWind = lpWind * (1f - alpha) + pink * alpha
                            lpWind * 2.0f
                        }
                        else -> 0f
                    }
                    val scaled = (sample * vol).coerceIn(-0.95f, 0.95f)
                    chunk[i] = (scaled * Short.MAX_VALUE).toInt().toShort()
                }
                track.write(chunk, 0, chunk.size)
            }
        } catch (_: Throwable) {
            // AudioTrack may throw if interrupted on stop
        } finally {
            runCatching { track.stop() }
            runCatching { track.release() }
        }
    }

    companion object {
        private const val SAMPLE_RATE = 22050
        private val SUPPORTED_SOUNDS = setOf("brown_noise", "rain", "fireplace", "wind")
        val SOUND_OPTIONS = listOf(
            "fireplace" to "Костёр",
            "rain" to "Дождь",
            "wind" to "Ветер",
            "brown_noise" to "Шум",
        )
    }
}
