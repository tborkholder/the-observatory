import { featured, treatment } from '../content/work.mjs';
import { share } from '../content/share.mjs';
import { resumeAsset, pendingText } from '../content/resume.mjs';
import { projectPath } from '../contracts/validate-registry.mjs';
import { origin, aiEngineeringAdditionalAction, pages } from '../content/site.mjs';
import copy from '../content/publicCopy.json' with { type: 'json' };

export const sections = copy.studyHeadings;
const nav = { '/projects/': 'Projects', '/about/': 'About',
  '/ai-engineering/': 'AI Engineering', '/contact/': 'Contact' };
export const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const link = (href, label) => `<a tabindex="0" href="${escape(href)}">${escape(label)}</a>`;
const clock = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v6l4 2"/></svg>';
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
${path === '/' ? `<div class="timeline" role="group" aria-label="Time Machine" hidden>
  <strong>${clock}Time Machine</strong><div class="years"></div>
  <button class="exit" aria-label="Close Time Machine">×</button>
</div>` : ''}
<header><a tabindex="0" class="brand" href="/"><span aria-hidden="true">✦</span> <span>The Observatory</span></a>
<nav aria-label="Main">${navigation}</nav>
${path === '/' ? `<button class="machine" hidden>${clock}Time Machine</button>` : '<a tabindex="0" class="machine" href="/resume/">Résumé</a>'}</header>
<main id="main" tabindex="-1">${body}</main>
<footer><span>© Travis Borkholder</span><a tabindex="0" href="/contact/">Contact</a><a tabindex="0" href="/behind-the-build/"${path === '/behind-the-build/' ? ' aria-current="page"' : ''}>Behind the Build</a></footer>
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

function illustration(art, p) {
  if (art === 'planet') return '<img src="/planet.svg" alt="" width="600" height="480">';
  if (art === 'editor') return `<div class="editor">
    <div><b>✦</b> Dashboard editor <span>Illustration</span></div>
    <aside>▦<br>◫<br>⊞<br>≡</aside>
    <svg viewBox="0 0 320 138" fill="none" stroke="currentColor">
      <path opacity=".2" d="M0 30h320M0 68h320M0 106h320M60 0v138M125 0v138M190 0v138M255 0v138"/>
      <path fill="currentColor" opacity=".12" stroke="none" d="M0 117L33 90 53 98 90 50 127 87 155 77 177 84 215 32 245 59 275 48 320 12V138H0Z"/>
      <path stroke-width="3" d="M0 117L33 90 53 98 90 50 127 87 155 77 177 84 215 32 245 59 275 48 320 12"/>
      <circle cx="215" cy="32" r="6" fill="currentColor"/>
    </svg>
    <i></i><i></i><i></i></div>`;
  if (art === 'components') return `<div class="diagram"><b>Web Components</b>
    <svg viewBox="0 0 300 52" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M150 0v52M36 52V34Q36 26 44 26H256Q264 26 264 34V52"/></svg>
    <div><span>Input</span><span>Button</span><span>Menu</span></div></div>`;
  return `<div class="diagram"><b>${escape(p.category)}</b><div>${p.tags.slice(0,3).map(t => `<span>${escape(t)}</span>`).join('')}</div></div>`;
}

function work(projects, studies) {
  return featured(projects).map(p => {
    const { art, lead, outcome } = treatment(p, studies[p.id]);
    const path = projectPath(p.slug);
    return `<article class="work-row" data-world="${escape(p.id)}">
      <div class="work-title"><div class="label">${p.tags.slice(0, 4).map(escape).join(' · ')}</div>
      <h3>${link(path, p.title)}</h3><p class="role">${escape(p.role)}</p></div>
      <div class="art ${art}-art" aria-hidden="true">${illustration(art, p)}</div>
      <div class="work-copy"><p>${escape(lead)}</p><p class="outcome">${escape(outcome)}</p>
      <a tabindex="0" href="${path}" aria-label="Read case study for ${escape(p.title)}">Read case study →</a></div>
    </article>`;
  }).join('') || '<p>No featured worlds yet.</p>';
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
    <div><p class="welcome" hidden>Welcome to my homepage.</p><p class="label">Travis Borkholder / Software Engineer</p>
    <h1>I build systems.<br><em>And worlds.</em></h1>
    <p>I build reusable tools and interactive applications with JavaScript, Python and Django. I use AI to explore solutions, then test them against real problems.</p>
    <div class="links"><a tabindex="0" class="primary" href="#work">Explore projects <span aria-hidden="true">↓</span></a><a tabindex="0" class="paper" href="/resume/"><svg width="18" height="20" viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 1h9l5 5v13H2zM10 1v6h6M5 11h8M5 15h6"/></svg>Résumé</a></div>
    <div class="terminal" hidden>
      <label for="command">Command</label> <span id="hint">Type help for commands</span>
      <div><input id="command" maxlength="80" autocomplete="off" spellcheck="false" aria-describedby="hint"><button class="run">Run</button></div>
      <span class="feedback" role="status"></span>
    </div></div>
    <div class="sky"><img src="/planet.svg" width="600" height="480" alt="">
    <button class="static-dev" hidden aria-haspopup="dialog">Dev layer</button></div></section>
    <section class="story" hidden><div><span class="label">Present-day interpretation</span><h2></h2></div>
      <div><p class="memory"></p><div class="review">
        <a tabindex="0" href="https://github.com/tborkholder/the-observatory/pull/15">Ambient motion · PR #15</a>
        <a tabindex="0" href="https://github.com/tborkholder/the-observatory/pull/16">Orbit lights · PR #16</a>
      </div></div>
    </section>
    <dialog class="inspector" aria-labelledby="dev-heading">
      <button class="dismiss" autofocus>Close</button>
      <span class="label">Dev layer</span>
      <h2 id="dev-heading">Under the hood</h2>
      <p class="tech"></p>
      <p>The build validates one project registry and generates HTML case studies plus a smaller scene file. Canvas paints the sky. Native buttons keep keyboard focus and touch targets fixed.</p>
      <h3>Snapshot on open</h3><dl></dl>
      <div class="links"><a tabindex="0" href="https://github.com/tborkholder/the-observatory">Source on GitHub</a>
      <a tabindex="0" href="/behind-the-build/">Behind the Build</a></div>
    </dialog>
    <template id="explorer">
      <section class="chart" aria-label="Project star chart">
        <div class="stage">
          <canvas aria-hidden="true"></canvas>
          <span class="creator">The Creator</span>
        </div>
        <div class="chart-tools">
          <button class="motion">Pause motion</button>
          <span class="stationary">Motion reduced by system</span>
          <button class="dev" aria-haspopup="dialog">Dev layer</button>
        </div>
        <div class="paging">
          <button class="previous">Previous</button>
          <span class="count"></span>
          <button class="next">Next</button>
        </div>
        <button class="reset">Reset selection</button>
        <span class="announcement" role="status"></span>
      </section>
      <dialog class="selection" id="selected-world" aria-labelledby="project-heading">
        <button class="dismiss" autofocus>Close</button>
        <span class="label"></span>
        <h2 id="project-heading"></h2>
        <p class="summary"></p>
        <p class="role"></p>
        <a tabindex="0" class="primary">View case study →</a>
      </dialog>
    </template>
    <section id="work" tabindex="-1"><div class="work-head"><h2>Selected work</h2><a tabindex="0" href="/projects/">All projects →</a></div>
    ${work(projects, studies)}</section>
    <section class="invitations" aria-label="Explore the process">
      <div><h2><a tabindex="0" href="/ai-engineering/">How I work with AI →</a></h2>
      <p>I set scope and architecture, validate the results and decide what to merge. ChatGPT helps plan and review. Codex implements changes and runs tests.</p></div>
      <div class="invite" hidden><h2><button>From FTP to AI →</button></h2>
      <p>Try five versions of this page and see how the tools I use have changed.</p></div>
    </section>`);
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
