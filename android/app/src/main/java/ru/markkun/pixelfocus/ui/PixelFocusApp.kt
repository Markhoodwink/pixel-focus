package ru.markkun.pixelfocus.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import ru.markkun.pixelfocus.data.DailyWrapUpHelpers
import ru.markkun.pixelfocus.data.StudyCycles
import ru.markkun.pixelfocus.data.SyncConnectionStatus
import ru.markkun.pixelfocus.ui.components.DailyWrapUpDialog
import ru.markkun.pixelfocus.ui.components.FocusIcon
import ru.markkun.pixelfocus.ui.components.GlassAmbientBackdrop
import ru.markkun.pixelfocus.ui.components.GlassButton
import ru.markkun.pixelfocus.ui.components.GlassButtonVariant
import ru.markkun.pixelfocus.ui.components.SunMoonIcon
import ru.markkun.pixelfocus.ui.screens.FocusScreen
import ru.markkun.pixelfocus.ui.screens.ModeEditorDialog
import ru.markkun.pixelfocus.ui.screens.ModesScreen
import ru.markkun.pixelfocus.ui.screens.ResolveQueueScreen
import ru.markkun.pixelfocus.ui.screens.SettingsScreen
import ru.markkun.pixelfocus.ui.screens.StatsScreen
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors
import ru.markkun.pixelfocus.ui.theme.PixelFocusTheme

private data class NavTab(
    val route: String,
    val label: String,
    val iconId: String,
)

private val NAV_TABS = listOf(
    NavTab("focus", "Фокус", "target"),
    NavTab("resolve", "Повтор", "repeat"),
    NavTab("stats", "Статистика", "stats"),
    NavTab("modes", "Режимы", "book"),
    NavTab("settings", "Настройки", "settings"),
)

@Composable
fun PixelFocusApp(
    viewModel: MainViewModel = viewModel(),
    requestedWrapUpDateKey: String? = null,
    onConsumeWrapUpRequest: () -> Unit = {},
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val installedApps by viewModel.installedApps.collectAsStateWithLifecycle()
    val updateStatus by viewModel.updateStatus.collectAsStateWithLifecycle()
    val screenTimeReport by viewModel.screenTimeReport.collectAsStateWithLifecycle()
    val settings = uiState.syncState.settings
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route ?: "focus"
    var showQuickCreateMode by remember { mutableStateOf(false) }
    var wrapUpDateKey by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(requestedWrapUpDateKey) {
        if (!requestedWrapUpDateKey.isNullOrBlank()) {
            wrapUpDateKey = requestedWrapUpDateKey
            onConsumeWrapUpRequest()
        }
    }

    val wrapUpStatus = DailyWrapUpHelpers.getStatus(uiState.syncState.dailyWrapUps)

    val isFocusing = StudyCycles.isFocusShieldActive(uiState.syncState.activeSession)
    val resolvePendingCount = uiState.syncState.resolveQueue.count { it.status == "pending" }

    PixelFocusTheme(
        themeId = settings.themeId,
        colorScheme = settings.colorScheme,
    ) {
        val g = LocalGlassColors.current
        Box(modifier = Modifier.fillMaxSize()) {
            GlassAmbientBackdrop(isSessionActive = isFocusing)

            Scaffold(
                containerColor = Color.Transparent,
                topBar = {
                    val shortLabel = when (uiState.syncStatus.status) {
                        SyncConnectionStatus.CONNECTED -> "Live"
                        SyncConnectionStatus.CONNECTING -> "Связь"
                        SyncConnectionStatus.AUTH_ERROR -> "Токен"
                        SyncConnectionStatus.ERROR -> "Офлайн"
                        SyncConnectionStatus.DISCONNECTED -> "Офлайн"
                    }
                    val dotColor = when (uiState.syncStatus.status) {
                        SyncConnectionStatus.CONNECTED -> g.success
                        SyncConnectionStatus.CONNECTING -> g.warning
                        SyncConnectionStatus.AUTH_ERROR -> g.danger
                        SyncConnectionStatus.ERROR -> g.warning
                        SyncConnectionStatus.DISCONNECTED -> g.textMuted
                    }
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(g.bgBar)
                            .statusBarsPadding(),
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .clip(CircleShape)
                                        .background(g.accent),
                                )
                                Text(
                                    text = "PixelFocus",
                                    color = g.text,
                                    fontFamily = GlassFontFamily,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 15.sp,
                                )
                            }
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(6.dp)
                                            .clip(CircleShape)
                                            .background(dotColor),
                                    )
                                    Text(
                                        text = shortLabel,
                                        color = if (uiState.syncStatus.status == SyncConnectionStatus.CONNECTED) g.textSecondary else dotColor,
                                        fontFamily = GlassFontFamily,
                                        fontWeight = FontWeight.Medium,
                                        fontSize = 12.sp,
                                        maxLines = 1,
                                    )
                                }
                                GlassButton(
                                    onClick = { viewModel.toggleColorScheme() },
                                    variant = GlassButtonVariant.NEUTRAL,
                                    minHeight = 36.dp,
                                ) {
                                    SunMoonIcon(isDark = g.isDark, sizeDp = 16.dp)
                                }
                            }
                        }
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(1.dp)
                                .background(g.hairline),
                        )
                    }
                },
                bottomBar = {
                    val itemShape = remember { RoundedCornerShape(10.dp) }
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(g.bgBar)
                            .navigationBarsPadding(),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(1.dp)
                                .background(g.hairline),
                        )
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 8.dp, vertical = 6.dp),
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            for (tab in NAV_TABS) {
                                val selected = currentRoute == tab.route
                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .defaultMinSize(minHeight = 48.dp)
                                        .clip(itemShape)
                                        .background(
                                            if (selected) g.surfaceRaised else Color.Transparent,
                                            itemShape,
                                        )
                                        .then(
                                            if (selected) {
                                                Modifier.border(1.dp, g.hairline, itemShape)
                                            } else {
                                                Modifier
                                            },
                                        )
                                        .clickable {
                                            if (currentRoute != tab.route) {
                                                navController.navigate(tab.route) {
                                                    popUpTo(navController.graph.startDestinationId) {
                                                        saveState = true
                                                    }
                                                    launchSingleTop = true
                                                    restoreState = true
                                                }
                                            }
                                        }
                                        .padding(vertical = 6.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center,
                                ) {
                                    FocusIcon(
                                        id = tab.iconId,
                                        sizeDp = 18.dp,
                                        tint = if (selected) g.accent else g.textMuted,
                                    )
                                    Spacer(Modifier.height(3.dp))
                                    Text(
                                        text = if (tab.route == "resolve" && resolvePendingCount > 0) {
                                            "${tab.label} ($resolvePendingCount)"
                                        } else {
                                            tab.label
                                        },
                                        color = if (selected) g.text else g.textMuted,
                                        fontFamily = GlassFontFamily,
                                        fontWeight = FontWeight.Medium,
                                        fontSize = 11.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                },
            ) { innerPadding ->
                NavHost(
                    navController = navController,
                    startDestination = "focus",
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                ) {
                    composable("focus") {
                        FocusScreen(
                            uiState = uiState,
                            onStartSession = viewModel::startSession,
                            onPauseSession = viewModel::pauseSession,
                            onResumeSession = viewModel::resumeSession,
                            onCompleteFocusPhase = viewModel::completeFocusPhase,
                            onExtendFocus = viewModel::extendFocus,
                            onFinishFocusToBreak = { viewModel.finishFocusToBreak() },
                            onStartBreak = viewModel::startBreak,
                            onStartStandaloneBreak = viewModel::startStandaloneBreak,
                            onFinishStandaloneBreak = viewModel::finishStandaloneBreak,
                            onExtendBreak = viewModel::extendBreak,
                            onStartNextRound = viewModel::startNextRound,
                            onFinishEarly = viewModel::finishSessionEarly,
                            onFinishWithReview = viewModel::finishSessionWithReview,
                            onCancelSession = viewModel::cancelSession,
                            onOpenCreateMode = { showQuickCreateMode = true },
                            onOpenDailyWrapUp = { wrapUpDateKey = wrapUpStatus.todayKey },
                            onSelectAmbientSound = viewModel::setAmbientSound,
                            onChangeAmbientVolume = viewModel::setAmbientVolume,
                            onImportCustomSound = viewModel::importCustomSound,
                            onGoToStats = {
                                navController.navigate("stats") {
                                    popUpTo(navController.graph.startDestinationId) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                        )
                    }
                    composable("resolve") {
                        ResolveQueueScreen(
                            uiState = uiState,
                            onAddManual = viewModel::addResolveQueueItem,
                            onAttempt = { itemId, result, delayDays ->
                                viewModel.attemptResolveQueueItem(itemId, result, delayDays)
                            },
                            onDelete = viewModel::deleteResolveQueueItem,
                        )
                    }
                    composable("stats") {
                        StatsScreen(
                            uiState = uiState,
                            screenTimeReport = screenTimeReport,
                            onRefreshScreenTime = viewModel::refreshScreenTime,
                            onAddPackageToShield = viewModel::addBlockedPackage,
                            onUpdateSessionReview = viewModel::updateSessionReview,
                            onMarkExportTimestamp = viewModel::markExportTimestamp,
                            onOpenDailyWrapUp = { dateKey -> wrapUpDateKey = dateKey },
                        )
                    }
                    composable("modes") {
                        ModesScreen(
                            uiState = uiState,
                            onCreateMode = { n, i, k, m, p, c, w, s, pp -> viewModel.createMode(n, i, k, m, p, c, w, s, pp) },
                            onUpdateMode = viewModel::updateMode,
                            onAddPhysicsTemplates = { viewModel.addMissingPhysicsTemplates() },
                            onDeleteMode = viewModel::deleteMode,
                        )
                    }
                    composable("settings") {
                        SettingsScreen(
                            uiState = uiState,
                            installedApps = installedApps,
                            updateStatus = updateStatus,
                            onSelectTheme = viewModel::setTheme,
                            onToggleColorScheme = viewModel::toggleColorScheme,
                            onSetDailyGoalMinutes = viewModel::setDailyGoalMinutes,
                            onSetWeekendGoalMin = viewModel::setWeekendGoalMin,
                            onSetDailyFatigueMinutes = viewModel::setDailyFatigueMinutes,
                            onSetCustomBreakIdeas = viewModel::setCustomBreakIdeas,
                            onSetDailyWrapUpEnabled = viewModel::setDailyWrapUpEnabled,
                            onSetDailyWrapUpTime = viewModel::setDailyWrapUpTime,
                            onSelectAmbientSound = viewModel::setAmbientSound,
                            onChangeAmbientVolume = viewModel::setAmbientVolume,
                            onImportCustomSound = viewModel::importCustomSound,
                            onRenameCustomSound = viewModel::renameCustomSound,
                            onDeleteCustomSound = viewModel::deleteCustomSound,
                            onSetAntiDistraction = viewModel::setAntiDistractionEnabled,
                            onSetSnoozeMinutes = viewModel::setSnoozeMinutes,
                            onSetShieldStartGraceSec = viewModel::setShieldStartGraceSec,
                            onSetMessengerSnoozeLimitPerBlock = viewModel::setMessengerSnoozeLimitPerBlock,
                            onToggleBlockedPackage = viewModel::toggleBlockedPackage,
                            onSaveSync = viewModel::saveSyncCredentials,
                            onVerifyAndSync = viewModel::verifyAndSync,
                            onCheckForAppUpdates = viewModel::checkForAppUpdates,
                        )
                    }
                }
            }
        }

        if (showQuickCreateMode) {
            ModeEditorDialog(
                title = "Создать режим",
                initialMode = null,
                onDismiss = { showQuickCreateMode = false },
                onSave = { name, icon, kind, mins, proto, customCycle, workType, subkind, perProblem ->
                    viewModel.createMode(name, icon, kind, mins, proto, customCycle, workType, subkind, perProblem)
                    showQuickCreateMode = false
                },
            )
        }

        val activeWrapUpDate = wrapUpDateKey
        if (activeWrapUpDate != null) {
            DailyWrapUpDialog(
                initialDateKey = activeWrapUpDate,
                modes = uiState.syncState.modes,
                sessions = uiState.syncState.sessions,
                dailyWrapUps = uiState.syncState.dailyWrapUps,
                onDismiss = { wrapUpDateKey = null },
                onSave = viewModel::upsertDailyWrapUp,
            )
        }
    }
}
