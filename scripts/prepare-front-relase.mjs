import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'xafacamins-backend');
const releaseFrontDir = path.join(rootDir, 'release', 'front');

const pbPublicDir = path.join(backendDir, 'pb_public');
const legacyDistDir = path.join(rootDir, 'xafacamins-frontend', 'dist');
const frontDistDir = fs.existsSync(pbPublicDir) ? pbPublicDir : legacyDistDir;

if (!fs.existsSync(frontDistDir)) {
  console.error("Error: no s'ha trobat ni xafacamins-backend/pb_public ni xafacamins-frontend/dist. Executa abans build:front.");
  process.exit(1);
}

fs.rmSync(releaseFrontDir, { recursive: true, force: true });
fs.mkdirSync(releaseFrontDir, { recursive: true });
fs.cpSync(frontDistDir, releaseFrontDir, { recursive: true, force: true });

console.log(`Frontend copiat des de "${frontDistDir}" a ${releaseFrontDir}`);