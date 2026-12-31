import { preview } from './preview-server.mjs';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { root, snapshot, verify, revision } from './artifact.mjs';

const review = process.argv[2] === '--review';
const index = review ? 5 : 2;
const port = process.argv[index] ?? (review ? '4174' : '4173');
if (!/^\d+$/.test(port) || Number(port) > 65535 || process.argv.length > index + 1) {
  console.error('Choose one integer port from 0 to 65535. Use 0 for a free port.');
  process.exit(1);
}

const dist = join(root, 'dist');
if (!review && !existsSync(dist)) {
  console.error('Missing dist. Run npm run build first.');
  process.exit(1);
}
const files = review ? verify(process.argv[3], revision(), process.argv[4]) : snapshot(dist);
const server = preview(files);

server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${port} is busy. Stop your own preview with Ctrl+C or choose a free port (0 for automatic).`);
  process.exitCode = 1;
});
server.listen(Number(port), '127.0.0.1', () => {
  console.log('Preview at http://127.0.0.1:' + server.address().port + '/');
});
