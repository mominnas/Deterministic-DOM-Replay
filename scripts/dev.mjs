import { spawn } from 'node:child_process';

const services = [
  { name: 'server', args: ['run', 'dev', '-w', '@dom-replay/server'] },
  { name: 'web', args: ['run', 'dev', '-w', '@dom-replay/web'] },
  { name: 'demo-app', args: ['run', 'dev', '-w', '@dom-replay/demo-app'] }
];

const children = services.map(({ name, args }) => {
  const child = spawn('npm', args, {
    stdio: 'inherit',
    env: process.env
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      console.log(`[dev] ${name} exited via signal ${signal}`);
    } else if (code !== 0) {
      console.error(`[dev] ${name} exited with code ${code}`);
    }
  });

  return child;
});

function shutdown(signal) {
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
