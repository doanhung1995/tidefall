// Captures the screenshots for the hand-in: serves game/ on a free port, drives headless Chrome
// through every scene in shots.json, and converts each PNG to a JPEG under 256 KB with sips.
// Run from the repository root: `node tools/shoot.ts`.

import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(here);
const gameDir = join(root, 'game');
const shotsPath = join(root, 'shots.json');
const outDir = join(root, 'screenshots');
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const shots = JSON.parse(readFileSync(shotsPath, 'utf8')) as { name: string; query: string }[];

// Find a free port.
const freePort = await new Promise<number>((resolvePort, reject) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => {
    const addr = s.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    s.close(() => resolvePort(port));
  });
  s.on('error', reject);
});

mkdirSync(outDir, { recursive: true });

// Start serve.ts on the free port.
const serve = spawn('node', ['serve.ts', '--port', String(freePort)], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
let ready = false;
await new Promise<void>((resolveReady, reject) => {
  const onData = (buf: Buffer) => {
    if (buf.toString().includes('game/ is on')) {
      ready = true;
      serve.stdout?.off('data', onData);
      resolveReady();
    }
  };
  serve.stdout?.on('data', onData);
  serve.on('error', reject);
  setTimeout(() => { if (!ready) reject(new Error('serve.ts did not become ready')); }, 10000);
});

try {
  for (const shot of shots) {
    const url = `http://127.0.0.1:${freePort}/${shot.query}`;
    const pngPath = join(outDir, shot.name.replace(/\.jpe?g$/i, '.png'));
    const jpgPath = join(outDir, shot.name);
    if (existsSync(pngPath)) rmSync(pngPath);
    if (existsSync(jpgPath)) rmSync(jpgPath);

    execFileSync(chrome, [
      '--headless=new',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--window-size=1280,720',
      `--virtual-time-budget=8000`,
      `--screenshot=${pngPath}`,
      url,
    ], { stdio: 'ignore' });

    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', pngPath, '--out', jpgPath], { stdio: 'ignore' });
    rmSync(pngPath, { force: true });

    const size = (await import('node:fs')).statSync(jpgPath).size;
    console.log(`${shot.name}: ${Math.round(size / 1024)} KB`);
    if (size > 256 * 1024) console.warn(`  WARNING: ${shot.name} exceeds 256 KB`);
  }
} finally {
  serve.kill();
}
