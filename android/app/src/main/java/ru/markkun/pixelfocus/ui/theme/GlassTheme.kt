package ru.markkun.pixelfocus.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val GlassFontFamily = FontFamily.SansSerif

val GlassTypography = Typography(
    titleLarge = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Bold, fontSize = 20.sp, fontFeatureSettings = "tnum"),
    titleMedium = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 17.sp, fontFeatureSettings = "tnum"),
    bodyLarge = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Medium, fontSize = 15.sp, fontFeatureSettings = "tnum"),
    bodyMedium = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Normal, fontSize = 14.sp, fontFeatureSettings = "tnum"),
    bodySmall = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.Normal, fontSize = 12.sp, fontFeatureSettings = "tnum"),
    labelLarge = TextStyle(fontFamily = GlassFontFamily, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, fontFeatureSettings = "tnum"),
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
        description = "Зимняя палитра с насыщенным красным акцентом и морозным синим",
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
        description = "Тёплая лесная палитра с оливковыми и медно-древесными акцентами",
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
        description = "Арктическая палитра с фиолетовым сиянием и бирюзовыми акцентами",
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
    val bgTop: Color,
    val bgBottom: Color,
    val orb1: Color,
    val orb2: Color,
    val orb3: Color,
    val panelTop: Color,
    val panelBottom: Color,
    val panelActiveTop: Color,
    val panelActiveBottom: Color,
    val borderTop: Color,
    val borderBottom: Color,
    val activeBorder: Color,
    val insetBg: Color,
    val text: Color,
    val textMuted: Color,
    val accent: Color,
    val accentStrong: Color,
    val accentContainer: Color,
    val accentText: Color,
    val secondary: Color,
    val ringStart: Color,
    val ringEnd: Color,
    val ringTrack: Color,
    val ringInnerTop: Color,
    val ringInnerBottom: Color,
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
                bgTop = Color(0xFF1A240F),
                bgBottom = Color(0xFF161F0D),
                orb1 = Color(0x7A606C38),
                orb2 = Color(0x8A283618),
                orb3 = Color(0x3ADDA15E),
                panelTop = Color(0xCC283618),
                panelBottom = Color(0xA61E2912),
                panelActiveTop = Color(0xDB34461F),
                panelActiveBottom = Color(0xB3243115),
                borderTop = Color(0x36DDA15E),
                borderBottom = Color(0x1CFEFAE0),
                activeBorder = Color(0x7ADDA15E),
                insetBg = Color(0x14FEFAE0),
                text = Color(0xFFFEFAE0),
                textMuted = Color(0xFFE2B980),
                accent = Color(0xFFDDA15E),
                accentStrong = Color(0xFFBC6C25),
                accentContainer = Color(0x2EDDA15E),
                accentText = Color(0xFF283618),
                secondary = Color(0xFF606C38),
                ringStart = Color(0xFFDDA15E),
                ringEnd = Color(0xFFBC6C25),
                ringTrack = Color(0x1FFEFAE0),
                ringInnerTop = Color(0xDB34461F),
                ringInnerBottom = Color(0xF019220F),
                success = Color(0xFF8AB152),
                warning = Color(0xFFDDA15E),
                danger = Color(0xFFD95D39),
                overlayScrim = Color(0xC7141C0B),
            )
        } else {
            GlassColors(
                themeId = "tropical-forest",
                isDark = false,
                bgTop = Color(0xFFFEFAE0),
                bgBottom = Color(0xFFF3EBD0),
                orb1 = Color(0x47606C38),
                orb2 = Color(0x52DDA15E),
                orb3 = Color(0x33BC6C25),
                panelTop = Color(0xEBFFFDF4),
                panelBottom = Color(0xC7F8F0D6),
                panelActiveTop = Color(0xF5FFFDF6),
                panelActiveBottom = Color(0xD9F6E5C6),
                borderTop = Color(0xF5FFFFFF),
                borderBottom = Color(0x26283618),
                activeBorder = Color(0x80BC6C25),
                insetBg = Color(0x99FFFFFF),
                text = Color(0xFF283618),
                textMuted = Color(0xFF4D5D2B),
                accent = Color(0xFFBC6C25),
                accentStrong = Color(0xFF9E571B),
                accentContainer = Color(0x22BC6C25),
                accentText = Color(0xFFFEFAE0),
                secondary = Color(0xFF606C38),
                ringStart = Color(0xFFBC6C25),
                ringEnd = Color(0xFF606C38),
                ringTrack = Color(0x1A283618),
                ringInnerTop = Color(0xF5FFFEF9),
                ringInnerBottom = Color(0xE8F3EBD0),
                success = Color(0xFF4E6B2B),
                warning = Color(0xFFBC6C25),
                danger = Color(0xFFA63A24),
                overlayScrim = Color(0xBFEFE8CD),
            )
        }

        "midnight-aurora" -> if (isDark) {
            GlassColors(
                themeId = "midnight-aurora",
                isDark = true,
                bgTop = Color(0xFF060919),
                bgBottom = Color(0xFF111636),
                orb1 = Color(0x472DD4BF),
                orb2 = Color(0x5CA78BFA),
                orb3 = Color(0x387C3AED),
                panelTop = Color(0xCC161F46),
                panelBottom = Color(0x9E0F1636),
                panelActiveTop = Color(0xD8212759),
                panelActiveBottom = Color(0xAD151B42),
                borderTop = Color(0x3DA78BFA),
                borderBottom = Color(0x262DD4BF),
                activeBorder = Color(0x8CA78BFA),
                insetBg = Color(0x17E2F1FF),
                text = Color(0xFFE2F1FF),
                textMuted = Color(0xFF9DB4D8),
                accent = Color(0xFFA78BFA),
                accentStrong = Color(0xFF2DD4BF),
                accentContainer = Color(0x2EA78BFA),
                accentText = Color(0xFF090D1F),
                secondary = Color(0xFF2DD4BF),
                ringStart = Color(0xFFA78BFA),
                ringEnd = Color(0xFF2DD4BF),
                ringTrack = Color(0x1CE2F1FF),
                ringInnerTop = Color(0xD91C2656),
                ringInnerBottom = Color(0xF0090D1F),
                success = Color(0xFF2DD4BF),
                warning = Color(0xFFF59E0B),
                danger = Color(0xFFFB7185),
                overlayScrim = Color(0xC7060919),
            )
        } else {
            GlassColors(
                themeId = "midnight-aurora",
                isDark = false,
                bgTop = Color(0xFFE9F2FF),
                bgBottom = Color(0xFFF1ECFF),
                orb1 = Color(0x615EEAD4),
                orb2 = Color(0x7AC4B5FD),
                orb3 = Color(0x367C3AED),
                panelTop = Color(0xE8FFFFFF),
                panelBottom = Color(0xC2EEF5FF),
                panelActiveTop = Color(0xF2F5F3FF),
                panelActiveBottom = Color(0xD4EDE9FE),
                borderTop = Color(0xF5FFFFFF),
                borderBottom = Color(0x201E2952),
                activeBorder = Color(0x7A7C3AED),
                insetBg = Color(0x9CFFFFFF),
                text = Color(0xFF0F172A),
                textMuted = Color(0xFF3B4A73),
                accent = Color(0xFF7C3AED),
                accentStrong = Color(0xFF0D9488),
                accentContainer = Color(0x227C3AED),
                accentText = Color(0xFFF8FBFF),
                secondary = Color(0xFF0D9488),
                ringStart = Color(0xFF7C3AED),
                ringEnd = Color(0xFF0D9488),
                ringTrack = Color(0x180F172A),
                ringInnerTop = Color(0xF5FFFFFF),
                ringInnerBottom = Color(0xE8ECF4FF),
                success = Color(0xFF0D9488),
                warning = Color(0xFFD97706),
                danger = Color(0xFFE11D48),
                overlayScrim = Color(0xB8E6EEFA),
            )
        }

        else -> if (isDark) {
            // Зимняя (new-year) Dark: Punch Red #e63946 + Frosted Blue #a8dadc + Cerulean #457b9d + Oxford Navy #1d3557
            GlassColors(
                themeId = "new-year",
                isDark = true,
                bgTop = Color(0xFF162944),
                bgBottom = Color(0xFF12233B),
                orb1 = Color(0x99457B9D),
                orb2 = Color(0x4DA8DADC),
                orb3 = Color(0x33E63946),
                panelTop = Color(0xCC223D63),
                panelBottom = Color(0xA61A3151),
                panelActiveTop = Color(0xD92B4A74),
                panelActiveBottom = Color(0xB31D3557),
                borderTop = Color(0x36A8DADC),
                borderBottom = Color(0x1AF1FAEE),
                activeBorder = Color(0x7AE63946),
                insetBg = Color(0x14F1FAEE),
                text = Color(0xFFF1FAEE),
                textMuted = Color(0xFFB5DCE0),
                accent = Color(0xFFE63946),
                accentStrong = Color(0xFFC82836),
                accentContainer = Color(0x2EE63946),
                accentText = Color(0xFFF1FAEE),
                secondary = Color(0xFFA8DADC),
                ringStart = Color(0xFFE63946),
                ringEnd = Color(0xFFA8DADC),
                ringTrack = Color(0x1CF1FAEE),
                ringInnerTop = Color(0xD9284975),
                ringInnerBottom = Color(0xF013253E),
                success = Color(0xFF52B788),
                warning = Color(0xFFF4A261),
                danger = Color(0xFFE63946),
                overlayScrim = Color(0xC70E1C30),
            )
        } else {
            // Зимняя (new-year) Light: Punch Red #e63946 + Honeydew #f1faee + Frosted Blue #a8dadc + Cerulean #457b9d + Oxford Navy #1d3557
            GlassColors(
                themeId = "new-year",
                isDark = false,
                bgTop = Color(0xFFF1FAEE),
                bgBottom = Color(0xFFE3F2F3),
                orb1 = Color(0x94A8DADC),
                orb2 = Color(0x47457B9D),
                orb3 = Color(0x28E63946),
                panelTop = Color(0xEBFFFFFF),
                panelBottom = Color(0xC2F1FAEE),
                panelActiveTop = Color(0xF5FFFFFF),
                panelActiveBottom = Color(0xD4FDEBED),
                borderTop = Color(0xF5FFFFFF),
                borderBottom = Color(0x241D3557),
                activeBorder = Color(0x7AE63946),
                insetBg = Color(0x99FFFFFF),
                text = Color(0xFF1D3557),
                textMuted = Color(0xFF3B5C80),
                accent = Color(0xFFE63946),
                accentStrong = Color(0xFFC82836),
                accentContainer = Color(0x24E63946),
                accentText = Color(0xFFF1FAEE),
                secondary = Color(0xFF457B9D),
                ringStart = Color(0xFFE63946),
                ringEnd = Color(0xFF457B9D),
                ringTrack = Color(0x1A1D3557),
                ringInnerTop = Color(0xF5FFFFFF),
                ringInnerBottom = Color(0xE8E8F4F2),
                success = Color(0xFF2A7F62),
                warning = Color(0xFFC97A16),
                danger = Color(0xFFE63946),
                overlayScrim = Color(0xBFE2EFF0),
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
            background = glassColors.bgTop,
            onBackground = glassColors.text,
            surface = glassColors.panelTop,
            onSurface = glassColors.text,
            error = glassColors.danger,
        )
    } else {
        lightColorScheme(
            primary = glassColors.accent,
            onPrimary = glassColors.accentText,
            secondary = glassColors.secondary,
            onSecondary = glassColors.text,
            background = glassColors.bgTop,
            onBackground = glassColors.text,
            surface = glassColors.panelTop,
            onSurface = glassColors.text,
            error = glassColors.danger,
        )
    }

    CompositionLocalProvider(LocalGlassColors provides glassColors) {
        MaterialTheme(
            colorScheme = m3Scheme,
            typography = GlassTypography,
            content = content,
        )
    }
}
