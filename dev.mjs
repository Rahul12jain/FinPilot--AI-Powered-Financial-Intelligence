import { spawn } from 'node:child_process';

const api = spawn(process.execPath, ['backend/local.cjs'], { stdio: 'inherit' });
const web = spawn(process.execPath, [
  'node_modules/vite/bin/vite.js', '--host', 'localhost', '--port', '5173', '--strictPort'
], { cwd: 'frontend', stdio: 'inherit' });

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of [api, web]) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
}
for (const child of [api, web]) {
  child.once('exit', code => stop(code ?? 1));
  child.once('error', err => { console.error(err.message); stop(1); });
}
process.once('SIGINT', () => stop());
process.once('SIGTERM', () => stop());
