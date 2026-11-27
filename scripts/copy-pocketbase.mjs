import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'xafacamins-backend');
const isWin = process.platform === 'win32';
const binaryName = isWin ? 'pocketbase.exe' : 'pocketbase';

// On pot estar el binari font dins de xafacamins-backend
const sourceCandidates = [
  path.join(backendDir, binaryName),
  path.join(backendDir, 'bin', process.platform, binaryName),
  path.join(backendDir, 'bin', isWin ? 'win32' : 'linux', binaryName),
];

const sourceBinary = sourceCandidates.find((p) => fs.existsSync(p));

if (!sourceBinary) {
  console.warn(`Avís: no s'ha trobat cap binari "${binaryName}" per copiar.`);
  process.exit(0);
}

// Destins on vols que es copiï automàticament en compilar
const targets = [
  path.join(rootDir, 'release', 'back', binaryName),
  // Si també el vols copiar a xafacamins-backend (p. ex. si el tenies en una subcarpeta), descomenta la línia següent:
  // path.join(backendDir, binaryName),
];

for (const destPath of targets) {
  // Evitem copiar un fitxer sobre ell mateix si ja és el mateix camí
  if (path.resolve(sourceBinary) === path.resolve(destPath)) {
    continue;
  }

  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.cpSync(sourceBinary, destPath, { force: true });

  if (!isWin) {
    fs.chmodSync(destPath, 0o755);
  }

  console.log(`PocketBase (${process.platform}) copiat a: ${destPath}`);
}