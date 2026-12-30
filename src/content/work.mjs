// Optional editorial treatment. The registry owns identity, routes, roles and evidence.
const features = new Map([
  ['customer-dashboard', {
    art: 'editor',
    lead: 'Each new dashboard used to require a custom page. I built a reusable visual editor and a separate display runtime that reads the saved JSON configuration.',
    outcome: p => p.evidence.find(item => item.basis === 'firsthand')?.claim
  }],
  ['galaxy-engine', {
    art: 'components',
    lead: 'The same interface problems kept coming up across Django applications. I built native Web Components to share behavior and styling.',
    outcome: () => 'Teams can use consistent controls in Django templates without adding another frontend framework.'
  }],
  ['observatory', {
    art: 'planet',
    lead: 'How can an interactive portfolio work without JavaScript? I generate permanent HTML pages from one registry and add an optional canvas chart.',
    outcome: () => 'Every case study stays reachable without the chart. Public reviews document the decisions and tests behind AI-assisted changes.'
  }]
]);

export function featured(projects, priority = [...features.keys()]) {
  const rank = new Map(priority.map((id, index) => [id, index]));
  if (rank.size !== priority.length || priority.some(id => typeof id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))) {
    throw Error('Invalid editorial order');
  }
  return projects.filter(p => p.featured).sort((a, b) =>
    (rank.get(a.id) ?? rank.size) - (rank.get(b.id) ?? rank.size) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function treatment(project, study) {
  const feature = features.get(project.id);
  return {
    art: feature?.art ?? 'generic',
    lead: feature?.lead ?? study.problem + ' ' + study.design,
    outcome: feature?.outcome(project) ?? project.summary
  };
}
