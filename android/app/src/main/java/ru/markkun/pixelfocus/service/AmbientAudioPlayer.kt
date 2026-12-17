package ru.markkun.pixelfocus.service

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.media.MediaPlayer
import java.io.File
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import ru.markkun.pixelfocus.data.extractCustomSoundId

/**
 * Pure Kotlin procedural ambient soundscape generator + MediaPlayer custom track player.
 * Runs strictly while active focus session is running and ambientSound != "off".
 */
class AmbientAudioPlayer(
    private val resolveCustomFile: (String) -> File? = { null },
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var playJob: Job? = null
    private var mediaPlayer: MediaPlayer? = null

    @Volatile
    private var currentSound: String = "off"

    @Volatile
    private var currentVolume: Float = 0.35f

    fun syncState(sound: String, volume: Double, shouldPlay: Boolean) {
        val normalizedSound = if (shouldPlay) sound else "off"
        val safeVol = volume.toFloat().coerceIn(0f, 1f)
        currentVolume = safeVol

        if (normalizedSound == "off") {
            stop()
            return
        }

        val customId = extractCustomSoundId(normalizedSound)
        if (customId != null) {
            if (currentSound == normalizedSound && mediaPlayer != null) {
                runCatching { mediaPlayer?.setVolume(safeVol, safeVol) }
                return
            }
            val file = resolveCustomFile(customId)
            if (file == null || !file.exists()) {
                stop()
                return
            }
            stop()
            currentSound = normalizedSound
            startMediaPlayer(file, safeVol)
            return
        }

        if (normalizedSound !in SUPPORTED_BUILTIN_SOUNDS) {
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
        releaseMediaPlayer()
    }

    fun playPhaseCompleteChime(isBreakEnd: Boolean) {
        scope.launch {
            val sampleRate = SAMPLE_RATE
            val durationMs = 760
            val totalSamples = (sampleRate * durationMs) / 1000
            val pcm = ShortArray(totalSamples)

            val note1Freq = if (isBreakEnd) 659.25 else 523.25
            val note2Freq = if (isBreakEnd) 880.0 else 783.99
            val note2StartSample = (sampleRate * 220) / 1000
            val attackSamples = (sampleRate * 14) / 1000

            for (i in 0 until totalSamples) {
                val t1 = i.toDouble() / sampleRate
                val attack1 = if (i < attackSamples) i.toDouble() / attackSamples else 1.0
                val env1 = attack1 * exp(-t1 * 6.5)
                val sig1 = (sin(2.0 * PI * note1Freq * t1) + 0.25 * sin(2.0 * PI * note1Freq * 2.0 * t1)) * env1

                var sig2 = 0.0
                if (i >= note2StartSample) {
                    val idx2 = i - note2StartSample
                    val t2 = idx2.toDouble() / sampleRate
                    val attack2 = if (idx2 < attackSamples) idx2.toDouble() / attackSamples else 1.0
                    val env2 = attack2 * exp(-t2 * 5.2)
                    sig2 = (sin(2.0 * PI * note2Freq * t2) + 0.22 * sin(2.0 * PI * note2Freq * 2.0 * t2)) * env2
                }

                val mixed = ((sig1 + sig2) * 0.34).coerceIn(-0.92, 0.92)
                pcm[i] = (mixed * Short.MAX_VALUE).toInt().toShort()
            }

            val track = runCatching {
                AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build(),
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build(),
                    )
                    .setBufferSizeInBytes(pcm.size * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()
            }.getOrNull() ?: return@launch

            try {
                track.write(pcm, 0, pcm.size)
                track.play()
                delay(durationMs.toLong() + 140L)
            } catch (_: Throwable) {
                // Ignore audio interruption during teardown
            } finally {
                runCatching { track.stop() }
                runCatching { track.release() }
            }
        }
    }

    private fun startMediaPlayer(file: File, volume: Float) {
        val mp = MediaPlayer()
        runCatching {
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build(),
            )
            mp.setDataSource(file.absolutePath)
            mp.isLooping = true
            mp.setVolume(volume, volume)
            mp.prepare()
            mp.start()
            mediaPlayer = mp
        }.onFailure {
            runCatching { mp.release() }
            mediaPlayer = null
        }
    }

    private fun releaseMediaPlayer() {
        val mp = mediaPlayer ?: return
        mediaPlayer = null
        runCatching {
            if (mp.isPlaying) {
                mp.stop()
            }
        }
        runCatching { mp.reset() }
        runCatching { mp.release() }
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

        // Cascaded 2-pole low-pass states for warm rain without hiss
        var rainLp1 = 0f
        var rainLp2 = 0f
        var dropPhase = 0.0
        var dropFreq = 720.0
        var dropEnv = 0f
        var dropCooldown = 1200

        // Fireplace hearth + filtered crackle states
        var hearthLp = 0f
        var flameLfo = 0.0
        var crackleEnv = 0f
        var crackleBp = 0f
        var cracklePrevIn = 0f
        var crackleCooldown = 900

        // Wind dual-LFO resonant filter states
        var windLp = 0f
        var windHp = 0f
        var windPrev = 0f
        var windLfo1 = 0.0
        var windLfo2 = 0.0

        try {
            track.play()
            while (scope.isActive && currentSound == sound) {
                val vol = currentVolume * 0.72f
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
                            val pink = (pinkB0 + pinkB1 + pinkB2 + white * 0.16f) * 0.11f
                            brown = (brown + 0.020f * white) / 1.020f

                            // Warm cascaded 2-pole low-pass (~1850 Hz) eliminates sharp static hiss
                            val bedMix = pink * 0.68f + brown * 1.05f
                            rainLp1 = rainLp1 * 0.62f + bedMix * 0.38f
                            rainLp2 = rainLp2 * 0.58f + rainLp1 * 0.42f

                            if (dropCooldown > 0) {
                                dropCooldown -= 1
                            } else if (Random.nextFloat() < 0.00055f) {
                                dropFreq = 480.0 + Random.nextDouble() * 520.0
                                dropPhase = 0.0
                                dropEnv = 0.06f + Random.nextFloat() * 0.05f
                                dropCooldown = 2800 + Random.nextInt(5200)
                            }
                            var droplet = 0f
                            if (dropEnv > 0.0005f) {
                                dropPhase += 2.0 * PI * dropFreq / SAMPLE_RATE
                                dropFreq += 0.02
                                droplet = sin(dropPhase).toFloat() * dropEnv
                                dropEnv *= 0.996f
                            }
                            rainLp2 * 1.15f + droplet
                        }

                        "fireplace" -> {
                            brown = (brown + 0.018f * white) / 1.018f
                            hearthLp = hearthLp * 0.94f + brown * 0.06f
                            flameLfo += 2.0 * PI * 0.16 / SAMPLE_RATE
                            val flameMod = 0.85f + 0.20f * sin(flameLfo).toFloat()

                            if (crackleCooldown > 0) {
                                crackleCooldown -= 1
                            } else if (Random.nextFloat() < 0.00065f) {
                                crackleEnv = 0.22f + Random.nextFloat() * 0.26f
                                crackleCooldown = 1800 + Random.nextInt(6500)
                            }
                            val crackleRaw = white * crackleEnv
                            crackleEnv *= 0.978f
                            // Band-limited crackle without harsh static
                            val hp = crackleRaw - cracklePrevIn
                            cracklePrevIn = crackleRaw
                            crackleBp = crackleBp * 0.78f + hp * 0.22f

                            hearthLp * 2.5f * flameMod + crackleBp * 0.85f
                        }

                        "wind" -> {
                            pinkB0 = 0.997f * pinkB0 + white * 0.099f
                            pinkB1 = 0.96f * pinkB1 + white * 0.296f
                            val pink = (pinkB0 + pinkB1) * 0.14f

                            windLfo1 += 2.0 * PI * 0.07 / SAMPLE_RATE
                            windLfo2 += 2.0 * PI * 0.115 / SAMPLE_RATE
                            val sweep = (sin(windLfo1).toFloat() * 0.65f + sin(windLfo2).toFloat() * 0.35f + 1f) * 0.5f

                            val hpInput = pink
                            windHp = 0.94f * (windHp + hpInput - windPrev)
                            windPrev = hpInput

                            val lpAlpha = 0.045f + 0.095f * sweep
                            windLp = windLp * (1f - lpAlpha) + windHp * lpAlpha
                            windLp * 2.1f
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
        private val SUPPORTED_BUILTIN_SOUNDS = setOf("brown_noise", "rain", "fireplace", "wind")
        val SOUND_OPTIONS = listOf(
            "fireplace" to "Костёр",
            "rain" to "Дождь",
            "wind" to "Ветер",
            "brown_noise" to "Шум",
        )

        private val cueScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

        fun playBreathCue(phase: String) {
            val freq = when (phase) {
                "inhale1" -> 261.63
                "inhale2" -> 329.63
                else -> 220.0
            }
            val durationMs = if (phase == "exhale") 360 else 220
            playStaticTone(frequencies = doubleArrayOf(freq), stepDelayMs = 0, durationMs = durationMs, gainScale = 0.14)
        }

        fun playEyeResetChime() {
            playStaticTone(frequencies = doubleArrayOf(587.33, 880.0), stepDelayMs = 150, durationMs = 620, gainScale = 0.24)
        }

        private fun playStaticTone(
            frequencies: DoubleArray,
            stepDelayMs: Int,
            durationMs: Int,
            gainScale: Double,
        ) {
            cueScope.launch {
                val sampleRate = SAMPLE_RATE
                val totalSamples = (sampleRate * durationMs) / 1000
                val pcm = ShortArray(totalSamples)
                val attackSamples = (sampleRate * 14) / 1000

                for (i in 0 until totalSamples) {
                    var mixed = 0.0
                    for (idx in frequencies.indices) {
                        val startSample = (sampleRate * idx * stepDelayMs) / 1000
                        if (i >= startSample) {
                            val localIdx = i - startSample
                            val t = localIdx.toDouble() / sampleRate
                            val attack = if (localIdx < attackSamples) localIdx.toDouble() / attackSamples else 1.0
                            val env = attack * exp(-t * 6.5)
                            mixed += sin(2.0 * PI * frequencies[idx] * t) * env
                        }
                    }
                    val scaled = (mixed * gainScale).coerceIn(-0.9, 0.9)
                    pcm[i] = (scaled * Short.MAX_VALUE).toInt().toShort()
                }

                val track = runCatching {
                    AudioTrack.Builder()
                        .setAudioAttributes(
                            AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_MEDIA)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .build(),
                        )
                        .setAudioFormat(
                            AudioFormat.Builder()
                                .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                                .setSampleRate(sampleRate)
                                .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                                .build(),
                        )
                        .setBufferSizeInBytes(pcm.size * 2)
                        .setTransferMode(AudioTrack.MODE_STATIC)
                        .build()
                }.getOrNull() ?: return@launch

                try {
                    track.write(pcm, 0, pcm.size)
                    track.play()
                    delay(durationMs.toLong() + 120L)
                } catch (_: Throwable) {
                    // Ignore interruption
                } finally {
                    runCatching { track.stop() }
                    runCatching { track.release() }
                }
            }
        }
    }
}
