import { validateScene, present, initial, restore, transition } from './model.mjs';
import { currentURL, eras, navigate, timeline } from './time.mjs';
import { layout, artwork } from './layout.mjs';
import { scheduler } from './motion.mjs';
import { renderer } from './render.mjs';

async function load() {
  const response = await fetch('/observatory/scene.json', {
    credentials: 'omit', mode: 'same-origin', redirect: 'error'
  });
  if (!response.ok) throw Error('Scene unavailable');
  return validateScene(await response.json());
}

const inspector = document.querySelector('.inspector');
const dialogs = typeof inspector.showModal === 'function';
let snapshot = () => ({ Chart: 'Static illustration' });

function inspect(trigger) {
  const era = document.body.dataset.era ?? 'Today';
  inspector.querySelector('.tech').textContent = eras.get(era).tech;
  const list = inspector.querySelector('dl');
  list.replaceChildren();
  const values = { Viewport: innerWidth + ' × ' + innerHeight,
    'System motion': window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'Reduced' : 'No reduction detected',
    ...snapshot() };
  for (const [key, value] of Object.entries(values)) {
    const term = document.createElement('dt'), description = document.createElement('dd');
    term.textContent = key;
    description.textContent = value;
    list.append(term, description);
  }
  openPanel(inspector, trigger);
}

function openPanel(panel, trigger) {
  trigger.focus({ preventScroll: true });
  panel.showModal();
  panel.scrollTop = 0;
}

const staticDev = document.querySelector('.static-dev');
if (dialogs) {
  inspector.querySelector('.dismiss').addEventListener('click', () => inspector.close());
  staticDev.addEventListener('click', () => inspect(staticDev));
  timeline(inspect, () => {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  });
}

function enhance(worlds) {
  if (!worlds.length || !dialogs) return;
  const sky = document.querySelector('.sky');
  const fallback = sky.querySelector('img');
  const fragment = document.querySelector('#explorer').content.cloneNode(true);
  const find = selector => fragment.querySelector(selector);
  const chart = find('.chart'), stage = find('.stage'), panel = find('.selection');
  const canvas = find('canvas'), pause = find('.motion'), reduced = find('.stationary');
  const paging = find('.paging');
  const reset = find('.reset'), previous = find('.previous'), next = find('.next');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = renderer(canvas);
  const listeners = new AbortController();
  const buttons = new Map();
  const observable = typeof IntersectionObserver === 'function';
  let sizeObserver, visibilityObserver, geometry, page, dpr, paused = false;
  let elapsed = 0, onscreen = false, active = true;
  const outcomes = new Map(Array.from(document.querySelectorAll('[data-world]'), row =>
    [row.dataset.world, row.querySelector('.outcome').textContent]));
  let selected = restore(worlds, currentURL());

  function fallbackMode() {
    const focused = chart.contains(document.activeElement) || panel.contains(document.activeElement);
    listeners.abort();
    schedule({ ready: false });
    sizeObserver?.disconnect();
    visibilityObserver?.disconnect();
    snapshot = () => ({ Chart: 'Static illustration' });
    const inspecting = inspector.open;
    if (inspecting) inspector.close();
    if (panel.open) panel.close();
    chart.remove();
    panel.remove();
    staticDev.hidden = fallback.hidden = false;
    if (inspecting) staticDev.focus();
    else if (focused) document.querySelector('.hero .primary').focus({ preventScroll: true });
  }
  function safe(fn) {
    return (...args) => {
      if (listeners.signal.aborted) return;
      try { fn(...args); } catch { fallbackMode(); }
    };
  }
  function listen(target, type, fn) {
    target.addEventListener(type, safe(fn), { signal: listeners.signal });
  }
  const schedule = scheduler(safe(time => {
    elapsed = time;
    draw(geometry, page, selected, dpr, elapsed, document.body.dataset.era);
  }),
    fn => requestAnimationFrame(fn), id => cancelAnimationFrame(id));

  function resize() {
    stage.style.minHeight = '';
    const { width, height } = stage.getBoundingClientRect();
    for (const world of worlds) {
      const { marker, minWidth } = artwork(world, width);
      const button = buttons.get(world.id);
      button.style.paddingTop = (marker * 2) + 'px';
      button.style.minWidth = minWidth + 'px';
    }
    const sizes = new Map();
    for (const [id, button] of buttons) {
      const { width, height } = button.getBoundingClientRect();
      sizes.set(id, { width, height });
    }
    geometry = layout(worlds, sizes, width, height);
    if (!geometry) throw Error('Insufficient space');
    stage.style.minHeight = geometry.height + 'px';
    dpr = devicePixelRatio;
    update();
  }

  function update(announce = false) {
    const index = worlds.findIndex(w => w.id === selected);
    const world = worlds[index];
    page = geometry.pages[Math.floor(index / geometry.capacity)];
    const focused = document.activeElement;
    for (const [id, button] of buttons) {
      const slot = page.find(p => p.world.id === id);
      button.style.visibility = slot ? 'visible' : 'hidden';
      button.setAttribute('aria-pressed', String(selected === id));
      button.style.left = (slot?.left ?? 0) + 'px';
      button.style.top = (slot?.top ?? 0) + 'px';
    }
    panel.querySelector('.label').textContent = 'Selected · ' + world.category.replace('-', ' ') +
      ' · ' + world.status.replace('-', ' ');
    panel.querySelector('h2').textContent = world.title;
    panel.querySelector('.summary').textContent = outcomes.get(world.id) ?? world.summary;
    panel.querySelector('.role').textContent = 'Role · ' + world.role;
    panel.querySelector('a').href = world.path;
    chart.querySelector('.count').textContent = (index + 1) + ' / ' + worlds.length;
    const canReset = selected !== initial(worlds) || currentURL().searchParams.has('world');
    paging.hidden = geometry.pages.length === 1;
    reset.hidden = !canReset;
    if (announce) chart.querySelector('.announcement').textContent = 'Selected ' + world.title;
    if ((focused === reset && reset.hidden) || (paging.hidden && paging.contains(focused)) ||
        (stage.contains(focused) && focused.style.visibility === 'hidden')) {
      buttons.get(selected).focus({ preventScroll: true });
    }
    draw(geometry, page, selected, dpr, elapsed, document.body.dataset.era);
  }

  function select(action) {
    const change = transition(worlds, selected, currentURL(), action);
    if (!change) return;
    navigate(change.url);
    selected = change.id;
    update(true);
  }
  function motion() {
    const focused = document.activeElement === pause;
    pause.hidden = !observable || media.matches;
    reduced.hidden = !media.matches;
    pause.classList.toggle('resume', paused);
    pause.textContent = paused ? 'Resume motion' : 'Pause motion';
    pause.setAttribute('aria-label', pause.textContent);
    schedule({ paused, reduced: media.matches });
    if (focused && pause.hidden) buttons.get(selected).focus({ preventScroll: true });
  }

  safe(() => {
    for (const world of worlds) {
      const button = document.createElement('button');
      button.className = 'world';
      button.setAttribute('aria-controls', 'selected-world');
      button.textContent = world.title;
      button.setAttribute('aria-haspopup', 'dialog');
      listen(button, 'click', () => {
        select({ id: world.id });
        openPanel(panel, button);
      });
      buttons.set(world.id, button);
      stage.append(button);
    }
    listen(find('.dismiss'), 'click', () => panel.close());
    listen(find('.dev'), 'click', event => inspect(event.currentTarget));
    listen(panel.querySelector('a'), 'click', () => panel.close());
    listen(window, 'erachange', resize);
    listen(previous, 'click', () => select({ step: -1 }));
    listen(next, 'click', () => select({ step: 1 }));
    listen(reset, 'click', () => select({ reset: true }));
    listen(pause, 'click', () => { paused = !paused; motion(); });
    listen(media, 'change', motion);
    listen(document, 'visibilitychange', () => schedule({ visible: !document.hidden }));
    listen(window, 'pagehide', () => { active = false; schedule({ active }); });
    listen(window, 'pageshow', () => {
      selected = restore(worlds, currentURL());
      active = true;
      schedule({ active, visible: !document.hidden });
      motion();
      resize();
    });
    listen(window, 'popstate', () => {
      selected = restore(worlds, currentURL());
      update();
    });
    listen(window, 'resize', resize);
    listen(canvas, 'contextlost', fallbackMode);
    chart.classList.add('preparing');
    sky.append(chart);
    document.querySelector('.hero').after(panel);
    motion();
    resize();
    chart.classList.remove('preparing');
    staticDev.hidden = fallback.hidden = true;
    if (typeof ResizeObserver === 'function') {
      sizeObserver = new ResizeObserver(safe(resize));
      sizeObserver.observe(stage);
      for (const button of buttons.values()) sizeObserver.observe(button);
    }
    if (observable) {
      visibilityObserver = new IntersectionObserver(safe(entries => {
        onscreen = entries.at(-1).isIntersecting;
        schedule({ onscreen });
      }));
      visibilityObserver.observe(stage);
    }
    snapshot = () => {
      const reasons = [paused && 'user pause', media.matches && 'system reduction',
        !observable && 'no visibility observer', observable && !onscreen && 'offscreen',
        (!active || document.hidden) && 'inactive page'].filter(Boolean);
      return { 'Canvas pixels': canvas.width + ' × ' + canvas.height,
        'Visible / total worlds': page.length + ' / ' + worlds.length,
        Motion: reasons.length ? 'Still · ' + reasons.join(', ') : 'Running · 30 fps cap' };
    };
    schedule({ active: true, visible: !document.hidden, ready: true });
  })();
}

// Blocked data, bad schemas and unsupported APIs leave the independent HTML in place.
load().then(present).then(enhance).catch(() => {}).finally(() => {
  staticDev.hidden = !dialogs || !!document.querySelector('.chart');
});
