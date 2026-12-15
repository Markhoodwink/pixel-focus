package ru.markkun.pixelfocus.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import ru.markkun.pixelfocus.data.SyncConnectionStatus
import ru.markkun.pixelfocus.ui.components.PixelBadge
import ru.markkun.pixelfocus.ui.components.PixelBadgeTone
import ru.markkun.pixelfocus.ui.components.PixelButton
import ru.markkun.pixelfocus.ui.components.PixelButtonVariant
import ru.markkun.pixelfocus.ui.components.PixelIcon
import ru.markkun.pixelfocus.ui.components.SunMoonPixelIcon
import ru.markkun.pixelfocus.ui.screens.FocusScreen
import ru.markkun.pixelfocus.ui.screens.ModeEditorDialog
import ru.markkun.pixelfocus.ui.screens.ModesScreen
import ru.markkun.pixelfocus.ui.screens.SettingsScreen
import ru.markkun.pixelfocus.ui.screens.StatsScreen
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelFocusTheme
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily
import ru.markkun.pixelfocus.ui.theme.PressStartFontFamily

private data class NavTab(
    val route: String,
    val label: String,
    val iconId: String,
)

private val NAV_TABS = listOf(
    NavTab("focus", "Фокус", "target"),
    NavTab("stats", "Статистика", "stats"),
    NavTab("modes", "Режимы", "book"),
    NavTab("settings", "Настройки", "settings"),
)

@Composable
fun PixelFocusApp(viewModel: MainViewModel = viewModel()) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val settings = uiState.syncState.settings
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route ?: "focus"
    var showQuickCreateMode by remember { mutableStateOf(false) }

    PixelFocusTheme(
        themeId = settings.themeId,
        colorScheme = settings.colorScheme,
    ) {
        val c = LocalPixelColors.current
        Scaffold(
            containerColor = c.bg,
            topBar = {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(c.headerBg)
                        .statusBarsPadding()
                        .border(2.dp, c.border)
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "PixelFocus",
                        color = c.text,
                        fontFamily = PressStartFontFamily,
                        fontSize = 14.sp,
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val badgeTone = when (uiState.syncStatus.status) {
                            SyncConnectionStatus.CONNECTED -> PixelBadgeTone.SUCCESS
                            SyncConnectionStatus.CONNECTING -> PixelBadgeTone.WARNING
                            SyncConnectionStatus.AUTH_ERROR -> PixelBadgeTone.ACCENT
                            SyncConnectionStatus.ERROR -> PixelBadgeTone.WARNING
                            SyncConnectionStatus.DISCONNECTED -> PixelBadgeTone.NEUTRAL
                        }
                        val shortLabel = when (uiState.syncStatus.status) {
                            SyncConnectionStatus.CONNECTED -> "Live"
                            SyncConnectionStatus.CONNECTING -> "Связь..."
                            SyncConnectionStatus.AUTH_ERROR -> "Токен!"
                            SyncConnectionStatus.ERROR -> "Офлайн"
                            SyncConnectionStatus.DISCONNECTED -> "Офлайн"
                        }
                        PixelBadge(text = shortLabel, tone = badgeTone)

                        PixelButton(
                            onClick = { viewModel.toggleColorScheme() },
                            variant = PixelButtonVariant.NEUTRAL,
                        ) {
                            SunMoonPixelIcon(isDark = c.isDark, sizeDp = 16.dp)
                        }
                    }
                }
            },
            bottomBar = {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(c.surface)
                        .navigationBarsPadding()
                        .border(2.dp, c.border),
                ) {
                    for (tab in NAV_TABS) {
                        val selected = currentRoute == tab.route
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .defaultMinSize(minHeight = 56.dp)
                                .background(if (selected) c.headerBg else c.surface)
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
                                .padding(vertical = 8.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center,
                        ) {
                            PixelIcon(
                                id = tab.iconId,
                                sizeDp = 18.dp,
                                tint = if (selected) c.accent else c.text,
                            )
                            Spacer(Modifier.height(3.dp))
                            Text(
                                text = tab.label,
                                color = if (selected) c.accent else c.text,
                                fontFamily = PixelifyFontFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                            )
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
                        onFinishEarly = viewModel::finishSessionEarly,
                        onCancelSession = viewModel::cancelSession,
                        onOpenCreateMode = { showQuickCreateMode = true },
                        onRenameMascot = viewModel::renameMascot,
                        onCustomizeMascot = viewModel::customizeMascot,
                        onFeedMascot = viewModel::feedMascot,
                        onGoToStats = {
                            navController.navigate("stats") {
                                popUpTo(navController.graph.startDestinationId) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                    )
                }
                composable("stats") {
                    StatsScreen(uiState = uiState)
                }
                composable("modes") {
                    ModesScreen(
                        uiState = uiState,
                        onCreateMode = { n, i, k, m -> viewModel.createMode(n, i, k, m) },
                        onUpdateMode = viewModel::updateMode,
                        onDeleteMode = viewModel::deleteMode,
                    )
                }
                composable("settings") {
                    SettingsScreen(
                        uiState = uiState,
                        onSelectTheme = viewModel::setTheme,
                        onToggleColorScheme = viewModel::toggleColorScheme,
                        onSetAntiDistraction = viewModel::setAntiDistractionEnabled,
                        onSetSnoozeMinutes = viewModel::setSnoozeMinutes,
                        onToggleBlockedPackage = viewModel::toggleBlockedPackage,
                        onSaveSync = viewModel::saveSyncCredentials,
                        onVerifyAndSync = viewModel::verifyAndSync,
                    )
                }
            }
        }

        if (showQuickCreateMode) {
            ModeEditorDialog(
                title = "Создать режим",
                initialMode = null,
                onDismiss = { showQuickCreateMode = false },
                onSave = { name, icon, kind, mins ->
                    viewModel.createMode(name, icon, kind, mins)
                    showQuickCreateMode = false
                },
            )
        }
    }
}
