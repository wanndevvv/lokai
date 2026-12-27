import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

const aiDir = resolve(process.cwd(), 'ai-service');
loadEnvFile(resolve(aiDir, '.env'));

const isWin = process.platform === 'win32';
const uvicornBin = isWin
  ? resolve(aiDir, '.venv', 'Scripts', 'uvicorn.exe')
  : resolve(aiDir, '.venv', 'bin', 'uvicorn');

if (!existsSync(uvicornBin)) {
  console.error('[AI] .venv belum ditemukan di ai-service/.venv.');
  if (isWin) {
    console.error('[AI] Setup (PowerShell): cd ai-service; python -m venv .venv; .\\.venv\\Scripts\\pip install -r requirements.txt');
  } else {
    console.error('[AI] Setup (Linux/macOS): cd ai-service && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt');
  }
  process.exit(1);
}

const host = process.env.AI_SERVICE_HOST || '127.0.0.1';
const port = process.env.AI_SERVICE_PORT || '8000';
const isProd = process.env.NODE_ENV === 'production';

const args = ['app.main:app', '--host', host, '--port', String(port)];
if (!isProd) {
  args.push('--reload');
}

const child = spawn(uvicornBin, args, {
  cwd: aiDir,
  stdio: 'inherit',
  shell: false,
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
