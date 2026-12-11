import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function readEnvFileUrl() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return '';
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    if (key === 'VITE_SUPABASE_URL') {
      return trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

const supabaseUrl = process.env.VITE_SUPABASE_URL || readEnvFileUrl();
const useLocalMock =
  !supabaseUrl ||
  supabaseUrl.includes('127.0.0.1') ||
  supabaseUrl.includes('localhost');

let mockChild = null;

if (useLocalMock) {
  console.log('[dev] Starting local Supabase mock server on port 54321...');
  mockChild = spawn('node', ['scripts/local-supabase-mock.mjs'], {
    stdio: 'inherit',
    env: { ...process.env, PORT: '54321' },
  });
}

const viteBin = path.resolve(process.cwd(), 'node_modules/.bin/vite');
const viteChild = spawn(viteBin, process.argv.slice(2), {
  stdio: 'inherit',
});

function shutdown(code = 0) {
  if (mockChild && !mockChild.killed) {
    mockChild.kill('SIGTERM');
  }
  if (!viteChild.killed) {
    viteChild.kill('SIGTERM');
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

viteChild.on('exit', (code) => {
  shutdown(code ?? 0);
});
