import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'xafacamins-backend');
const releaseBackDir = path.join(rootDir, 'release', 'back');

const isWin = process.platform === 'win32';
const binaryName = isWin ? 'pocketbase.exe' : 'pocketbase';

const candidateBinaries = [
  path.join(backendDir, binaryName),
  path.join(backendDir, 'bin', process.platform, binaryName),
  path.join(backendDir, 'bin', isWin ? 'win32' : 'linux', binaryName),
];

const sourceBinary = candidateBinaries.find((p) => fs.existsSync(p));

if (!sourceBinary) {
  console.error(`Error: no s'ha trobat cap binari "${binaryName}" dins de xafacamins-backend.`);
  process.exit(1);
}

fs.mkdirSync(releaseBackDir, { recursive: true });

const destBinary = path.join(releaseBackDir, binaryName);
if (path.resolve(sourceBinary) !== path.resolve(destBinary)) {
  fs.cpSync(sourceBinary, destBinary, { force: true });
  if (!isWin) {
    fs.chmodSync(destBinary, 0o755);
  }
  console.log(`PocketBase (${process.platform}) copiat a: ${destBinary}`);
}

const sourceMigrations = path.join(backendDir, 'pb_migrations');
const destMigrations = path.join(releaseBackDir, 'pb_migrations');
if (fs.existsSync(sourceMigrations)) {
  fs.rmSync(destMigrations, { recursive: true, force: true });
  fs.cpSync(sourceMigrations, destMigrations, { recursive: true, force: true });
  console.log(`Migracions copiades a: ${destMigrations}`);
}