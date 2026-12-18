package ru.markkun.pixelfocus.ui.components

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.markkun.pixelfocus.BuildConfig
import ru.markkun.pixelfocus.data.AndroidUpdateStatus
import ru.markkun.pixelfocus.ui.theme.GlassFontFamily
import ru.markkun.pixelfocus.ui.theme.LocalGlassColors

@Composable
fun AboutAppCard(
    updateStatus: AndroidUpdateStatus,
    onCheckUpdates: () -> Unit,
) {
    val g = LocalGlassColors.current
    val context = LocalContext.current
    val versionName = BuildConfig.VERSION_NAME

    GlassCard {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "О приложении",
                color = g.text,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.SemiBold,
                fontSize = 16.sp,
            )
            Text(
                text = "v$versionName",
                color = g.textMuted,
                fontFamily = GlassFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 13.sp,
            )
        }

        Spacer(Modifier.height(8.dp))

        val (statusText, statusColor) = when (updateStatus) {
            AndroidUpdateStatus.Idle -> "Проверьте наличие новой версии на GitHub Releases." to g.textMuted
            AndroidUpdateStatus.Checking -> "Проверка обновлений..." to g.warning
            is AndroidUpdateStatus.UpToDate -> "Установлена последняя версия" to g.success
            is AndroidUpdateStatus.Available -> "Доступна версия v${updateStatus.latestVersion}" to g.accent
            is AndroidUpdateStatus.Error -> updateStatus.message to g.warning
        }

        Text(
            text = statusText,
            color = statusColor,
            fontFamily = GlassFontFamily,
            fontWeight = FontWeight.Medium,
            fontSize = 13.sp,
        )

        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            GlassButton(
                onClick = onCheckUpdates,
                enabled = updateStatus !is AndroidUpdateStatus.Checking,
                variant = GlassButtonVariant.SECONDARY,
                modifier = Modifier.weight(1f),
            ) {
                Text(
                    text = if (updateStatus is AndroidUpdateStatus.Checking) "Проверка..." else "Проверить обновления",
                    fontFamily = GlassFontFamily,
                    fontWeight = FontWeight.Medium,
                    fontSize = 13.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            if (updateStatus is AndroidUpdateStatus.Available) {
                GlassButton(
                    onClick = {
                        runCatching {
                            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(updateStatus.downloadUrl))
                            context.startActivity(intent)
                        }.onFailure {
                            Toast.makeText(context, "Не удалось открыть ссылку для скачивания.", Toast.LENGTH_SHORT).show()
                        }
                    },
                    variant = GlassButtonVariant.PRIMARY,
                    modifier = Modifier.weight(1f),
                ) {
                    Text(
                        text = "Скачать APK",
                        fontFamily = GlassFontFamily,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                        maxLines = 1,
                    )
                }
            }
        }
    }
}
