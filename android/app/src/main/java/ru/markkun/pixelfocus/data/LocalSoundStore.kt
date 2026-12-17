package ru.markkun.pixelfocus.data

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.time.Instant
import java.util.UUID
import java.util.concurrent.TimeUnit
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

class LocalSoundStore(private val appContext: Context) {
    private val soundsDir = File(appContext.filesDir, "sounds")
    private val pendingFile = File(soundsDir, "pending_uploads.json")
    private val lock = Any()

    @Volatile
    private var syncing = false

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    private var pendingUploadIds: MutableSet<String>

    init {
        soundsDir.mkdirs()
        pendingUploadIds = loadPendingUploadIds()
    }

    private fun loadPendingUploadIds(): MutableSet<String> {
        if (!pendingFile.exists()) return mutableSetOf()
        return runCatching {
            AppJson.decodeFromString<List<String>>(pendingFile.readText(Charsets.UTF_8))
                .filter { isValidCustomSoundId(it) }
                .toMutableSet()
        }.getOrElse { mutableSetOf() }
    }

    private fun savePendingUploadIds() {
        soundsDir.mkdirs()
        pendingFile.writeText(
            AppJson.encodeToString(pendingUploadIds.toList()),
            Charsets.UTF_8,
        )
    }

    fun resolveLocalFile(soundId: String, fileName: String? = null): File? {
        if (!isValidCustomSoundId(soundId)) return null
        val preferredExt = fileName?.substringAfterLast('.', "")?.lowercase()?.let { ".$it" }
        val candidates = if (preferredExt != null && preferredExt in ALLOWED_EXTS) {
            listOf(preferredExt) + ALLOWED_EXTS.filterNot { it == preferredExt }
        } else {
            ALLOWED_EXTS.toList()
        }
        for (ext in candidates) {
            val f = File(soundsDir, "$soundId$ext")
            if (f.exists() && f.length() > 0) {
                return f
            }
        }
        return null
    }

    fun importFromUri(uri: Uri): CustomSoundTrack {
        val resolver = appContext.contentResolver
        var displayName = "sound_${System.currentTimeMillis()}.mp3"
        var declaredSize = -1L

        resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)
            ?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                    if (nameIdx >= 0) {
                        cursor.getString(nameIdx)?.takeIf { it.isNotBlank() }?.let { displayName = it }
                    }
                    if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) {
                        declaredSize = cursor.getLong(sizeIdx)
                    }
                }
            }

        if (declaredSize > MAX_CUSTOM_SOUND_BYTES) {
            error("Максимальный размер аудиофайла — 60 МБ.")
        }

        val mimeType = resolver.getType(uri)?.split(';')?.firstOrNull()?.trim()?.lowercase()
        val ext = resolveExtension(displayName, mimeType)
            ?: error("Поддерживаются только аудиофайлы .mp3, .ogg, .wav и .m4a.")

        val id = UUID.randomUUID().toString()
        val cleanFileName = File(displayName).name.take(140).ifBlank { "$id$ext" }
        val baseName = cleanFileName.substringBeforeLast('.').ifBlank { "Свой звук" }
        val name = normalizeCustomSoundName(baseName, "Свой звук")
        val resolvedMime = mimeType?.takeIf { it.startsWith("audio/") } ?: MIME_BY_EXT[ext] ?: "audio/mpeg"

        soundsDir.mkdirs()
        val destFile = File(soundsDir, "$id$ext")
        val tmpFile = File(soundsDir, "$id$ext.tmp")

        var totalBytes = 0L
        resolver.openInputStream(uri)?.use { input ->
            FileOutputStream(tmpFile).use { output ->
                val buf = ByteArray(16 * 1024)
                while (true) {
                    val read = input.read(buf)
                    if (read <= 0) break
                    totalBytes += read
                    if (totalBytes > MAX_CUSTOM_SOUND_BYTES) {
                        tmpFile.delete()
                        error("Максимальный размер аудиофайла — 60 МБ.")
                    }
                    output.write(buf, 0, read)
                }
            }
        } ?: error("Не удалось прочитать выбранный аудиофайл.")

        if (totalBytes <= 0L) {
            tmpFile.delete()
            error("Выбран пустой аудиофайл.")
        }

        if (destFile.exists()) destFile.delete()
        if (!tmpFile.renameTo(destFile)) {
            tmpFile.copyTo(destFile, overwrite = true)
            tmpFile.delete()
        }

        synchronized(lock) {
            pendingUploadIds.add(id)
            savePendingUploadIds()
        }

        return CustomSoundTrack(
            id = id,
            name = name,
            fileName = cleanFileName,
            mimeType = resolvedMime,
            sizeBytes = totalBytes,
            createdAt = Instant.now().toString(),
        )
    }

    fun deleteSound(soundId: String, serverUrl: String, syncToken: String) {
        if (!isValidCustomSoundId(soundId)) return
        synchronized(lock) {
            pendingUploadIds.remove(soundId)
            savePendingUploadIds()
        }
        for (ext in ALLOWED_EXTS) {
            File(soundsDir, "$soundId$ext").delete()
        }
        val baseUrl = SyncClient.normalizeBaseUrl(serverUrl) ?: return
        val reqBuilder = Request.Builder()
            .url("$baseUrl/api/sounds/$soundId")
            .delete()
        val token = syncToken.trim()
        if (token.isNotEmpty()) {
            reqBuilder.header("Authorization", "Bearer $token")
        }
        runCatching {
            httpClient.newCall(reqBuilder.build()).execute().close()
        }
    }

    fun syncSoundsWithServer(
        customSounds: List<CustomSoundTrack>,
        serverUrl: String,
        syncToken: String,
    ) {
        if (syncing) return
        val baseUrl = SyncClient.normalizeBaseUrl(serverUrl) ?: return
        syncing = true
        try {
            val pendingCopy = synchronized(lock) { pendingUploadIds.toSet() }
            for (track in customSounds) {
                if (track.id in pendingCopy) {
                    val localFile = resolveLocalFile(track.id, track.fileName)
                    if (localFile != null && uploadInChunks(track, localFile, baseUrl, syncToken)) {
                        synchronized(lock) {
                            pendingUploadIds.remove(track.id)
                            savePendingUploadIds()
                        }
                    }
                } else if (resolveLocalFile(track.id, track.fileName) == null) {
                    downloadSound(track, baseUrl, syncToken)
                }
            }
        } finally {
            syncing = false
        }
    }

    private fun uploadInChunks(
        track: CustomSoundTrack,
        localFile: File,
        baseUrl: String,
        syncToken: String,
    ): Boolean {
        val token = syncToken.trim()
        val jsonMedia = "application/json; charset=utf-8".toMediaType()
        val octetMedia = "application/octet-stream".toMediaType()

        val initBody = AppJson.encodeToString(
            buildJsonObject {
                put("id", track.id)
                put("name", track.name)
                put("fileName", track.fileName)
                put("mimeType", track.mimeType)
                put("sizeBytes", localFile.length())
            },
        )
        val initReq = Request.Builder()
            .url("$baseUrl/api/sounds/upload/init")
            .post(initBody.toRequestBody(jsonMedia))
            .apply { if (token.isNotEmpty()) header("Authorization", "Bearer $token") }
            .build()

        var uploadId: String? = null
        var chunkSize = SOUND_UPLOAD_CHUNK_SIZE
        val initOk = runCatching {
            httpClient.newCall(initReq).execute().use { resp ->
                if (!resp.isSuccessful) return@use false
                val body = resp.body?.string() ?: return@use false
                val obj = AppJson.parseToJsonElement(body).jsonObject
                uploadId = obj["uploadId"]?.jsonPrimitive?.contentOrNull
                chunkSize = obj["chunkSize"]?.jsonPrimitive?.intOrNull
                    ?.coerceIn(64 * 1024, SOUND_UPLOAD_CHUNK_SIZE)
                    ?: SOUND_UPLOAD_CHUNK_SIZE
                !uploadId.isNullOrBlank()
            }
        }.getOrDefault(false)

        val resolvedUploadId = uploadId ?: return false
        if (!initOk) return false

        val buffer = ByteArray(chunkSize)
        var index = 0
        val chunksOk = runCatching {
            FileInputStream(localFile).use { input ->
                while (true) {
                    val read = input.read(buffer)
                    if (read <= 0) break
                    val chunkReq = Request.Builder()
                        .url("$baseUrl/api/sounds/upload/$resolvedUploadId/chunk?index=$index")
                        .post(buffer.toRequestBody(octetMedia, 0, read))
                        .apply { if (token.isNotEmpty()) header("Authorization", "Bearer $token") }
                        .build()
                    val ok = httpClient.newCall(chunkReq).execute().use { it.isSuccessful }
                    if (!ok) return@use false
                    index += 1
                }
                true
            }
        }.getOrDefault(false)

        if (!chunksOk) return false

        val completeReq = Request.Builder()
            .url("$baseUrl/api/sounds/upload/$resolvedUploadId/complete")
            .post(ByteArray(0).toRequestBody(null))
            .apply { if (token.isNotEmpty()) header("Authorization", "Bearer $token") }
            .build()

        return runCatching {
            httpClient.newCall(completeReq).execute().use { it.isSuccessful }
        }.getOrDefault(false)
    }

    private fun downloadSound(
        track: CustomSoundTrack,
        baseUrl: String,
        syncToken: String,
    ): Boolean {
        if (!isValidCustomSoundId(track.id)) return false
        val extCandidate = "." + track.fileName.substringAfterLast('.', "").lowercase()
        val ext = if (extCandidate in ALLOWED_EXTS) extCandidate else ".mp3"
        val destFile = File(soundsDir, "${track.id}$ext")
        val tmpFile = File(soundsDir, "${track.id}$ext.dl.tmp")

        val reqBuilder = Request.Builder().url("$baseUrl/api/sounds/${track.id}/file").get()
        val token = syncToken.trim()
        if (token.isNotEmpty()) {
            reqBuilder.header("Authorization", "Bearer $token")
        }

        return runCatching {
            httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                if (!resp.isSuccessful) return@use false
                val body = resp.body ?: return@use false
                soundsDir.mkdirs()
                body.byteStream().use { input ->
                    FileOutputStream(tmpFile).use { output ->
                        val buf = ByteArray(16 * 1024)
                        var total = 0L
                        while (true) {
                            val r = input.read(buf)
                            if (r <= 0) break
                            total += r
                            if (total > MAX_CUSTOM_SOUND_BYTES) {
                                tmpFile.delete()
                                return@use false
                            }
                            output.write(buf, 0, r)
                        }
                    }
                }
                if (tmpFile.length() <= 0L) {
                    tmpFile.delete()
                    return@use false
                }
                if (destFile.exists()) destFile.delete()
                if (!tmpFile.renameTo(destFile)) {
                    tmpFile.copyTo(destFile, overwrite = true)
                    tmpFile.delete()
                }
                true
            }
        }.getOrElse {
            tmpFile.delete()
            false
        }
    }

    private fun resolveExtension(fileName: String, mimeType: String?): String? {
        val byName = "." + fileName.substringAfterLast('.', "").lowercase()
        if (byName in ALLOWED_EXTS) return byName
        return when (mimeType) {
            "audio/mpeg", "audio/mp3" -> ".mp3"
            "audio/ogg", "application/ogg" -> ".ogg"
            "audio/wav", "audio/x-wav", "audio/wave" -> ".wav"
            "audio/mp4", "audio/m4a", "audio/aac", "audio/x-m4a" -> ".m4a"
            else -> null
        }
    }

    companion object {
        private val ALLOWED_EXTS = setOf(".mp3", ".ogg", ".wav", ".m4a")
        private val MIME_BY_EXT = mapOf(
            ".mp3" to "audio/mpeg",
            ".ogg" to "audio/ogg",
            ".wav" to "audio/wav",
            ".m4a" to "audio/mp4",
        )
    }
}
