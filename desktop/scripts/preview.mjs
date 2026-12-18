import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(__dirname, '..');
const mainBundlePath = path.join(desktopRoot, 'dist-electron', 'main.cjs');
const rendererHtmlPath = path.join(desktopRoot, 'dist', 'index.html');

if (!fs.existsSync(mainBundlePath) || !fs.existsSync(rendererHtmlPath)) {
  const buildResult = spawnSync('node', ['scripts/build-all.mjs'], {
    cwd: desktopRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (buildResult.status !== 0) {
    process.exit(buildResult.status ?? 1);
  }
}

const require = createRequire(import.meta.url);
const electronBinary = require('electron');

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(String(electronBinary), ['.', '--show'], {
  cwd: desktopRoot,
  env,
  stdio: 'inherit',
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.exit(1);
  }
  process.exit(code ?? 0);
});
