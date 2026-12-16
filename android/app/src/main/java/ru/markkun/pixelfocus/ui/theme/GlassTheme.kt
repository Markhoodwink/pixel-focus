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
        description = "Прохладная зимняя палитра с глубоким синим и янтарным акцентом",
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
        description = "Спокойная изумрудно-песочная палитра для длительной концентрации",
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
        description = "Арктическая палитра с бирюзовыми и фиолетовыми оттенками",
        swatches = listOf(
            Color(0xFF090D1F),
            Color(0xFF2DD4BF),
            Color(0xFFA78BFA),
            Color(0xFFE2F1FF),
            Color(0xFFF59E0B),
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
                bgTop = Color(0xFF040D11),
                bgBottom = Color(0xFF07191D),
                orb1 = Color(0x9E0F4C5C),
                orb2 = Color(0x75105E4A),
                orb3 = Color(0x36D97706),
                panelTop = Color(0xCC0D232A),
                panelBottom = Color(0x9908191E),
                panelActiveTop = Color(0xD8152C31),
                panelActiveBottom = Color(0xA80B1D22),
                borderTop = Color(0x2EFFFFFF),
                borderBottom = Color(0x14FFFFFF),
                activeBorder = Color(0x66FF9E00),
                insetBg = Color(0x14FFFFFF),
                text = Color(0xFFF8FAFC),
                textMuted = Color(0xFF94A3B8),
                accent = Color(0xFFFF9E00),
                accentText = Color(0xFF0A0F24),
                secondary = Color(0xFF34D399),
                ringStart = Color(0xFFFBBF24),
                ringEnd = Color(0xFFFF6B00),
                ringTrack = Color(0x1AFFFFFF),
                ringInnerTop = Color(0xD410363A),
                ringInnerBottom = Color(0xEB061216),
                success = Color(0xFF00F0FF),
                warning = Color(0xFFFF9E00),
                danger = Color(0xFFFF4D6D),
                overlayScrim = Color(0xC2040D11),
            )
        } else {
            GlassColors(
                themeId = "tropical-forest",
                isDark = false,
                bgTop = Color(0xFFF3EFE4),
                bgBottom = Color(0xFFE8F2EC),
                orb1 = Color(0x7AA7F3D0),
                orb2 = Color(0x6B99F6E4),
                orb3 = Color(0x5CFDBA74),
                panelTop = Color(0xE0FFFDF5),
                panelBottom = Color(0xB8F7F3E6),
                panelActiveTop = Color(0xF0FFFBEE),
                panelActiveBottom = Color(0xCCFDF0D4),
                borderTop = Color(0xF2FFFFFF),
                borderBottom = Color(0x22142D22),
                activeBorder = Color(0x78D97706),
                insetBg = Color(0x94FFFFFF),
                text = Color(0xFF0F172A),
                textMuted = Color(0xFF475569),
                accent = Color(0xFFD97706),
                accentText = Color(0xFFFFFFFF),
                secondary = Color(0xFF059669),
                ringStart = Color(0xFFD97706),
                ringEnd = Color(0xFF059669),
                ringTrack = Color(0x1A0F172A),
                ringInnerTop = Color(0xF5FFFEF9),
                ringInnerBottom = Color(0xE8F2EEE0),
                success = Color(0xFF059669),
                warning = Color(0xFFD97706),
                danger = Color(0xFFE11D48),
                overlayScrim = Color(0xB8E8F2EC),
            )
        }

        "midnight-aurora" -> if (isDark) {
            GlassColors(
                themeId = "midnight-aurora",
                isDark = true,
                bgTop = Color(0xFF060919),
                bgBottom = Color(0xFF111636),
                orb1 = Color(0x472DD4BF),
                orb2 = Color(0x52A78BFA),
                orb3 = Color(0x2EF59E0B),
                panelTop = Color(0xCC161F46),
                panelBottom = Color(0x9E0F1636),
                panelActiveTop = Color(0xD81B2956),
                panelActiveBottom = Color(0xAD131B40),
                borderTop = Color(0x38A78BFA),
                borderBottom = Color(0x242DD4BF),
                activeBorder = Color(0x882DD4BF),
                insetBg = Color(0x17E2F1FF),
                text = Color(0xFFE2F1FF),
                textMuted = Color(0xFF9DB4D8),
                accent = Color(0xFF2DD4BF),
                accentText = Color(0xFF090D1F),
                secondary = Color(0xFFA78BFA),
                ringStart = Color(0xFF2DD4BF),
                ringEnd = Color(0xFFA78BFA),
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
                orb2 = Color(0x73C4B5FD),
                orb3 = Color(0x48FDE047),
                panelTop = Color(0xE3FFFFFF),
                panelBottom = Color(0xBAEEF5FF),
                panelActiveTop = Color(0xF0F0FDFA),
                panelActiveBottom = Color(0xCCEDE9FE),
                borderTop = Color(0xF5FFFFFF),
                borderBottom = Color(0x201E2952),
                activeBorder = Color(0x780D9488),
                insetBg = Color(0x9CFFFFFF),
                text = Color(0xFF0F172A),
                textMuted = Color(0xFF475569),
                accent = Color(0xFF0D9488),
                accentText = Color(0xFFFFFFFF),
                secondary = Color(0xFF7C3AED),
                ringStart = Color(0xFF0D9488),
                ringEnd = Color(0xFF7C3AED),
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
            GlassColors(
                themeId = "new-year",
                isDark = true,
                bgTop = Color(0xFF070C1F),
                bgBottom = Color(0xFF081229),
                orb1 = Color(0x9E1E3A8A),
                orb2 = Color(0x8F0F4C5C),
                orb3 = Color(0x33D97706),
                panelTop = Color(0xC4121D42),
                panelBottom = Color(0x9C0D1530),
                panelActiveTop = Color(0xD41B264E),
                panelActiveBottom = Color(0xAD101836),
                borderTop = Color(0x2EFFFFFF),
                borderBottom = Color(0x18FFFFFF),
                activeBorder = Color(0x66FF9E00),
                insetBg = Color(0x12FFFFFF),
                text = Color(0xFFF8FAFC),
                textMuted = Color(0xFF94A3B8),
                accent = Color(0xFFFF9E00),
                accentText = Color(0xFF0A0F24),
                secondary = Color(0xFF38BDF8),
                ringStart = Color(0xFFFBBF24),
                ringEnd = Color(0xFFFF5500),
                ringTrack = Color(0x18FFFFFF),
                ringInnerTop = Color(0xCC1E2D60),
                ringInnerBottom = Color(0xEB090E22),
                success = Color(0xFF00F0FF),
                warning = Color(0xFFFF9E00),
                danger = Color(0xFFFF4D6D),
                overlayScrim = Color(0xC2060A18),
            )
        } else {
            GlassColors(
                themeId = "new-year",
                isDark = false,
                bgTop = Color(0xFFE8F1F8),
                bgBottom = Color(0xFFF4EEF7),
                orb1 = Color(0x8A93C5FD),
                orb2 = Color(0x7DA5F3FC),
                orb3 = Color(0x57FDBA74),
                panelTop = Color(0xDBFFFFFF),
                panelBottom = Color(0xA6FFFFFF),
                panelActiveTop = Color(0xEBFFFBF2),
                panelActiveBottom = Color(0xBEFFF4E0),
                borderTop = Color(0xF5FFFFFF),
                borderBottom = Color(0x1A0F172A),
                activeBorder = Color(0x66EA580C),
                insetBg = Color(0x91FFFFFF),
                text = Color(0xFF0F172A),
                textMuted = Color(0xFF475569),
                accent = Color(0xFFEA580C),
                accentText = Color(0xFFFFFFFF),
                secondary = Color(0xFF0284C7),
                ringStart = Color(0xFFF97316),
                ringEnd = Color(0xFFEA580C),
                ringTrack = Color(0x180F172A),
                ringInnerTop = Color(0xF5FFFFFF),
                ringInnerBottom = Color(0xE6F1F5F9),
                success = Color(0xFF0D9488),
                warning = Color(0xFFD97706),
                danger = Color(0xFFE11D48),
                overlayScrim = Color(0xB8E2EAF4),
            )
        }
    }
}

val LocalGlassColors = staticCompositionLocalOf { resolveGlassColors("new-year", "light") }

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
