package ru.markkun.pixelfocus.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

enum class GlassButtonVariant {
    PRIMARY,
    SECONDARY,
    NEUTRAL,
    DANGER,
}

enum class GlassBadgeTone {
    ACCENT,
    SECONDARY,
    SUCCESS,
    WARNING,
    NEUTRAL,
}

@Composable
fun GlassAmbientBackdrop(
    isSessionActive: Boolean,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    Spacer(
        modifier = modifier
            .fillMaxSize()
            .drawWithCache {
                val bgBrush = Brush.verticalGradient(listOf(g.bgTop, g.bgBottom))
                val c1 = Offset(size.width * 0.22f, size.height * 0.24f)
                val r1 = size.maxDimension * 0.52f
                val orb1Brush = Brush.radialGradient(
                    colors = listOf(g.orb1, Color.Transparent),
                    center = c1,
                    radius = r1,
                )
                val c2 = Offset(size.width * 0.82f, size.height * 0.18f)
                val r2 = size.maxDimension * 0.48f
                val orb2Brush = Brush.radialGradient(
                    colors = listOf(g.orb2, Color.Transparent),
                    center = c2,
                    radius = r2,
                )
                val c3 = Offset(size.width * 0.5f, size.height * 0.52f)
                val r3 = size.maxDimension * 0.48f
                val warmAlpha = if (isSessionActive) 1.45f else 1f
                val orb3Brush = Brush.radialGradient(
                    colors = listOf(
                        g.orb3.copy(alpha = (g.orb3.alpha * warmAlpha).coerceAtMost(0.45f)),
                        Color.Transparent,
                    ),
                    center = c3,
                    radius = r3,
                )
                onDrawBehind {
                    drawRect(brush = bgBrush)
                    drawCircle(brush = orb1Brush, radius = r1, center = c1)
                    drawCircle(brush = orb2Brush, radius = r2, center = c2)
                    drawCircle(brush = orb3Brush, radius = r3, center = c3)
                }
            },
    )
}

@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    active: Boolean = false,
    contentPadding: PaddingValues = PaddingValues(16.dp),
    content: @Composable ColumnScope.() -> Unit,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(20.dp) }

    Column(
        modifier = modifier
            .clip(shape)
            .drawWithCache {
                val corner = CornerRadius(20.dp.toPx(), 20.dp.toPx())
                val strokePx = 1.dp.toPx()
                val fillBrush = Brush.linearGradient(
                    colors = if (active) {
                        listOf(g.panelActiveTop, g.panelActiveBottom)
                    } else {
                        listOf(g.panelTop, g.panelBottom)
                    },
                )
                val borderBrush = Brush.verticalGradient(
                    colors = listOf(
                        if (active) g.activeBorder else g.borderTop,
                        if (active) g.activeBorder.copy(alpha = 0.4f) else g.borderBottom,
                    ),
                )
                onDrawBehind {
                    drawRoundRect(brush = fillBrush, cornerRadius = corner)
                    drawRoundRect(
                        brush = borderBrush,
                        cornerRadius = corner,
                        style = Stroke(width = strokePx),
                    )
                }
            }
            .padding(contentPadding),
        content = content,
    )
}

@Composable
fun GlassButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: GlassButtonVariant = GlassButtonVariant.NEUTRAL,
    enabled: Boolean = true,
    minHeight: Dp = 46.dp,
    content: @Composable RowScope.() -> Unit,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(14.dp) }
    val alpha = if (enabled) 1f else 0.48f

    val bgBrush = when (variant) {
        GlassButtonVariant.PRIMARY -> Brush.linearGradient(
            listOf(g.accent.copy(alpha = alpha), g.accentStrong.copy(alpha = alpha)),
        )
        GlassButtonVariant.SECONDARY -> SolidColor(g.secondary.copy(alpha = (if (g.isDark) 0.22f else 0.14f) * alpha))
        GlassButtonVariant.NEUTRAL -> SolidColor(g.insetBg.copy(alpha = g.insetBg.alpha * alpha))
        GlassButtonVariant.DANGER -> SolidColor(g.danger.copy(alpha = (if (g.isDark) 0.22f else 0.14f) * alpha))
    }

    val fg = when (variant) {
        GlassButtonVariant.PRIMARY -> g.accentText
        GlassButtonVariant.SECONDARY -> g.text
        GlassButtonVariant.NEUTRAL -> g.text
        GlassButtonVariant.DANGER -> if (g.isDark) Color(0xFFFFD6DE) else Color(0xFF9F1239)
    }

    val borderColor = when (variant) {
        GlassButtonVariant.PRIMARY -> g.borderTop.copy(alpha = 0.55f * alpha)
        GlassButtonVariant.SECONDARY -> g.secondary.copy(alpha = 0.40f * alpha)
        GlassButtonVariant.NEUTRAL -> g.borderBottom
        GlassButtonVariant.DANGER -> g.danger.copy(alpha = 0.42f * alpha)
    }

    Box(
        modifier = modifier
            .clip(shape)
            .background(bgBrush, shape)
            .border(1.dp, borderColor, shape)
            .clickable(enabled = enabled, onClick = onClick)
            .defaultMinSize(minHeight = minHeight)
            .padding(horizontal = 14.dp, vertical = 9.dp),
        contentAlignment = Alignment.Center,
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CompositionLocalProvider(LocalContentColor provides fg.copy(alpha = alpha)) {
                content()
            }
        }
    }
}

@Composable
fun GlassBadge(
    text: String,
    modifier: Modifier = Modifier,
    tone: GlassBadgeTone = GlassBadgeTone.NEUTRAL,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(999.dp) }
    val (bg, border, fg) = when (tone) {
        GlassBadgeTone.ACCENT -> Triple(
            g.accentContainer,
            g.accent.copy(alpha = 0.45f),
            if (g.isDark) g.text else g.accent,
        )
        GlassBadgeTone.SECONDARY -> Triple(
            g.secondary.copy(alpha = if (g.isDark) 0.20f else 0.12f),
            g.secondary.copy(alpha = 0.40f),
            if (g.isDark) g.text else g.secondary,
        )
        GlassBadgeTone.SUCCESS -> Triple(
            g.success.copy(alpha = if (g.isDark) 0.18f else 0.14f),
            g.success.copy(alpha = 0.42f),
            g.success,
        )
        GlassBadgeTone.WARNING -> Triple(
            g.warning.copy(alpha = if (g.isDark) 0.20f else 0.14f),
            g.warning.copy(alpha = 0.42f),
            g.warning,
        )
        GlassBadgeTone.NEUTRAL -> Triple(
            g.insetBg,
            g.borderBottom,
            g.textMuted,
        )
    }

    Box(
        modifier = modifier
            .clip(shape)
            .background(bg, shape)
            .border(1.dp, border, shape)
            .padding(horizontal = 10.dp, vertical = 4.dp),
    ) {
        Text(
            text = text,
            color = fg,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.SemiBold,
            fontSize = 12.sp,
        )
    }
}

@Composable
fun GlassToggle(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    label: String,
    description: String? = null,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    val trackShape = remember { RoundedCornerShape(999.dp) }
    Row(
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 48.dp)
            .clickable { onCheckedChange(!checked) }
            .padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(
            modifier = Modifier
                .weight(1f)
                .padding(end = 12.dp),
        ) {
            Text(
                text = label,
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 15.sp,
            )
            if (!description.isNullOrBlank()) {
                Text(
                    text = description,
                    color = g.textMuted,
                    fontFamily = GlassFontFamily,
                    fontSize = 13.sp,
                )
            }
        }

        Box(
            modifier = Modifier
                .size(width = 50.dp, height = 28.dp)
                .clip(trackShape)
                .background(if (checked) g.accent else g.insetBg, trackShape)
                .border(1.dp, if (checked) g.accent else g.borderBottom, trackShape)
                .padding(3.dp),
            contentAlignment = Alignment.CenterStart,
        ) {
            Box(
                modifier = Modifier
                    .offset(x = if (checked) 22.dp else 0.dp)
                    .size(20.dp)
                    .clip(CircleShape)
                    .background(Color.White, CircleShape),
            )
        }
    }
}

@Composable
fun GlassTextField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    modifier: Modifier = Modifier,
    singleLine: Boolean = true,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    visualTransformation: VisualTransformation = VisualTransformation.None,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(14.dp) }
    Box(
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 46.dp)
            .clip(shape)
            .background(g.insetBg, shape)
            .border(1.dp, g.borderBottom, shape)
            .padding(horizontal = 13.dp, vertical = 10.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        if (value.isEmpty()) {
            Text(
                text = placeholder,
                color = g.textMuted.copy(alpha = 0.72f),
                fontFamily = GlassFontFamily,
                fontSize = 14.sp,
            )
        }
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = singleLine,
            keyboardOptions = keyboardOptions,
            visualTransformation = visualTransformation,
            cursorBrush = SolidColor(g.accent),
            textStyle = TextStyle(
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
            ),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
