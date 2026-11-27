import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const backDir = path.join(rootDir, 'xafacamins-backend');
const isWin = process.platform === 'win32';
const binaryName = isWin ? 'pocketbase.exe' : 'pocketbase';
const binaryPath = path.join(backDir, binaryName);

if (!fs.existsSync(binaryPath)) {
  console.error(`No s'ha trobat el binari de PocketBase a: ${binaryPath}`);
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