import { mkdirSync, writeFileSync, rmSync, lstatSync } from 'node:fs';
import { files, routes } from './candidate.mjs';

// All records and rendered links checked before touching the disposable tree.
// Write the entry point last so an interrupted write cannot look complete.
const out = new URL('../dist', import.meta.url);
if (lstatSync(out, { throwIfNoEntry: false })?.isSymbolicLink()) throw Error('Refusing linked dist');
rmSync(out, { recursive: true, force: true });
try {
  for (const [name, body] of files) {
    if (name === 'index.html') continue;
    const file = new URL('../dist/' + name, import.meta.url);
    mkdirSync(new URL('.', file), { recursive: true });
    writeFileSync(file, body);
  }
  writeFileSync(new URL('../dist/index.html', import.meta.url), files.get('index.html'));
} catch (error) {
  rmSync(out, { recursive: true, force: true });
  throw error;
}
console.log(`Built ${routes.length} routes plus 404 in dist/`);
