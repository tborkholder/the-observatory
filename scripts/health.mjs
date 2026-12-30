// Own the listener so even negative probes cannot be aimed at a user service.
import { once } from 'node:events';
import { join } from 'node:path';
import { root, snapshot, verify } from './artifact.mjs';
import { preview } from './preview-server.mjs';
import { smoke } from './smoke.mjs';

const inputs = process.argv.slice(2);
if (inputs.length && inputs.length !== 3) throw Error('Expected no arguments or folder commit manifest-sha256');
const files = inputs.length ? verify(...inputs) : snapshot(join(root, 'dist'));
const server = preview(files).listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  await smoke('http://127.0.0.1:' + server.address().port, files);
  console.log('Disposable preview health passed for', files.size, 'files');
} finally {
  server.close();
}
