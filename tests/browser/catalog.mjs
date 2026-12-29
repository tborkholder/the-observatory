import { copySite, omitStoryLinks } from '../fixture-site.mjs';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { synthetic } from '../worlds.mjs';

export async function withCatalog(count, run) {
  const original = readFileSync('dist/observatory/scene.json', 'utf8');
  const cwd = mkdtempSync(join(tmpdir(), 'chart-'));
  let server;
  try {
    copySite(cwd);
    omitStoryLinks(cwd);
    for (const [name, value] of Object.entries(synthetic(count))) {
      writeFileSync(join(cwd, 'src/content', name + '.json'), JSON.stringify(value));
    }
    execFileSync(process.execPath, ['scripts/build.mjs'], { cwd });
    server = spawn(process.execPath, ['scripts/preview.mjs', '0'], { cwd });
    const [line] = await once(server.stdout, 'data');
    const url = line.toString().trim().split(' ').at(-1);
    await run(url, JSON.parse(readFileSync(join(cwd, 'dist/observatory/scene.json'))).worlds);
    if (original !== readFileSync('dist/observatory/scene.json', 'utf8')) throw Error('Public scene changed');
  } finally {
    if (server && server.exitCode === null) {
      const closed = once(server, 'close');
      server.kill();
      await closed;
    }
    rmSync(cwd, { recursive: true, force: true });
  }
}
