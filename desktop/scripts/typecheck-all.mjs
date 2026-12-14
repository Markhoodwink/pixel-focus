import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopRoot = path.resolve(__dirname, '..');

function runTsc(tsconfigName) {
  const result = spawnSync('npx', ['tsc', '--noEmit', '-p', tsconfigName], {
    cwd: desktopRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

runTsc('tsconfig.json');
runTsc('tsconfig.electron.json');
