package ru.markkun.pixelfocus.data

import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.util.UUID
import kotlinx.serialization.encodeToString

class LocalJsonStore(private val baseDir: File) {
    private val lock = Any()
    private val stateFile = File(baseDir, "state.json")
    private val pendingFile = File(baseDir, "pending_mutations.json")
    private val configFile = File(baseDir, "local_config.json")

    private var state: SyncState
    private var pendingMutations: List<SyncMutation>
    private var localConfig: LocalAndroidConfig

    init {
        baseDir.mkdirs()
        state = loadState()
        pendingMutations = loadPending()
        localConfig = loadConfig()
    }

    private fun loadState(): SyncState {
        if (!stateFile.exists()) return createInitialSyncState()
        return runCatching {
            AppJson.decodeFromString<SyncState>(stateFile.readText(Charsets.UTF_8))
        }.getOrElse {
            createInitialSyncState()
        }
    }

    private fun loadPending(): List<SyncMutation> {
        if (!pendingFile.exists()) return emptyList()
        return runCatching {
            AppJson.decodeFromString<List<SyncMutation>>(pendingFile.readText(Charsets.UTF_8))
                .filterNot { it.type.startsWith("mascot:") }
        }.getOrElse {
            emptyList()
        }
    }

    private fun loadConfig(): LocalAndroidConfig {
        val fallback = LocalAndroidConfig(clientId = "android-${UUID.randomUUID()}")
        if (!configFile.exists()) {
            writeAtomic(configFile, AppJson.encodeToString(fallback))
            return fallback
        }
        return runCatching {
            val loaded = AppJson.decodeFromString<LocalAndroidConfig>(configFile.readText(Charsets.UTF_8))
            if (loaded.clientId.isBlank()) loaded.copy(clientId = fallback.clientId) else loaded
        }.getOrElse {
            fallback
        }
    }

    private fun writeAtomic(target: File, content: String) {
        baseDir.mkdirs()
        val tmp = File(baseDir, "${target.name}.${UUID.randomUUID()}.tmp")
        tmp.writeText(content, Charsets.UTF_8)
        runCatching {
            Files.move(
                tmp.toPath(),
                target.toPath(),
                StandardCopyOption.REPLACE_EXISTING,
                StandardCopyOption.ATOMIC_MOVE,
            )
        }.onFailure {
            if (target.exists()) target.delete()
            tmp.renameTo(target)
        }
    }

    private fun persistStateAndPending() {
        writeAtomic(stateFile, AppJson.encodeToString(state))
        writeAtomic(pendingFile, AppJson.encodeToString(pendingMutations))
    }

    fun getState(): PublicSyncState = synchronized(lock) { state.toPublicSyncState() }

    fun getLocalConfig(): LocalAndroidConfig = synchronized(lock) { localConfig }

    fun getPendingMutations(): List<SyncMutation> = synchronized(lock) { pendingMutations.toList() }

    fun getPendingCount(): Int = synchronized(lock) { pendingMutations.size }

    fun enqueueAndApplyMutation(mutation: SyncMutation): PublicSyncState = synchronized(lock) {
        val (nextState, applied) = StateReducer.applyMutation(state, mutation)
        state = nextState
        if (applied && pendingMutations.none { it.id == mutation.id }) {
            pendingMutations = pendingMutations + mutation
        }
        persistStateAndPending()
        state.toPublicSyncState()
    }

    fun reconcileRemoteState(
        remoteState: PublicSyncState,
        acknowledgedIds: List<String> = emptyList(),
    ): PublicSyncState = synchronized(lock) {
        val (reconciled, remainingPending) = StateReducer.reconcileRemoteState(
            currentState = state,
            pendingMutations = pendingMutations,
            remoteState = remoteState,
            acknowledgedIds = acknowledgedIds,
        )
        state = reconciled
        pendingMutations = remainingPending
        persistStateAndPending()
        state.toPublicSyncState()
    }

    fun updateLocalConfig(transform: (LocalAndroidConfig) -> LocalAndroidConfig): LocalAndroidConfig =
        synchronized(lock) {
            localConfig = transform(localConfig)
            writeAtomic(configFile, AppJson.encodeToString(localConfig))
            localConfig
        }
}
