import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { ROOT_DIR } from '../server/config/env.js';

const distIndex = path.join(ROOT_DIR, 'dist', 'index.html');

if (!fs.existsSync(distIndex)) {
  console.log('[Inicio] Compilando interfaz web React (dist/)...');
  execSync('npx vite build', { cwd: ROOT_DIR, stdio: 'inherit' });
}

await import('../server/index.js');
