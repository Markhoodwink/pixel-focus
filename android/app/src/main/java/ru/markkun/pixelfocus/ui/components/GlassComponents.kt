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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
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
    @Suppress("UNUSED_PARAMETER") isSessionActive: Boolean,
    modifier: Modifier = Modifier,
) {
    val g = LocalGlassColors.current
    Spacer(
        modifier = modifier
            .fillMaxSize()
            .background(g.bg),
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
    val shape = remember { RoundedCornerShape(14.dp) }
    val borderColor = if (active) g.activeBorder else g.hairline

    Column(
        modifier = modifier
            .clip(shape)
            .background(g.surface, shape)
            .border(1.dp, borderColor, shape)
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
    minHeight: Dp = 44.dp,
    content: @Composable RowScope.() -> Unit,
) {
    val g = LocalGlassColors.current
    val shape = remember { RoundedCornerShape(10.dp) }
    val alpha = if (enabled) 1f else 0.45f

    val bgColor = when (variant) {
        GlassButtonVariant.PRIMARY -> g.accent.copy(alpha = alpha)
        GlassButtonVariant.SECONDARY -> g.surfaceRaised.copy(alpha = alpha)
        GlassButtonVariant.NEUTRAL -> g.surface.copy(alpha = alpha)
        GlassButtonVariant.DANGER -> g.danger.copy(alpha = (if (g.isDark) 0.14f else 0.08f) * alpha)
    }

    val fg = when (variant) {
        GlassButtonVariant.PRIMARY -> g.accentText
        GlassButtonVariant.SECONDARY -> g.text
        GlassButtonVariant.NEUTRAL -> g.textSecondary
        GlassButtonVariant.DANGER -> if (g.isDark) Color(0xFFFDA4AF) else g.danger
    }

    val borderColor = when (variant) {
        GlassButtonVariant.PRIMARY -> g.accent.copy(alpha = alpha)
        GlassButtonVariant.SECONDARY -> g.hairlineStrong.copy(alpha = g.hairlineStrong.alpha * alpha)
        GlassButtonVariant.NEUTRAL -> g.hairline.copy(alpha = g.hairline.alpha * alpha)
        GlassButtonVariant.DANGER -> g.danger.copy(alpha = 0.28f * alpha)
    }

    Box(
        modifier = modifier
            .clip(shape)
            .background(bgColor, shape)
            .border(1.dp, borderColor, shape)
            .clickable(enabled = enabled, onClick = onClick)
            .defaultMinSize(minHeight = minHeight)
            .padding(horizontal = 12.dp, vertical = 8.dp),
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
    val shape = remember { RoundedCornerShape(6.dp) }
    val (bg, border, fg) = when (tone) {
        GlassBadgeTone.ACCENT -> Triple(
            g.chipActiveBg,
            g.chipActiveBorder,
            g.chipActiveText,
        )
        GlassBadgeTone.SECONDARY -> Triple(
            g.surfaceRaised,
            g.hairline,
            g.textSecondary,
        )
        GlassBadgeTone.SUCCESS -> Triple(
            g.success.copy(alpha = if (g.isDark) 0.14f else 0.09f),
            g.success.copy(alpha = 0.28f),
            g.success,
        )
        GlassBadgeTone.WARNING -> Triple(
            g.warning.copy(alpha = if (g.isDark) 0.14f else 0.10f),
            g.warning.copy(alpha = 0.28f),
            g.warning,
        )
        GlassBadgeTone.NEUTRAL -> Triple(
            g.surfaceRaised,
            g.hairline,
            g.textMuted,
        )
    }

    Box(
        modifier = modifier
            .clip(shape)
            .background(bg, shape)
            .border(1.dp, border, shape)
            .padding(horizontal = 8.dp, vertical = 2.dp),
    ) {
        Text(
            text = text,
            color = fg,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.Medium,
            fontSize = 11.sp,
            maxLines = 1,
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
                fontWeight = FontWeight.Medium,
                fontSize = 14.sp,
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
                .size(width = 44.dp, height = 24.dp)
                .clip(trackShape)
                .background(if (checked) g.accent else g.surfaceRaised, trackShape)
                .border(1.dp, if (checked) g.accent else g.hairlineStrong, trackShape)
                .padding(2.dp),
            contentAlignment = Alignment.CenterStart,
        ) {
            Box(
                modifier = Modifier
                    .offset(x = if (checked) 20.dp else 0.dp)
                    .size(18.dp)
                    .clip(CircleShape)
                    .background(if (checked) g.accentText else Color.White, CircleShape),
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
    val shape = remember { RoundedCornerShape(10.dp) }
    Box(
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 44.dp)
            .clip(shape)
            .background(g.surfaceRaised, shape)
            .border(1.dp, g.hairline, shape)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        if (value.isEmpty()) {
            Text(
                text = placeholder,
                color = g.textMuted,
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
                fontWeight = FontWeight.Normal,
                fontSize = 14.sp,
            ),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
