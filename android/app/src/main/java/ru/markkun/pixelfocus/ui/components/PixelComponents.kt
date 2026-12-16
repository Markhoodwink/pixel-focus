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
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.ui.theme.LocalInterfaceStyle
import ru.markkun.pixelfocus.ui.theme.LocalPixelColors
import ru.markkun.pixelfocus.ui.theme.PixelifyFontFamily

enum class PixelButtonVariant {
    PRIMARY,
    SECONDARY,
    NEUTRAL,
    DANGER,
}

enum class PixelBadgeTone {
    ACCENT,
    SECONDARY,
    SUCCESS,
    WARNING,
    NEUTRAL,
}

@Composable
fun PixelCard(
    modifier: Modifier = Modifier,
    alt: Boolean = false,
    contentPadding: PaddingValues = PaddingValues(14.dp),
    content: @Composable ColumnScope.() -> Unit,
) {
    if (LocalInterfaceStyle.current != "pixel") {
        GlassCard(
            modifier = modifier,
            active = false,
            contentPadding = contentPadding,
            content = content,
        )
        return
    }
    val c = LocalPixelColors.current
    val fill = if (alt) c.bgAlt else c.surface
    Box(
        modifier = modifier
            .padding(end = 3.dp, bottom = 3.dp)
            .drawBehind {
                val shadowPx = 3.dp.toPx()
                drawRect(
                    color = c.shadow,
                    topLeft = Offset(shadowPx, shadowPx),
                    size = size,
                )
            }
            .background(fill)
            .border(2.dp, c.border)
            .drawBehind {
                val bevelPx = 2.dp.toPx()
                drawRect(
                    color = c.bevel,
                    topLeft = Offset(bevelPx, bevelPx),
                    size = Size(size.width - bevelPx * 2, bevelPx),
                )
            },
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(contentPadding),
            content = content,
        )
    }
}

@Composable
fun PixelButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: PixelButtonVariant = PixelButtonVariant.NEUTRAL,
    enabled: Boolean = true,
    minHeight: Dp = 48.dp,
    content: @Composable RowScope.() -> Unit,
) {
    if (LocalInterfaceStyle.current != "pixel") {
        GlassButton(
            onClick = onClick,
            modifier = modifier,
            variant = variant,
            enabled = enabled,
            minHeight = minHeight,
            content = content,
        )
        return
    }
    val c = LocalPixelColors.current
    val (bg, fg) = when (variant) {
        PixelButtonVariant.PRIMARY -> c.accent to c.accentText
        PixelButtonVariant.SECONDARY -> c.secondary to c.secondaryText
        PixelButtonVariant.NEUTRAL -> c.surface to c.text
        PixelButtonVariant.DANGER -> c.danger to Color.White
    }
    val alpha = if (enabled) 1f else 0.55f

    Box(
        modifier = modifier
            .padding(end = 2.dp, bottom = 2.dp)
            .drawBehind {
                val shadowPx = 2.dp.toPx()
                drawRect(
                    color = c.shadow.copy(alpha = alpha),
                    topLeft = Offset(shadowPx, shadowPx),
                    size = size,
                )
            }
            .background(bg.copy(alpha = alpha))
            .border(2.dp, c.border.copy(alpha = alpha))
            .clickable(enabled = enabled, onClick = onClick)
            .defaultMinSize(minHeight = minHeight)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center,
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            androidx.compose.runtime.CompositionLocalProvider(
                androidx.compose.material3.LocalContentColor provides fg.copy(alpha = alpha),
            ) {
                content()
            }
        }
    }
}

@Composable
fun PixelBadge(
    text: String,
    modifier: Modifier = Modifier,
    tone: PixelBadgeTone = PixelBadgeTone.NEUTRAL,
) {
    if (LocalInterfaceStyle.current != "pixel") {
        GlassBadge(text = text, modifier = modifier, tone = tone)
        return
    }
    val c = LocalPixelColors.current
    val (bg, fg) = when (tone) {
        PixelBadgeTone.ACCENT -> c.accent to c.accentText
        PixelBadgeTone.SECONDARY -> c.secondary to c.secondaryText
        PixelBadgeTone.SUCCESS -> c.success to Color.White
        PixelBadgeTone.WARNING -> c.warning to Color.White
        PixelBadgeTone.NEUTRAL -> c.bgAlt to c.text
    }
    Box(
        modifier = modifier
            .background(bg)
            .border(2.dp, c.border)
            .padding(horizontal = 8.dp, vertical = 3.dp),
    ) {
        Text(
            text = text,
            color = fg,
            fontFamily = PixelifyFontFamily,
            fontWeight = FontWeight.Bold,
            fontSize = 13.sp,
        )
    }
}

@Composable
fun PixelToggle(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    label: String,
    description: String? = null,
    modifier: Modifier = Modifier,
) {
    if (LocalInterfaceStyle.current != "pixel") {
        GlassToggle(
            checked = checked,
            onCheckedChange = onCheckedChange,
            label = label,
            description = description,
            modifier = modifier,
        )
        return
    }
    val c = LocalPixelColors.current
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
                color = c.text,
                fontFamily = PixelifyFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 15.sp,
            )
            if (!description.isNullOrBlank()) {
                Text(
                    text = description,
                    color = c.textMuted,
                    fontFamily = PixelifyFontFamily,
                    fontSize = 13.sp,
                )
            }
        }

        Box(
            modifier = Modifier
                .size(width = 52.dp, height = 28.dp)
                .background(if (checked) c.accent else c.bgAlt)
                .border(2.dp, c.border)
                .padding(3.dp),
            contentAlignment = Alignment.CenterStart,
        ) {
            Box(
                modifier = Modifier
                    .offset(x = if (checked) 24.dp else 0.dp)
                    .size(18.dp)
                    .background(c.surface)
                    .border(1.5.dp, c.border),
            )
        }
    }
}

@Composable
fun PixelTextField(
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    modifier: Modifier = Modifier,
    singleLine: Boolean = true,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    visualTransformation: VisualTransformation = VisualTransformation.None,
) {
    if (LocalInterfaceStyle.current != "pixel") {
        GlassTextField(
            value = value,
            onValueChange = onValueChange,
            placeholder = placeholder,
            modifier = modifier,
            singleLine = singleLine,
            keyboardOptions = keyboardOptions,
            visualTransformation = visualTransformation,
        )
        return
    }
    val c = LocalPixelColors.current
    Box(
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 48.dp)
            .background(c.surface)
            .border(2.dp, c.border)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        if (value.isEmpty()) {
            Text(
                text = placeholder,
                color = c.textMuted.copy(alpha = 0.7f),
                fontFamily = PixelifyFontFamily,
                fontSize = 15.sp,
            )
        }
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = singleLine,
            keyboardOptions = keyboardOptions,
            visualTransformation = visualTransformation,
            cursorBrush = SolidColor(c.accent),
            textStyle = TextStyle(
                color = c.text,
                fontFamily = PixelifyFontFamily,
                fontWeight = FontWeight.Bold,
                fontSize = 15.sp,
            ),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
