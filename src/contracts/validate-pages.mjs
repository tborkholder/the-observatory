import { destinations } from '../content/site.mjs';
import { reviewedResume } from '../content/resume.mjs';

const paths = ['/about/', '/resume/', '/contact/', '/behind-the-build/'];

function requireValid(condition) {
  if (!condition) throw Error('Invalid professional page content or destination');
}

function fields(value, names) {
  requireValid(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key)));
}

function text(value) {
  requireValid(typeof value === 'string' && value.trim() &&
    !/[<>\x00-\x1f]|\[[^\]]*\]\(|\*\*|__|`|^#{1,6} /.test(value));
}

export function validatePages(pages, ai, projectRoutes) {
  fields(pages, paths);
  const routes = new Set(['/', '/projects/', '/ai-engineering/', ...paths, ...projectRoutes]);
  const sources = new Set(Object.values(destinations));
  requireValid(sources.size === Object.keys(destinations).length);

  function action(item, seen, kind) {
    fields(item, ['label', 'href', 'kind']);
    text(item.label);
    requireValid(item.kind === kind && !seen.has(item.href));
    seen.add(item.href);
    if (kind === 'download') requireValid(item.href === reviewedResume.href);
    else requireValid(routes.has(item.href) || sources.has(item.href));
  }

  action(ai, new Set(), 'link');
  requireValid(ai.href === '/behind-the-build/');
  for (const [path, page] of Object.entries(pages)) {
    fields(page, ['title', 'description', 'intro', 'actions', 'sections']);
    [page.title, page.description, page.intro].forEach(text);
    requireValid(Array.isArray(page.actions) && page.actions.length &&
      Array.isArray(page.sections) && page.sections.length);
    const seen = new Set([path]);
    const primary = path === '/resume/' ? 'download' : 'primary';
    page.actions.forEach((item, i) => action(item, seen, i ? 'link' : primary));
    if (path === '/contact/') requireValid(page.actions[0].href === destinations['Travis Borkholder on LinkedIn']);
    if (path === '/behind-the-build/') requireValid(page.actions[0].href === destinations['Source on GitHub']);
    const headings = new Set([page.title]);
    for (const section of page.sections) {
      fields(section, ['heading', 'paragraphs', 'items', 'links']);
      text(section.heading);
      requireValid(!headings.has(section.heading));
      headings.add(section.heading);
      const { paragraphs, items, links } = section;
      requireValid([paragraphs, items, links].every(Array.isArray) &&
        (paragraphs.length || items.length || links.length));
      paragraphs.forEach(text);
      items.forEach(text);
      for (const item of links) {
        action(item, seen, 'link');
        if (sources.has(item.href)) requireValid(item.href === destinations['Behind the Build — ' + item.label]);
      }
    }
    if (path === '/behind-the-build/') {
      for (const [key, href] of Object.entries(destinations)) {
        if (key.startsWith('Behind the Build — ')) requireValid(seen.has(href));
      }
    }
  }
}
