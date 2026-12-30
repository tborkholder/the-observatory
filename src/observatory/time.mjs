// These are current reflections, separate from both the project catalog and themes.
export const eras = new Map([
  ['1990s', {
    title: 'Discovery',
    note: 'I remember the thrill of sending HTML by FTP to a free subdomain. A file on my computer became a page someone else could visit.',
    tech: 'The sky uses a smaller canvas stretched with pixelated scaling. The prompt recognizes a fixed list of words and calls the same actions as the buttons.'
  }],
  ['2000s', {
    title: 'Expression',
    note: 'I animated by hand in the Flash MX days and customized MySpace pages. The fun was making a familiar space feel like my own.',
    tech: 'CSS gradients and highlights give the stage its glass finish. Canvas draws the lights without a plug-in, so you can still select the text and follow ordinary links.'
  }],
  ['2010s', {
    title: 'Adaptation',
    note: 'A small screen makes me choose what comes first. Here, you can find my work and résumé before you reach the chart.',
    tech: 'The editorial grid folds into one column. The chart measures real button labels and pages the worlds when touch targets would collide.'
  }],
  ['2020s', {
    title: 'Architecture',
    note: 'I kept solving the same interface problems in different Django apps. Galaxy Engine grew out of wanting to solve them once and reuse the components.',
    tech: 'A single registry supplies the project pages, illustrations and chart identities. The workspace changes the presentation while keeping those IDs and links intact.'
  }],
  ['Today', {
    title: 'The AI era',
    note: 'I can ask AI to make this sky feel alive. I still have to decide what should stay still. The lights travel along the orbits while the buttons stay under your pointer.',
    tech: 'A single animation clock changes the canvas without moving the controls. Browser tests compare the light at two positions and check that the focus and button bounds stay fixed.'
  }]
]);

export function eraFrom(url) {
  const values = url.searchParams.getAll('era');
  return values.length === 1 && eras.has(values[0]) ? values[0] : null;
}

const commands = new Map([
  ['about', '/about/'], ['contact', '/contact/'], ['projects', '/projects/'],
  ['resume', '/resume/'], ['résumé', '/resume/'], ['exit', 'exit'], ['help', 'help'], ['dev', 'dev']
]);
export const command = text => commands.get(text.trim().toLowerCase()) ?? null;

export function timeline(inspect) {
  const find = selector => document.querySelector(selector);
  const machine = find('.machine'), invite = find('.invite'), bar = find('.timeline');
  const story = find('.story'), terminal = find('.terminal'), field = find('#command');
  const choices = new Map();
  for (const key of eras.keys()) {
    const button = document.createElement('button');
    button.textContent = key;
    choices.set(key, button);
    button.addEventListener('click', () => change(key));
    find('.years').append(button);
  }

  function render(focus = false) {
    const key = eraFrom(new URL(location.href));
    const era = eras.get(key);
    const active = document.activeElement;
    const restore = bar.contains(active) || terminal.contains(active) || invite.contains(active) || active === machine;
    if (!terminal.hidden && key !== '1990s') {
      field.value = '';
      find('.feedback').textContent = '';
    }
    if (key) document.body.dataset.era = key;
    else delete document.body.dataset.era;
    machine.hidden = invite.hidden = !!key;
    bar.hidden = story.hidden = !key;
    terminal.hidden = key !== '1990s';
    find('.welcome').hidden = terminal.hidden;
    find('.review').hidden = key !== 'Today';
    find('.story h2').textContent = era?.title ?? '';
    find('.memory').textContent = era?.note ?? '';
    find('.tech').textContent = (era ?? eras.get('Today')).tech;
    for (const [id, button] of choices) button.setAttribute('aria-pressed', String(key === id));
    window.dispatchEvent(new Event('erachange'));
    if (focus || restore) {
      const target = choices.get(key) ?? machine;
      target.focus({ preventScroll: true });
      if (focus) target.scrollIntoView({ block: 'nearest' });
    }
  }

  function change(key) {
    const url = new URL(location.href);
    if (key === eraFrom(url)) return;
    if (key) url.searchParams.set('era', key);
    else url.searchParams.delete('era');
    history.pushState(null, '', url);
    render(true);
  }

  function run() {
    const action = command(field.value);
    field.value = '';
    const status = find('.feedback');
    status.textContent = '';
    if (!action) status.textContent = 'Unknown command. Type help for the list.';
    else if (action === 'help') status.textContent = 'projects · resume · résumé · about · contact · dev · exit';
    else if (action === 'exit') change(null);
    else if (action === 'dev') inspect(field);
    else location.assign(action);
  }
  field.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      if (!e.repeat) run();
    }
  });
  find('.run').addEventListener('click', run);
  machine.addEventListener('click', () => change('1990s'));
  invite.querySelector('button').addEventListener('click', () => change('1990s'));
  find('.exit').addEventListener('click', () => change(null));
  window.addEventListener('popstate', () => render());
  render();
}
