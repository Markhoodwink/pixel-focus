package ru.markkun.pixelfocus.ui.theme

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat

val GlassFontFamily = FontFamily.SansSerif

val GlassTypography = Typography(
    titleLarge = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 20.sp, fontFeatureSettings = "tnum"),
    titleMedium = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, fontFeatureSettings = "tnum"),
    bodyLarge = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 15.sp, fontFeatureSettings = "tnum"),
    bodyMedium = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Normal, fontSize = 14.sp, fontFeatureSettings = "tnum"),
    bodySmall = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Normal, fontSize = 12.sp, fontFeatureSettings = "tnum"),
    labelLarge = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 14.sp, fontFeatureSettings = "tnum"),
)

@Immutable
data class ThemeInfo(
    val id: String,
    val name: String,
    val description: String,
    val swatches: List<Color>,
)

val THEME_CATALOG = listOf(
    ThemeInfo(
        id = "new-year",
        name = "Зимняя",
        description = "Холодная графитовая палитра с красным акцентом",
        swatches = listOf(
            Color(0xFFE63946),
            Color(0xFFF1FAEE),
            Color(0xFFA8DADC),
            Color(0xFF457B9D),
            Color(0xFF1D3557),
        ),
    ),
    ThemeInfo(
        id = "tropical-forest",
        name = "Лесная",
        description = "Тёплая палитра с медно-древесным акцентом",
        swatches = listOf(
            Color(0xFF606C38),
            Color(0xFF283618),
            Color(0xFFFEFAE0),
            Color(0xFFDDA15E),
            Color(0xFFBC6C25),
        ),
    ),
    ThemeInfo(
        id = "midnight-aurora",
        name = "Северное сияние",
        description = "Глубокая ночная палитра с лавандовым и бирюзовым акцентами",
        swatches = listOf(
            Color(0xFF090D1F),
            Color(0xFF7C3AED),
            Color(0xFFA78BFA),
            Color(0xFF2DD4BF),
            Color(0xFFE2F1FF),
        ),
    ),
)

@Immutable
data class GlassColors(
    val themeId: String,
    val isDark: Boolean,
    val bg: Color,
    val bgBar: Color,
    val surface: Color,
    val surfaceRaised: Color,
    val hairline: Color,
    val hairlineStrong: Color,
    val activeBorder: Color,
    val text: Color,
    val textSecondary: Color,
    val textMuted: Color,
    val accent: Color,
    val accentStrong: Color,
    val accentContainer: Color,
    val accentText: Color,
    val secondary: Color,
    val chipActiveBg: Color,
    val chipActiveBorder: Color,
    val chipActiveText: Color,
    val ringTrack: Color,
    val tickMajor: Color,
    val tickMinor: Color,
    val success: Color,
    val warning: Color,
    val danger: Color,
    val overlayScrim: Color,
)

fun resolveGlassColors(themeId: String, colorScheme: String): GlassColors {
    val isDark = colorScheme == "dark"
    return when (themeId) {
        "tropical-forest" -> if (isDark) {
            GlassColors(
                themeId = "tropical-forest",
                isDark = true,
                bg = Color(0xFF151412),
                bgBar = Color(0xFF10100E),
                surface = Color(0xFF1C1B18),
                surfaceRaised = Color(0xFF252420),
                hairline = Color(0x14EFEAE0),
                hairlineStrong = Color(0x26EFEAE0),
                activeBorder = Color(0x57DDA15E),
                text = Color(0xFFEFEAE0),
                textSecondary = Color(0xFFABA497),
                textMuted = Color(0xFF857F73),
                accent = Color(0xFFDDA15E),
                accentStrong = Color(0xFFC98D4A),
                accentContainer = Color(0x26DDA15E),
                accentText = Color(0xFF1C1710),
                secondary = Color(0xFF6EA862),
                chipActiveBg = Color(0x26DDA15E),
                chipActiveBorder = Color(0x6BDDA15E),
                chipActiveText = Color(0xFFF5D7B0),
                ringTrack = Color(0x17EFEAE0),
                tickMajor = Color(0x47EFEAE0),
                tickMinor = Color(0x1AEFEAE0),
                success = Color(0xFF6EA862),
                warning = Color(0xFFDDA15E),
                danger = Color(0xFFD96348),
                overlayScrim = Color(0xBD0A0A09),
            )
        } else {
            GlassColors(
                themeId = "tropical-forest",
                isDark = false,
                bg = Color(0xFFF7F4EE),
                bgBar = Color(0xFFF1EDE4),
                surface = Color(0xFFFDFBF7),
                surfaceRaised = Color(0xFFEEE9DE),
                hairline = Color(0x171F1B16),
                hairlineStrong = Color(0x291F1B16),
                activeBorder = Color(0x5CBC6C25),
                text = Color(0xFF1F1B16),
                textSecondary = Color(0xFF5A5247),
                textMuted = Color(0xFF766E62),
                accent = Color(0xFFBC6C25),
                accentStrong = Color(0xFF9F581C),
                accentContainer = Color(0x1FBC6C25),
                accentText = Color(0xFFFDFBF7),
                secondary = Color(0xFF3D6B2E),
                chipActiveBg = Color(0x1FBC6C25),
                chipActiveBorder = Color(0x66BC6C25),
                chipActiveText = Color(0xFF7C4312),
                ringTrack = Color(0x141F1B16),
                tickMajor = Color(0x471F1B16),
                tickMinor = Color(0x1A1F1B16),
                success = Color(0xFF3D6B2E),
                warning = Color(0xFFA85D17),
                danger = Color(0xFFB53C28),
                overlayScrim = Color(0x8A14110E),
            )
        }

        "midnight-aurora" -> if (isDark) {
            GlassColors(
                themeId = "midnight-aurora",
                isDark = true,
                bg = Color(0xFF0F1118),
                bgBar = Color(0xFF0A0C12),
                surface = Color(0xFF151822),
                surfaceRaised = Color(0xFF1E2230),
                hairline = Color(0x14EEF0F6),
                hairlineStrong = Color(0x26EEF0F6),
                activeBorder = Color(0x57A78BFA),
                text = Color(0xFFEEF0F6),
                textSecondary = Color(0xFF9FA7BA),
                textMuted = Color(0xFF788196),
                accent = Color(0xFFA78BFA),
                accentStrong = Color(0xFF9575F7),
                accentContainer = Color(0x26A78BFA),
                accentText = Color(0xFF0F1118),
                secondary = Color(0xFF2EB89C),
                chipActiveBg = Color(0x26A78BFA),
                chipActiveBorder = Color(0x6BA78BFA),
                chipActiveText = Color(0xFFDDD6FE),
                ringTrack = Color(0x17EEF0F6),
                tickMajor = Color(0x47EEF0F6),
                tickMinor = Color(0x1AEEF0F6),
                success = Color(0xFF2EB89C),
                warning = Color(0xFFE5A042),
                danger = Color(0xFFE8627A),
                overlayScrim = Color(0xC207090E),
            )
        } else {
            GlassColors(
                themeId = "midnight-aurora",
                isDark = false,
                bg = Color(0xFFF5F6FA),
                bgBar = Color(0xFFEFF1F7),
                surface = Color(0xFFFFFFFF),
                surfaceRaised = Color(0xFFEBEDF5),
                hairline = Color(0x17131624),
                hairlineStrong = Color(0x29131624),
                activeBorder = Color(0x5C7C3AED),
                text = Color(0xFF131624),
                textSecondary = Color(0xFF4A5068),
                textMuted = Color(0xFF6B728A),
                accent = Color(0xFF7C3AED),
                accentStrong = Color(0xFF6D28D9),
                accentContainer = Color(0x1C7C3AED),
                accentText = Color(0xFFFFFFFF),
                secondary = Color(0xFF0F766E),
                chipActiveBg = Color(0x1C7C3AED),
                chipActiveBorder = Color(0x617C3AED),
                chipActiveText = Color(0xFF5B21B6),
                ringTrack = Color(0x14131624),
                tickMajor = Color(0x47131624),
                tickMinor = Color(0x1A131624),
                success = Color(0xFF0F766E),
                warning = Color(0xFFB45309),
                danger = Color(0xFFDC2626),
                overlayScrim = Color(0x8F0D101A),
            )
        }

        else -> if (isDark) {
            GlassColors(
                themeId = "new-year",
                isDark = true,
                bg = Color(0xFF13161B),
                bgBar = Color(0xFF0E1014),
                surface = Color(0xFF181C22),
                surfaceRaised = Color(0xFF21262E),
                hairline = Color(0x14EDF0F5),
                hairlineStrong = Color(0x26EDF0F5),
                activeBorder = Color(0x57E63946),
                text = Color(0xFFEDF0F5),
                textSecondary = Color(0xFFA3ACB9),
                textMuted = Color(0xFF7D8796),
                accent = Color(0xFFE63946),
                accentStrong = Color(0xFFD12C39),
                accentContainer = Color(0x26E63946),
                accentText = Color(0xFFFFFFFF),
                secondary = Color(0xFF7CA8C4),
                chipActiveBg = Color(0x26E63946),
                chipActiveBorder = Color(0x6BE63946),
                chipActiveText = Color(0xFFFDA4AF),
                ringTrack = Color(0x17EDF0F5),
                tickMajor = Color(0x47EDF0F5),
                tickMinor = Color(0x1AEDF0F5),
                success = Color(0xFF3EB47F),
                warning = Color(0xFFE59B49),
                danger = Color(0xFFE63946),
                overlayScrim = Color(0xBD090B0F),
            )
        } else {
            GlassColors(
                themeId = "new-year",
                isDark = false,
                bg = Color(0xFFF7F8FA),
                bgBar = Color(0xFFF1F3F6),
                surface = Color(0xFFFFFFFF),
                surfaceRaised = Color(0xFFEEF1F5),
                hairline = Color(0x17141923),
                hairlineStrong = Color(0x29141923),
                activeBorder = Color(0x5CE63946),
                text = Color(0xFF141923),
                textSecondary = Color(0xFF4A5568),
                textMuted = Color(0xFF6B7688),
                accent = Color(0xFFE63946),
                accentStrong = Color(0xFFC82836),
                accentContainer = Color(0x1AE63946),
                accentText = Color(0xFFFFFFFF),
                secondary = Color(0xFF457B9D),
                chipActiveBg = Color(0x1AE63946),
                chipActiveBorder = Color(0x61E63946),
                chipActiveText = Color(0xFF9E1C27),
                ringTrack = Color(0x14141923),
                tickMajor = Color(0x47141923),
                tickMinor = Color(0x1A141923),
                success = Color(0xFF15803D),
                warning = Color(0xFFB45309),
                danger = Color(0xFFDC2626),
                overlayScrim = Color(0x8F0F141E),
            )
        }
    }
}

val LocalGlassColors = staticCompositionLocalOf { resolveGlassColors("new-year", "light") }

object GlassTheme {
    val colors: GlassColors
        @Composable get() = LocalGlassColors.current
}

@Composable
fun PixelFocusTheme(
    themeId: String,
    colorScheme: String,
    content: @Composable () -> Unit,
) {
    val glassColors = resolveGlassColors(themeId, colorScheme)
    val m3Scheme = if (glassColors.isDark) {
        darkColorScheme(
            primary = glassColors.accent,
            onPrimary = glassColors.accentText,
            secondary = glassColors.secondary,
            onSecondary = glassColors.text,
            background = glassColors.bg,
            onBackground = glassColors.text,
            surface = glassColors.surface,
            onSurface = glassColors.text,
            error = glassColors.danger,
        )
    } else {
        lightColorScheme(
            primary = glassColors.accent,
            onPrimary = glassColors.accentText,
            secondary = glassColors.secondary,
            onSecondary = glassColors.text,
            background = glassColors.bg,
            onBackground = glassColors.text,
            surface = glassColors.surface,
            onSurface = glassColors.text,
            error = glassColors.danger,
        )
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                val controller = WindowCompat.getInsetsController(window, view)
                controller.isAppearanceLightStatusBars = !glassColors.isDark
                controller.isAppearanceLightNavigationBars = !glassColors.isDark
            }
        }
    }

    CompositionLocalProvider(LocalGlassColors provides glassColors) {
        MaterialTheme(
            colorScheme = m3Scheme,
            typography = GlassTypography,
            content = content,
        )
    }
}
