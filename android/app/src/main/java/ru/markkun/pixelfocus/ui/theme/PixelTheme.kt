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
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.R

val PixelifyFontFamily = FontFamily(
    Font(R.font.pixelify_sans_regular, FontWeight.Normal),
    Font(R.font.pixelify_sans_medium, FontWeight.Medium),
    Font(R.font.pixelify_sans_semibold, FontWeight.SemiBold),
    Font(R.font.pixelify_sans_bold, FontWeight.Bold),
)

val PressStartFontFamily = FontFamily(
    Font(R.font.press_start_2p_regular, FontWeight.Normal),
)

@Immutable
data class PixelColors(
    val themeId: String,
    val isDark: Boolean,
    val bg: Color,
    val bgAlt: Color,
    val surface: Color,
    val surfaceHover: Color,
    val headerBg: Color,
    val bevel: Color,
    val border: Color,
    val shadow: Color,
    val text: Color,
    val textMuted: Color,
    val accent: Color,
    val accentText: Color,
    val secondary: Color,
    val secondaryText: Color,
    val success: Color,
    val warning: Color,
    val danger: Color,
    val heatmap0: Color,
    val heatmap1: Color,
    val heatmap2: Color,
    val heatmap3: Color,
    val heatmap4: Color,
)

data class ThemeInfo(
    val id: String,
    val name: String,
    val description: String,
    val swatches: List<Color>,
)

val THEME_CATALOG = listOf(
    ThemeInfo(
        id = "new-year",
        name = "Новогодняя",
        description = "Уютная зимняя хижина, ёлка и мягкий падающий снег",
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
        name = "Тропический лес",
        description = "Тёплая лесная поляна, пальмы и живой огонёк костра",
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
        description = "Звёздное арктическое небо, сполохи полярного сияния и уютный огонёк",
        swatches = listOf(
            Color(0xFF090D1F),
            Color(0xFF2DD4BF),
            Color(0xFFA78BFA),
            Color(0xFFE2F1FF),
            Color(0xFFF59E0B),
        ),
    ),
)

fun resolvePixelColors(themeId: String, colorScheme: String): PixelColors {
    val isDark = colorScheme == "dark"
    return when (themeId) {
        "tropical-forest" -> if (isDark) {
            PixelColors(
                themeId = "tropical-forest",
                isDark = true,
                bg = Color(0xFF1E2912),
                bgAlt = Color(0xFF283618),
                surface = Color(0xFF31421E),
                surfaceHover = Color(0xFF3D5226),
                headerBg = Color(0xFF283618),
                bevel = Color(0x24FEFAE0),
                border = Color(0xFFB8894F),
                shadow = Color(0xFF111809),
                text = Color(0xFFFEFAE0),
                textMuted = Color(0xFFE2B980),
                accent = Color(0xFFBC6C25),
                accentText = Color(0xFFFEFAE0),
                secondary = Color(0xFF606C38),
                secondaryText = Color(0xFFFEFAE0),
                success = Color(0xFF8AB152),
                warning = Color(0xFFDDA15E),
                danger = Color(0xFFD95D39),
                heatmap0 = Color(0xFF283618),
                heatmap1 = Color(0xFF4D5B2B),
                heatmap2 = Color(0xFF9A5F24),
                heatmap3 = Color(0xFFDDA15E),
                heatmap4 = Color(0xFFFEFAE0),
            )
        } else {
            PixelColors(
                themeId = "tropical-forest",
                isDark = false,
                bg = Color(0xFFFEFAE0),
                bgAlt = Color(0xFFF5EDD0),
                surface = Color(0xFFFFFDF2),
                surfaceHover = Color(0xFFF8F0D4),
                headerBg = Color(0xFFEBD0A3),
                bevel = Color(0x8CFFFFFF),
                border = Color(0xFF3F5024),
                shadow = Color(0xFFC8A675),
                text = Color(0xFF283618),
                textMuted = Color(0xFF4D5D2B),
                accent = Color(0xFFBC6C25),
                accentText = Color(0xFFFEFAE0),
                secondary = Color(0xFF606C38),
                secondaryText = Color(0xFFFEFAE0),
                success = Color(0xFF4E6B2B),
                warning = Color(0xFFBC6C25),
                danger = Color(0xFFA63A24),
                heatmap0 = Color(0xFFEDE4BE),
                heatmap1 = Color(0xFFDDA15E),
                heatmap2 = Color(0xFFBC6C25),
                heatmap3 = Color(0xFF606C38),
                heatmap4 = Color(0xFF283618),
            )
        }

        "midnight-aurora" -> if (isDark) {
            PixelColors(
                themeId = "midnight-aurora",
                isDark = true,
                bg = Color(0xFF090D1F),
                bgAlt = Color(0xFF111834),
                surface = Color(0xFF161F42),
                surfaceHover = Color(0xFF1F2B57),
                headerBg = Color(0xFF101733),
                bevel = Color(0x2EA78BFA),
                border = Color(0xFF4F5D96),
                shadow = Color(0xFF050712),
                text = Color(0xFFE2F1FF),
                textMuted = Color(0xFFA5B9D9),
                accent = Color(0xFF2DD4BF),
                accentText = Color(0xFF090D1F),
                secondary = Color(0xFFA78BFA),
                secondaryText = Color(0xFF090D1F),
                success = Color(0xFF34D399),
                warning = Color(0xFFF59E0B),
                danger = Color(0xFFFB7185),
                heatmap0 = Color(0xFF141C3B),
                heatmap1 = Color(0xFF233A6B),
                heatmap2 = Color(0xFF4C3F91),
                heatmap3 = Color(0xFF7C5DFA),
                heatmap4 = Color(0xFF2DD4BF),
            )
        } else {
            PixelColors(
                themeId = "midnight-aurora",
                isDark = false,
                bg = Color(0xFFEEF5FF),
                bgAlt = Color(0xFFE2ECFB),
                surface = Color(0xFFF8FBFF),
                surfaceHover = Color(0xFFE8F1FD),
                headerBg = Color(0xFFD8E6FB),
                bevel = Color(0xA6FFFFFF),
                border = Color(0xFF445282),
                shadow = Color(0xFF9AB0D6),
                text = Color(0xFF0F172A),
                textMuted = Color(0xFF3B4A73),
                accent = Color(0xFF0D9488),
                accentText = Color(0xFFF8FBFF),
                secondary = Color(0xFF6D28D9),
                secondaryText = Color(0xFFF8FBFF),
                success = Color(0xFF0F766E),
                warning = Color(0xFFD97706),
                danger = Color(0xFFDC2626),
                heatmap0 = Color(0xFFDCE7F7),
                heatmap1 = Color(0xFF99E2D8),
                heatmap2 = Color(0xFF5EC7BD),
                heatmap3 = Color(0xFF8B5CF6),
                heatmap4 = Color(0xFF0D9488),
            )
        }

        else -> if (isDark) {
            PixelColors(
                themeId = "new-year",
                isDark = true,
                bg = Color(0xFF162944),
                bgAlt = Color(0xFF1D3557),
                surface = Color(0xFF223D63),
                surfaceHover = Color(0xFF2B4C7A),
                headerBg = Color(0xFF1D3557),
                bevel = Color(0x29A8DADC),
                border = Color(0xFF6EA8BD),
                shadow = Color(0xFF0D1A2E),
                text = Color(0xFFF1FAEE),
                textMuted = Color(0xFFB5DCE0),
                accent = Color(0xFFE63946),
                accentText = Color(0xFFF1FAEE),
                secondary = Color(0xFF457B9D),
                secondaryText = Color(0xFFF1FAEE),
                success = Color(0xFF52B788),
                warning = Color(0xFFF4A261),
                danger = Color(0xFFE63946),
                heatmap0 = Color(0xFF1D3557),
                heatmap1 = Color(0xFF355F87),
                heatmap2 = Color(0xFF5F99B3),
                heatmap3 = Color(0xFFA8DADC),
                heatmap4 = Color(0xFFE63946),
            )
        } else {
            PixelColors(
                themeId = "new-year",
                isDark = false,
                bg = Color(0xFFF1FAEE),
                bgAlt = Color(0xFFE4F3EE),
                surface = Color(0xFFF9FDF8),
                surfaceHover = Color(0xFFEDF8F4),
                headerBg = Color(0xFFA8DADC),
                bevel = Color(0x8CFFFFFF),
                border = Color(0xFF2C4D73),
                shadow = Color(0xFF8EB8C6),
                text = Color(0xFF1D3557),
                textMuted = Color(0xFF3B5C80),
                accent = Color(0xFFE63946),
                accentText = Color(0xFFF1FAEE),
                secondary = Color(0xFF457B9D),
                secondaryText = Color(0xFFF1FAEE),
                success = Color(0xFF2A7F62),
                warning = Color(0xFFC97A16),
                danger = Color(0xFFE63946),
                heatmap0 = Color(0xFFE2F0EA),
                heatmap1 = Color(0xFFA8DADC),
                heatmap2 = Color(0xFF66A0B8),
                heatmap3 = Color(0xFF457B9D),
                heatmap4 = Color(0xFFE63946),
            )
        }
    }
}

val LocalPixelColors = staticCompositionLocalOf { resolvePixelColors("new-year", "light") }

private val PixelTypography = Typography(
    titleLarge = TextStyle(fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold, fontSize = 20.sp),
    titleMedium = TextStyle(fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold, fontSize = 18.sp),
    bodyLarge = TextStyle(fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Medium, fontSize = 16.sp),
    bodyMedium = TextStyle(fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Medium, fontSize = 15.sp),
    bodySmall = TextStyle(fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Normal, fontSize = 13.sp),
    labelLarge = TextStyle(fontFamily = PixelifyFontFamily, fontWeight = FontWeight.Bold, fontSize = 15.sp),
)

@Composable
fun PixelFocusTheme(
    themeId: String,
    colorScheme: String,
    interfaceStyle: String = "glass",
    content: @Composable () -> Unit,
) {
    val resolvedStyle = if (interfaceStyle == "pixel") "pixel" else "glass"
    val colors = resolvePixelColors(themeId, colorScheme)
    val glassColors = resolveGlassColors(themeId, colorScheme)
    val isDark = if (resolvedStyle == "glass") glassColors.isDark else colors.isDark
    val m3Scheme = if (isDark) {
        darkColorScheme(
            primary = if (resolvedStyle == "glass") glassColors.accent else colors.accent,
            onPrimary = if (resolvedStyle == "glass") glassColors.accentText else colors.accentText,
            secondary = if (resolvedStyle == "glass") glassColors.secondary else colors.secondary,
            onSecondary = colors.secondaryText,
            background = if (resolvedStyle == "glass") glassColors.bgTop else colors.bg,
            onBackground = if (resolvedStyle == "glass") glassColors.text else colors.text,
            surface = if (resolvedStyle == "glass") glassColors.panelTop else colors.surface,
            onSurface = if (resolvedStyle == "glass") glassColors.text else colors.text,
            error = if (resolvedStyle == "glass") glassColors.danger else colors.danger,
        )
    } else {
        lightColorScheme(
            primary = if (resolvedStyle == "glass") glassColors.accent else colors.accent,
            onPrimary = if (resolvedStyle == "glass") glassColors.accentText else colors.accentText,
            secondary = if (resolvedStyle == "glass") glassColors.secondary else colors.secondary,
            onSecondary = colors.secondaryText,
            background = if (resolvedStyle == "glass") glassColors.bgTop else colors.bg,
            onBackground = if (resolvedStyle == "glass") glassColors.text else colors.text,
            surface = if (resolvedStyle == "glass") glassColors.panelTop else colors.surface,
            onSurface = if (resolvedStyle == "glass") glassColors.text else colors.text,
            error = if (resolvedStyle == "glass") glassColors.danger else colors.danger,
        )
    }

    CompositionLocalProvider(
        LocalPixelColors provides colors,
        LocalGlassColors provides glassColors,
        LocalInterfaceStyle provides resolvedStyle,
    ) {
        MaterialTheme(
            colorScheme = m3Scheme,
            typography = if (resolvedStyle == "glass") GlassTypography else PixelTypography,
            content = content,
        )
    }
}
