import { appendFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root, paths, pack, verify, revision } from './artifact.mjs';

const [command, folder, digest] = process.argv.slice(2);
const commit = revision();
if (command === 'pack') {
  const { files } = await import('./candidate.mjs');
  const name = 'observatory-' + commit;
  const directory = join(mkdtempSync(join(tmpdir(), 'observatory-')), name);
  const run = process.env.GITHUB_RUN_ID;
  const pr = process.env.REVIEW_PR || null;
  const hash = pack(join(root, 'dist'), directory, files, { commit, run, pr });
  const summary = `Tested checkout: ${commit}\n\nArtifact: ${name}\n\nManifest SHA-256: ${hash}\n`;
  console.log(summary);
  if (process.env.GITHUB_ACTIONS === 'true') {
    appendFileSync(process.env.GITHUB_OUTPUT, `name=${name}\nfolder=${directory}\n`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  } else console.log('Review folder:', directory);
} else if (command === 'list') {
  console.log(['manifest.json', ...paths.map(path => 'dist/' + path)].join('\n'));
} else if (command === 'verify' && folder && digest) {
  const files = verify(folder, commit, digest);
  console.log(`Verified ${files.size} files for ${commit}`);
} else {
  throw Error('Expected pack, list, or verify <review-folder> <manifest-sha256>');
}
