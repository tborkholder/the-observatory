import { share } from '../content/share.mjs';
import { resumeAsset, pendingText } from '../content/resume.mjs';
import { projectPath } from '../contracts/validate-registry.mjs';
import { origin, aiEngineeringAdditionalAction, pages } from '../content/site.mjs';
import copy from '../content/publicCopy.json' with { type: 'json' };

export const sections = copy.studyHeadings;
const nav = { '/': 'Home', '/projects/': 'Projects', '/about/': 'About',
  '/ai-engineering/': 'AI Engineering', '/resume/': 'Résumé', '/contact/': 'Contact' };
export const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const link = (href, label) => `<a tabindex="0" href="${escape(href)}">${escape(label)}</a>`;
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
<link rel="icon" type="image/svg+xml" href="/planet.svg">
<title>${escape(title)} · Travis Borkholder</title>
<meta name="description" content="${escape(description)}">
${path === '/404.html' ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${origin}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="The Observatory">
<meta property="og:url" content="${origin}${path}">
<meta property="og:title" content="${escape(title)} · Travis Borkholder">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${origin}/${share.path}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="${share.width}">
<meta property="og:image:height" content="${share.height}">
<meta property="og:image:alt" content="${escape(share.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escape(title)} · Travis Borkholder">
<meta name="twitter:description" content="${escape(description)}">
<meta name="twitter:image" content="${origin}/${share.path}">
<meta name="twitter:image:alt" content="${escape(share.alt)}">`}
<link rel="stylesheet" href="/site.css">
${path === '/' ? '<script type="module" src="/observatory/entry.mjs"></script>' : ''}
</head>
<body>
<a tabindex="0" class="skip" href="#main">Skip to content</a>
<header><a tabindex="0" class="brand" href="/"><span aria-hidden="true">✦</span> <span>The Observatory</span></a>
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

function evidence(items) {
  if (!items.length) return '';
  return `<section class="evidence"><h2>Evidence</h2>
    <ul>${items.map((e, i) => `<li>
      <strong>${escape(copy.evidenceLabels[e.basis])}</strong>
      <p id="claim-${i}">${escape(e.claim)}</p>
      <span>${escape(e.versionOrDate)}</span>
      ${e.source ? `<a tabindex="0" id="source-${i}" aria-labelledby="source-${i} claim-${i}" href="${escape(e.source)}">View evidence</a>` : ''}
    </li>`).join('')}</ul></section>`;
}

function detail(p, study) {
  return `<article class="study">
    <a tabindex="0" href="/projects/">← All projects</a>
    <div class="study-intro">
      ${metadata(p)}<h1>${escape(p.title)}</h1>
      <p class="study-summary">${escape(p.summary)}</p>
      <p class="study-role">Role · ${escape(p.role)}</p>
      <ul class="tags">${p.tags.map(tag => `<li>${escape(tag)}</li>`).join('')}</ul>
      ${p.links.length ? `<div class="links">${p.links.map(l => link(l.href, l.label)).join('')}</div>` : ''}
    </div>
    <div class="study-body">
      <div class="narrative">${Object.entries(sections).map(([key, label]) =>
        `<section><h2>${escape(label)}</h2><p>${escape(study[key])}</p></section>`).join('')}</div>
      ${evidence(p.evidence)}
    </div></article>`;
}

function actions(items) {
  const links = items.map(({ label, href, kind }) => {
    if (kind === 'link') return link(href, label);
    if (kind === 'download' && !resumeAsset) return `<p>${escape(pendingText)}</p>`;
    const download = kind === 'download'
      ? ` download="${escape(resumeAsset.downloadName)}" type="${escape(resumeAsset.mediaType)}" aria-describedby="pdf-info"`
      : '';
    const button = `<a tabindex="0" class="primary" href="${escape(href)}"${download}>${escape(label)}</a>`;
    return download ? `<div>${button}<p id="pdf-info">${escape(resumeAsset.label)}</p></div>` : button;
  }).join('');
  return links ? `<div class="links">${links}</div>` : '';
}

function professional(path, page) {
  const list = path === '/behind-the-build/' ? 'ol' : 'ul';
  return `<article class="professional">
    <h1>${escape(page.title)}</h1>
    <p class="study-summary">${escape(page.intro)}</p>
    ${actions(page.actions)}
    ${page.sections.map(({ heading, paragraphs, items, links }) => `<section>
      <h2>${escape(heading)}</h2>
      ${paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}
      ${items.length ? `<${list}>${items.map(i => `<li>${escape(i)}</li>`).join('')}</${list}>` : ''}
      ${actions(links)}
    </section>`).join('')}
  </article>`;
}

function collection(projects, ai) {
  const integrated = projects.filter(p => p.category === 'ai-engineering');
  const assisted = projects.filter(p => p.category !== 'ai-engineering' && p.tags.includes('AI-assisted development'));
  return `<h1>AI Engineering</h1>
    ${ai.paragraphs.map(text => `<p class="collection-intro">${escape(text)}</p>`).join('')}
    <section class="collection"><h2>${escape(ai.assistedHeading)}</h2>
      ${list(assisted, escape(ai.assistedEmpty), 'h3')}</section>
    <section class="collection"><h2>${escape(ai.integratedHeading)}</h2>
      ${list(integrated, escape(ai.integratedEmpty), 'h3')}</section>
    ${actions([aiEngineeringAdditionalAction])}`;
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
  add('/ai-engineering/', 'AI Engineering', copy.aiEngineering.description, collection(projects, copy.aiEngineering));
  for (const p of projects) {
    add(projectPath(p.slug), p.title + ' | Case study', p.summary, detail(p, studies[p.id]));
  }
  for (const [path, page] of Object.entries(pages)) {
    add(path, page.title, page.description, professional(path, page));
  }
  add('/404.html', 'Page not found', 'This address does not match a page in the Observatory.',
    '<p class="label">404</p><h1>Page not found</h1><p>Try the <a tabindex="0" href="/projects/">project index</a> or <a tabindex="0" href="/">return home</a>.</p>');
  return new Map([...docs].map(([path, { title, description, body }]) => [
    path, document(path, titles.resolve(title, path), descriptions.resolve(description, path), body)
  ]));
}
