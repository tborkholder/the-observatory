import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { reviewedResume } from '../src/content/resume.mjs';

export function copySite(cwd) {
  for (const dir of ['src', 'scripts']) cpSync(dir, join(cwd, dir), { recursive: true });
  cpSync('public/observatory.png', join(cwd, 'public/observatory.png'));
  cpSync(reviewedResume.sourcePath, join(cwd, reviewedResume.sourcePath));
}

// Synthetic catalogs replace the real stories. Remove only references to those
// stories in the temporary page copy so production validation stays strict.
export function omitStoryLinks(cwd) {
  const file = join(cwd, 'src/content/professional.json');
  const data = JSON.parse(readFileSync(file));
  for (const page of Object.values(data.pages)) {
    const keep = item => !/^\/projects\/.+/.test(item.href);
    page.actions = page.actions.filter(keep);
    for (const section of page.sections) section.links = section.links.filter(keep);
  }
  writeFileSync(file, JSON.stringify(data));
}
