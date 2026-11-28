import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'xafacamins-backend');
const releaseDir = path.join(rootDir, 'release');

const pbPublicDir = path.join(backendDir, 'pb_public');
const legacyDistDir = path.join(rootDir, 'xafacamins-frontend', 'dist');
const frontDistDir = fs.existsSync(pbPublicDir) ? pbPublicDir : legacyDistDir;

const isWin = process.platform === 'win32';
const binaryName = isWin ? 'pocketbase.exe' : 'pocketbase';

const candidateBinaries = [
  path.join(backendDir, binaryName),
  path.join(backendDir, 'bin', process.platform, binaryName),
  path.join(backendDir, 'bin', isWin ? 'win32' : 'linux', binaryName),
];

const sourceBinary = candidateBinaries.find((p) => fs.existsSync(p));

fs.mkdirSync(path.join(releaseDir, 'front'), { recursive: true });
fs.mkdirSync(path.join(releaseDir, 'back'), { recursive: true });

if (fs.existsSync(frontDistDir)) {
  fs.cpSync(frontDistDir, path.join(releaseDir, 'front'), { recursive: true, force: true });
  console.log(`Frontend copiat des de "${frontDistDir}" a release/front`);
} else {
  console.warn("Avís: no s'ha trobat ni xafacamins-backend/pb_public ni xafacamins-frontend/dist");
}

if (sourceBinary) {
  const destBinary = path.join(releaseDir, 'back', binaryName);

  if (path.resolve(sourceBinary) !== path.resolve(destBinary)) {
    fs.cpSync(sourceBinary, destBinary, { force: true });

    if (!isWin) {
      fs.chmodSync(destBinary, 0o755);
    }

    console.log(`PocketBase (${process.platform}) copiat a: ${destBinary}`);
  }
} else {
  console.warn(`Avís: no s'ha trobat cap binari "${binaryName}" per copiar.`);
}