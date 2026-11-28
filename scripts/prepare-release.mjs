import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'xafacamins-backend');
const releaseDir = path.join(rootDir, 'release');

const pbPublicDir = path.join(backendDir, 'pb_public');
const legacyDistDir = path.join(rootDir, 'xafacamins-frontend', 'dist');
const frontDistDir = fs.existsSync(pbPublicDir) ? pbPublicDir : legacyDistDir;

const isWin = process.platform === 'win32';
const isLinux = process.platform === 'linux';

const candidateBinaries = isWin
  ? [
      path.join(backendDir, 'pocketbase.exe'),
      path.join(backendDir, 'bin', 'win32', 'pocketbase.exe'),
    ]
  : isLinux
    ? [
        path.join(backendDir, 'pocketbase'),
        path.join(backendDir, 'bin', 'linux', 'pocketbase'),
      ]
    : [
        path.join(backendDir, 'pocketbase'),
        path.join(backendDir, 'bin', process.platform, 'pocketbase'),
      ];

const sourceBinary = candidateBinaries.find((p) => fs.existsSync(p));

fs.mkdirSync(path.join(releaseDir, 'front'), { recursive: true });
fs.mkdirSync(path.join(releaseDir, 'back'), { recursive: true });

if (fs.existsSync(frontDistDir)) {
  fs.cpSync(frontDistDir, path.join(releaseDir, 'front'), { recursive: true, force: true });
  console.log(`Frontend copiat des de "${frontDistDir}" a release/front`);
} else {
  console.warn("No s'ha trobat ni xafacamins-backend/pb_public ni xafacamins-frontend/dist");
}

if (sourceBinary) {
  const destName = path.basename(sourceBinary);
  const destBinary = path.join(releaseDir, 'back', destName);
  fs.cpSync(sourceBinary, destBinary, { force: true });

  if (!isWin) {
    fs.chmodSync(destBinary, 0o755);
  }

  console.log(`Binari (${process.platform}) copiat a: ${destBinary}`);
} else {
  console.warn(`No s'ha trobat cap binari de PocketBase per a la plataforma "${process.platform}".`);
}