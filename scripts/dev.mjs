import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const rootDir = process.cwd();

const apiProcess = spawn(process.execPath, [resolve(rootDir, 'server/index.mjs')], {
  stdio: 'inherit',
  env: { ...process.env, PORT: '3001', NODE_ENV: 'development' },
});

const viteProcess = spawn(
  process.execPath,
  [resolve(rootDir, 'node_modules/vite/bin/vite.js'), '--port', '5173'],
  {
    stdio: 'inherit',
    env: { ...process.env },
  }
);

function shutdown(code = 0) {
  if (!apiProcess.killed) apiProcess.kill();
  if (!viteProcess.killed) viteProcess.kill();
  process.exit(code);
}

apiProcess.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`API server exited with code ${code}`);
    shutdown(code);
  }
});

viteProcess.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`Vite dev server exited with code ${code}`);
    shutdown(code);
  }
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
