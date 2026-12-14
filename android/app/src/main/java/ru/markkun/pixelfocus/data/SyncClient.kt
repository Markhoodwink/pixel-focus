package ru.markkun.pixelfocus.data

import java.util.concurrent.TimeUnit
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener

class SyncClient(
    private val store: LocalJsonStore,
    private val scope: CoroutineScope,
    private val onStateChanged: (PublicSyncState) -> Unit,
    private val onStatusChanged: (SyncStatusInfo) -> Unit,
) {
    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .pingInterval(25, TimeUnit.SECONDS)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    private val lock = Any()

    private var webSocket: WebSocket? = null
    private var reconnectJob: Job? = null
    private var pingJob: Job? = null
    private var reconnectAttempt = 0
    @Volatile
    private var syncing = false
    @Volatile
    private var stopped = false
    @Volatile
    private var statusInfo = SyncStatusInfo()

    fun start() {
        stopped = false
        scope.launch {
            reconnectAndSync()
        }
    }

    fun stop() {
        stopped = true
        clearTimers()
        synchronized(lock) {
            webSocket?.close(1000, "Stopped")
            webSocket = null
        }
        setStatus(SyncConnectionStatus.DISCONNECTED, null)
    }

    suspend fun reconnectAndSync() {
        if (stopped) return
        clearTimers()
        synchronized(lock) {
            webSocket?.cancel()
            webSocket = null
        }
        reconnectAttempt = 0
        syncNow()
        connectWs()
    }

    suspend fun checkHealth(): Result<HealthResponse> = withContext(Dispatchers.IO) {
        val baseUrl = normalizeBaseUrl(store.getLocalConfig().serverUrl)
            ?: return@withContext Result.failure(IllegalArgumentException("Некорректный адрес сервера."))
        runCatching {
            val req = Request.Builder().url("$baseUrl/api/health").get().build()
            httpClient.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) {
                    error("HTTP ${resp.code}")
                }
                val body = resp.body?.string() ?: error("Пустой ответ")
                AppJson.decodeFromString<HealthResponse>(body)
            }
        }
    }

    suspend fun syncNow(): Boolean = withContext(Dispatchers.IO) {
        if (stopped || syncing) return@withContext false

        val config = store.getLocalConfig()
        val baseUrl = normalizeBaseUrl(config.serverUrl)
        if (baseUrl == null) {
            setStatus(SyncConnectionStatus.DISCONNECTED, "Не указан корректный адрес сервера.")
            return@withContext false
        }

        syncing = true
        try {
            val pending = store.getPendingMutations()
            val token = config.syncToken.trim()

            if (pending.isNotEmpty()) {
                val payloadJson = AppJson.encodeToString(SyncEventsRequest(mutations = pending))
                val reqBuilder = Request.Builder()
                    .url("$baseUrl/api/sync/events")
                    .post(payloadJson.toRequestBody(jsonMediaType))
                if (token.isNotEmpty()) {
                    reqBuilder.header("Authorization", "Bearer $token")
                }

                httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                    if (resp.code == 401) {
                        setStatus(SyncConnectionStatus.AUTH_ERROR, "Неверный токен синхронизации (401).")
                        return@withContext false
                    }
                    if (!resp.isSuccessful) {
                        setStatus(SyncConnectionStatus.ERROR, "Ошибка сервера: HTTP ${resp.code}")
                        return@withContext false
                    }
                    val bodyStr = resp.body?.string() ?: error("Пустой ответ сервера")
                    val parsed = AppJson.decodeFromString<SyncEventsResponse>(bodyStr)
                    val updated = store.reconcileRemoteState(
                        remoteState = parsed.state,
                        acknowledgedIds = pending.map { it.id },
                    )
                    onStateChanged(updated)
                }
            } else {
                val reqBuilder = Request.Builder().url("$baseUrl/api/state").get()
                if (token.isNotEmpty()) {
                    reqBuilder.header("Authorization", "Bearer $token")
                }

                httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                    if (resp.code == 401) {
                        setStatus(SyncConnectionStatus.AUTH_ERROR, "Неверный токен синхронизации (401).")
                        return@withContext false
                    }
                    if (!resp.isSuccessful) {
                        setStatus(SyncConnectionStatus.ERROR, "Ошибка сервера: HTTP ${resp.code}")
                        return@withContext false
                    }
                    val bodyStr = resp.body?.string() ?: error("Пустой ответ сервера")
                    val remoteState = AppJson.decodeFromString<PublicSyncState>(bodyStr)
                    val updated = store.reconcileRemoteState(remoteState)
                    onStateChanged(updated)
                }
            }

            if (synchronized(lock) { webSocket != null }) {
                setStatus(SyncConnectionStatus.CONNECTED, null)
            }
            true
        } catch (_: Exception) {
            setStatus(SyncConnectionStatus.ERROR, "Нет соединения с сервером — работаем офлайн.")
            false
        } finally {
            syncing = false
        }
    }

    private fun connectWs() {
        if (stopped) return
        val config = store.getLocalConfig()
        val wsUrl = buildWsUrl(config.serverUrl, config.syncToken) ?: return
        val token = config.syncToken.trim()

        setStatus(SyncConnectionStatus.CONNECTING, null)

        val request = Request.Builder().url(wsUrl).build()
        val ws = httpClient.newWebSocket(
            request,
            object : WebSocketListener() {
                override fun onOpen(webSocket: WebSocket, response: Response) {
                    if (synchronized(lock) { this@SyncClient.webSocket !== webSocket }) return
                    reconnectAttempt = 0
                    if (token.isNotEmpty()) {
                        webSocket.send(SyncMutationFactory.encodeWsAuth(token))
                    }
                    startPing(webSocket)
                }

                override fun onMessage(webSocket: WebSocket, text: String) {
                    if (synchronized(lock) { this@SyncClient.webSocket !== webSocket }) return
                    handleWsMessage(webSocket, text)
                }

                override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                    handleWsClosed(webSocket)
                }

                override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                    if (synchronized(lock) { this@SyncClient.webSocket !== webSocket }) return
                    if (statusInfo.status != SyncConnectionStatus.AUTH_ERROR) {
                        setStatus(SyncConnectionStatus.ERROR, "Соединение WebSocket прервано.")
                    }
                    handleWsClosed(webSocket)
                }
            },
        )
        synchronized(lock) {
            webSocket = ws
        }
    }

    private fun handleWsMessage(ws: WebSocket, text: String) {
        val obj = runCatching { AppJson.parseToJsonElement(text).jsonObject }.getOrNull() ?: return
        when (obj["type"]?.jsonPrimitive?.contentOrNull) {
            "auth:ok" -> {
                setStatus(SyncConnectionStatus.CONNECTED, null)
                scope.launch { syncNow() }
            }

            "auth:error" -> {
                val msg = obj["message"]?.jsonPrimitive?.contentOrNull ?: "Ошибка авторизации WebSocket."
                setStatus(SyncConnectionStatus.AUTH_ERROR, msg)
                ws.close(4001, "Unauthorized")
            }

            "state:patch" -> {
                val stateEl = obj["state"] ?: return
                val remoteState = runCatching { AppJson.decodeFromJsonElement<PublicSyncState>(stateEl) }.getOrNull()
                    ?: return
                val appliedIds = obj["appliedIds"]?.jsonArray?.mapNotNull { it.jsonPrimitive.contentOrNull }
                    ?: emptyList()
                val updated = store.reconcileRemoteState(remoteState, appliedIds)
                onStateChanged(updated)
            }

            "session:updated" -> {
                val activeEl = obj["activeSession"]
                val updatedAt = obj["updatedAt"]?.jsonPrimitive?.contentOrNull ?: return
                val activeSession = if (activeEl != null && activeEl !is kotlinx.serialization.json.JsonNull) {
                    runCatching { AppJson.decodeFromJsonElement<ActiveSession>(activeEl) }.getOrNull()
                } else {
                    null
                }
                val current = store.getState()
                val updated = store.reconcileRemoteState(
                    current.copy(activeSession = activeSession, updatedAt = updatedAt),
                )
                onStateChanged(updated)
            }
        }
    }

    private fun handleWsClosed(ws: WebSocket) {
        val shouldReconnect = synchronized(lock) {
            if (webSocket !== ws) {
                false
            } else {
                webSocket = null
                true
            }
        }
        if (!shouldReconnect) return
        pingJob?.cancel()
        pingJob = null
        if (statusInfo.status != SyncConnectionStatus.AUTH_ERROR) {
            setStatus(SyncConnectionStatus.DISCONNECTED, statusInfo.error)
            scheduleReconnect()
        }
    }

    private fun startPing(ws: WebSocket) {
        pingJob?.cancel()
        pingJob = scope.launch {
            while (!stopped && synchronized(lock) { webSocket === ws }) {
                delay(25_000)
                if (synchronized(lock) { webSocket === ws }) {
                    ws.send(SyncMutationFactory.encodeWsPing(System.currentTimeMillis()))
                }
            }
        }
    }

    private fun scheduleReconnect() {
        if (stopped || reconnectJob?.isActive == true) return
        val delayMs = minOf(30_000L, 1500L shl minOf(reconnectAttempt, 5))
        reconnectAttempt += 1
        reconnectJob = scope.launch {
            delay(delayMs)
            if (!stopped) {
                connectWs()
            }
        }
    }

    private fun clearTimers() {
        pingJob?.cancel()
        pingJob = null
        reconnectJob?.cancel()
        reconnectJob = null
    }

    private fun setStatus(status: SyncConnectionStatus, error: String?) {
        val next = SyncStatusInfo(status = status, error = error)
        statusInfo = next
        onStatusChanged(next)
    }

    companion object {
        fun normalizeBaseUrl(rawUrl: String): String? {
            val trimmed = rawUrl.trim().trimEnd('/')
            if (trimmed.isEmpty()) return null
            val parsed = trimmed.toHttpUrlOrNull() ?: return null
            if (parsed.scheme != "http" && parsed.scheme != "https") return null
            return parsed.toString().trimEnd('/')
        }

        fun buildWsUrl(rawUrl: String, token: String): String? {
            val base = normalizeBaseUrl(rawUrl) ?: return null
            val httpUrl = base.toHttpUrlOrNull() ?: return null
            val wsScheme = if (httpUrl.isHttps) "wss" else "ws"
            val builder = httpUrl.newBuilder()
                .scheme(if (httpUrl.isHttps) "https" else "http")
                .encodedPath("/ws")
            val trimmedToken = token.trim()
            if (trimmedToken.isNotEmpty()) {
                builder.setQueryParameter("token", trimmedToken)
            }
            val finalHttp = builder.build().toString()
            return finalHttp.replaceFirst(Regex("^https?://"), "$wsScheme://")
        }
    }
}
