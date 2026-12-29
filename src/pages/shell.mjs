import { projectPath } from '../contracts/validate-registry.mjs';
import { origin, destinations, pages } from '../content/site.mjs';

export const sections = {
  problem: 'The problem', design: 'Design', implementation: 'Implementation',
  tradeoffs: 'Trade-offs', limitations: 'Limitations'
};
const nav = { '/': 'Home', '/projects/': 'Projects', '/about/': 'About',
  '/ai-engineering/': 'AI Engineering', '/resume/': 'Résumé', '/contact/': 'Contact' };
export const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const link = (href, label) => `<a tabindex="0" href="${escape(href)}">${escape(label)}</a>`;
const source = label => link(destinations[label], label);
const metadata = p => `<span class="label">${escape(p.category.replace('-', ' '))} · ${escape(p.status.replace('-', ' '))}</span>`;

function document(path, title, description, body) {
  const navigation = Object.entries(nav).map(([url, label]) => {
    const current = path === url ? 'page' : url === '/projects/' && path.startsWith(url) ? 'location' : '';
    return `<a tabindex="0" href="${url}"${current ? ` aria-current="${current}"` : ''}>${label}</a>`;
  }).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${escape(title)} · Travis Borkholder</title>
<meta name="description" content="${escape(description)}">
${path === '/404.html' ? '' : `<link rel="canonical" href="${origin}${path}">`}
<link rel="stylesheet" href="/site.css">
${path === '/' ? '<script type="module" src="/observatory/entry.mjs"></script>' : ''}
</head>
<body>
<a tabindex="0" class="skip" href="#main">Skip to content</a>
<header><a tabindex="0" class="brand" href="/"><span aria-hidden="true">✦</span> The Observatory</a>
<nav aria-label="Main">${navigation}</nav></header>
<main id="main" tabindex="-1">${body}</main>
<footer><span>© Travis Borkholder</span><a tabindex="0" href="/behind-the-build/"${path === '/behind-the-build/' ? ' aria-current="page"' : ''}>Behind the Build</a></footer>
</body>
</html>`;
}

function list(projects, empty, heading = 'h2') {
  if (!projects.length) return `<p>${empty}</p>`;
  return `<ul class="worlds">${projects.map(p => `<li>
    ${metadata(p)}
    <${heading}>${link(projectPath(p.slug), p.title)}</${heading}>
    <p>${escape(p.summary)}</p><p class="role">Role · ${escape(p.role)}</p>
  </li>`).join('')}</ul>`;
}

function detail(p, study) {
  return `<article><a tabindex="0" href="/projects/">← All projects</a>
    <h1>${escape(p.title)}</h1>${metadata(p)}
    <p>${escape(p.summary)}</p><p>Role · ${escape(p.role)}<br>${escape(p.tags.join(' · '))}</p>
    ${Object.entries(sections).map(([key, label]) => `<h2>${label}</h2><p>${escape(study[key])}</p>`).join('')}
    ${p.evidence.length ? '<h2>Evidence</h2>' : ''}
    ${p.evidence.map(e => `<p><strong>${escape(e.basis)} · ${escape(e.versionOrDate)}</strong><br>
      ${escape(e.claim)} ${e.source ? link(e.source, 'View evidence') : ''}</p>`).join('')}
    <div class="links">${p.links.map(l => link(l.href, l.label)).join('')}</div></article>`;
}

// Reserve authored values before qualifying duplicates, independent of registry order.
function distinctMetadata() {
  const reserved = new Set();
  const duplicates = new Set();
  return {
    register(text) {
      const value = text.trim().replace(/\s+/g, ' ');
      if (reserved.has(value)) duplicates.add(value);
      reserved.add(value);
      return value;
    },
    resolve(value, path) {
      if (!duplicates.has(value)) return value;
      let candidate = value + ' · ' + path;
      while (reserved.has(candidate)) candidate += ' · ' + path;
      return candidate;
    }
  };
}

export function render(projects, studies) {
  const docs = new Map();
  const titles = distinctMetadata(), descriptions = distinctMetadata();
  function add(path, title, description, body) {
    if (docs.has(path)) throw Error('Duplicate route: ' + path);
    docs.set(path, { title: titles.register(title), description: descriptions.register(description), body });
  }
  const focus = 'I’m Travis Borkholder, a software engineer and creator working at the intersection of software architecture and creative technology.';
  add('/', 'The Observatory', focus, `<section class="hero">
    <div><p class="label">Travis Borkholder · Software Engineer &amp; Creator</p>
    <h1>I build systems.<br><em>And worlds.</em></h1>
    <p>Explore the engineering behind my projects, from software architecture to creative technology.</p>
    <div class="links"><a tabindex="0" class="primary" href="/projects/">View projects →</a><a tabindex="0" href="/resume/">Résumé</a></div></div>
    <div class="sky"><img src="/planet.svg" width="600" height="480" alt=""></div></section>
    <template id="explorer">
      <section class="chart" aria-label="Project star chart">
        <div class="stage">
          <canvas aria-hidden="true"></canvas>
          <span class="creator">The Creator</span>
        </div>
        <div class="chart-tools">
          <button class="motion">Pause motion</button>
          <span class="stationary">Motion reduced by system</span>
          <button class="reset">Reset selection</button>
        </div>
      </section>
      <section class="selection" id="selected-world" aria-label="Selected project">
        <div>
          <span class="label"></span>
          <h2></h2>
          <p class="summary"></p>
          <p class="role"></p>
        </div>
        <div class="actions">
          <a tabindex="0" class="primary">View case study →</a>
          <div class="paging">
            <button class="previous">Previous</button>
            <span class="count"></span>
            <button class="next">Next</button>
          </div>
        </div>
        <span class="announcement" role="status"></span>
      </section>
    </template>
    <section><h2>Featured worlds</h2>${list(projects.filter(p => p.featured), 'No featured worlds yet.', 'h3')}</section>`);
  add('/projects/', 'Projects', 'Browse every project world and its engineering case study.',
    '<h1>Projects</h1>' + list(projects, 'No project case studies are available yet.'));
  add('/ai-engineering/', 'AI Engineering', 'Project case studies about building with AI.',
    '<h1>AI Engineering</h1>' + list(projects.filter(p => p.category === 'ai-engineering'),
      'AI engineering projects are planned. No case studies are available yet.'));
  for (const p of projects) {
    add(projectPath(p.slug), p.title + ' | Case study', p.summary, detail(p, studies[p.id]));
  }
  const extras = {
    '/about/': link('/projects/', 'Browse projects'),
    '/contact/': source('Travis Borkholder on LinkedIn'),
    '/resume/': link('/projects/', 'Explore projects'),
    '/behind-the-build/': Object.keys(destinations).filter(label => !label.includes('LinkedIn')).map(source).join('')
  };
  for (const [path, [title, ...paragraphs]] of Object.entries(pages)) {
    add(path, title, paragraphs[0], `<article><h1>${title}</h1>${paragraphs.map(t => `<p>${escape(t)}</p>`).join('')}
      <div class="links">${extras[path]}</div></article>`);
  }
  add('/404.html', 'Page not found', 'This address does not match a page in the Observatory.',
    '<p class="label">404</p><h1>Page not found</h1><p>Try the <a tabindex="0" href="/projects/">project index</a> or <a tabindex="0" href="/">return home</a>.</p>');
  return new Map([...docs].map(([path, { title, description, body }]) => [
    path, document(path, titles.resolve(title, path), descriptions.resolve(description, path), body)
  ]));
}
