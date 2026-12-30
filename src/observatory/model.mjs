import { projectPath, validateRegistry } from '../contracts/validate-registry.mjs';

const fields = ['id', 'slug', 'title', 'summary', 'role', 'category', 'status', 'featured', 'visual'];
function exact(record, keys) {
  if (!record || typeof record !== 'object' || Array.isArray(record) ||
      Object.keys(record).length !== keys.length || !keys.every(k => Object.hasOwn(record, k))) {
    throw Error('Invalid scene fields');
  }
}

export function projectScene(registry) {
  const worlds = registry.projects.map(p => ({
    ...Object.fromEntries(fields.map(key => [key, p[key]])), path: projectPath(p.slug)
  }));
  return { schemaVersion: 1, worlds: validateScene({ schemaVersion: registry.schemaVersion, worlds }) };
}

export function validateScene(scene) {
  exact(scene, ['schemaVersion', 'worlds']);
  if (!Array.isArray(scene.worlds)) throw Error('Expected scene worlds');
  // Adapt the narrower projection to the existing rules without accepting omitted fields.
  const projects = scene.worlds.map(world => {
    exact(world, [...fields, 'path']);
    const { path, ...project } = world;
    if (path !== projectPath(project.slug) || project.slug.length > 255 ||
        /^(con|prn|aux|nul|com\d|lpt\d)$/.test(project.slug)) throw Error('Unsafe path: ' + project.slug);
    return { ...project, tags: ['projection'], links: [], evidence: [] };
  });
  const errors = validateRegistry({ schemaVersion: scene.schemaVersion, projects });
  if (errors.length) throw Error(errors.join('\n'));
  return [...scene.worlds].sort((a, b) => a.visual.orbitGroup - b.visual.orbitGroup ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export function initial(worlds) {
  return (worlds.find(w => w.featured) ?? worlds[0])?.id;
}

export function restore(worlds, url) {
  const values = url.searchParams.getAll('world');
  if (values.length === 1) return worlds.find(w => w.slug === values[0])?.id ?? initial(worlds);
  return initial(worlds);
}

export function transition(worlds, selected, url, action) {
  const index = worlds.findIndex(w => w.id === selected);
  const target = action.reset ? initial(worlds) : action.id ??
    worlds[(index + action.step + worlds.length) % worlds.length]?.id;
  const world = worlds.find(w => w.id === target);
  if (!world || (target === selected && !(action.reset && url.searchParams.has('world')))) return null;
  const next = new URL(url);
  if (action.reset) next.searchParams.delete('world');
  else next.searchParams.set('world', world.slug);
  return { id: target, url: next };
}

// Only the homepage projection receives these optional art directions.
const styles = new Map([
  ['customer-dashboard', { palette: ['#071827','#236c83','#a1fff3'], scale: 1.23, ring: true, position: [.74,.19] }],
  ['galaxy-engine', { position: [.8,.64] }],
  ['observatory', { palette: ['#39251c','#b47732','#f2c57d'], scale: .86, position: [.19,.62] }]
]);

export function present(worlds) {
  return worlds.map(w => ({ ...w, visual: { ...w.visual, ...styles.get(w.id) } }));
}
