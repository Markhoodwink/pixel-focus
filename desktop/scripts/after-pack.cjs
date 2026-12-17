const path = require('node:path');
const { rcedit } = require('rcedit');

/**
 * Embeds the custom PixelFocus .ico and PE version strings into PixelFocus.exe
 * without invoking winCodeSign's symlink-heavy archive on local Windows builds.
 */
exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') {
    return;
  }

  const productFilename = context.packager.appInfo.productFilename || 'PixelFocus';
  const exePath = path.join(context.appOutDir, `${productFilename}.exe`);
  const iconPath = path.join(context.packager.projectDir, 'build', 'icon.ico');
  const version = context.packager.appInfo.version || '1.0.0';

  await rcedit(exePath, {
    icon: iconPath,
    'file-version': version,
    'product-version': version,
    'version-string': {
      ProductName: 'PixelFocus',
      FileDescription: 'PixelFocus — трекер фокуса и защита от отвлечений',
      CompanyName: 'Markhoodwink',
      InternalName: 'PixelFocus',
      OriginalFilename: `${productFilename}.exe`,
    },
  });
};
