import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const modeArg = process.argv.find((arg) => arg.startsWith('--mode='));
const mode = modeArg ? modeArg.split('=')[1] : 'dev';

if (mode !== 'dev' && mode !== 'release') {
  console.error(`Mode no vàlid: "${mode}". Fes servir --mode=dev o --mode=release.`);
  process.exit(1);
}

const backDir =
  mode === 'release'
    ? path.join(rootDir, 'release', 'back')
    : path.join(rootDir, 'xafacamins-backend');

const isWin = process.platform === 'win32';
const binaryName = isWin ? 'pocketbase.exe' : 'pocketbase';
const binaryPath = path.join(backDir, binaryName);

if (!fs.existsSync(binaryPath)) {
  console.error(
    mode === 'release'
      ? `No s'ha trobat el binari a: ${binaryPath}`
      : `No s'ha trobat el binari de PocketBase a: ${binaryPath}`,
  );
  process.exit(1);
}

const args = ['serve'];
if (!isWin) {
  args.push('--http=0.0.0.0:8090');
}

const child = spawn(binaryPath, args, {
  cwd: backDir,
  stdio: 'inherit',
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});