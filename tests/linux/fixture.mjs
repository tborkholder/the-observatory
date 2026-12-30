import { dirname, join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { laboratory } from '../../scripts/installation.mjs';
import { pack } from '../../scripts/artifact.mjs';
import { files } from '../../scripts/candidate.mjs';

export async function active() {
  const lab = laboratory();
  const dist = join(lab.lab, 'dist');
  for (const [path, data] of files) {
    mkdirSync(dirname(join(dist, path)), { recursive: true });
    writeFileSync(join(dist, path), data);
  }
  function install(label) {
    const commit = label.repeat(40);
    const input = join(lab.lab, label);
    const digest = pack(dist, input, files, { commit });
    return lab.install(input, commit, digest, label);
  }
  const a = install('a');
  const b = install('b');
  await lab.begin(a, null)(release => lab.validate(release));
  return { ...lab, a, b };
}
