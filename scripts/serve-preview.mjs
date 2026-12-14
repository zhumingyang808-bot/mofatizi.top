import { spawn } from 'node:child_process';

const child = spawn('npx.cmd', ['astro', 'preview', '--host', '127.0.0.1', '--port', '4401'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, PUBLIC_INDEXABLE: 'true', ASTRO_TELEMETRY_DISABLED: '1' },
});

child.on('exit', (code) => process.exit(code ?? 0));
