import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(__dirname, '..');
const packAfterBuild = process.argv.includes('--pack');

function runStep(command, args) {
  const result = spawnSync(command, args, {
    cwd: desktopRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

runStep('node', ['scripts/build-electron.mjs']);
runStep('npx', ['vite', 'build']);

if (packAfterBuild) {
  runStep('npx', ['electron-builder', '--win', '--dir']);
}
