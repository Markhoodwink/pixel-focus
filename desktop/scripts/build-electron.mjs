import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(__dirname, '..');
const sharedEntry = path.resolve(desktopRoot, '../shared/src/index.ts');

const commonOptions = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  sourcemap: true,
  external: ['electron', 'electron-updater', 'bufferutil', 'utf-8-validate'],
  alias: {
    '@pixel-focus/shared': sharedEntry,
  },
};

await esbuild.build({
  ...commonOptions,
  entryPoints: [path.join(desktopRoot, 'electron/main.ts')],
  outfile: path.join(desktopRoot, 'dist-electron/main.cjs'),
});

await esbuild.build({
  ...commonOptions,
  entryPoints: [path.join(desktopRoot, 'electron/preload.ts')],
  outfile: path.join(desktopRoot, 'dist-electron/preload.cjs'),
});

console.log('[desktop] Electron main и preload успешно собраны.');
