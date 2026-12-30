export const radius = scale => Math.max(17, Math.min(32, 26 * scale));
// Reserve space for the disc, fixed selection outline and any outer rings
// before measuring wrapped titles. The solver then sees the actual hit areas.
export function artwork(world, width) {
  const base = radius(world.visual.scale);
  const factor = world.visual.position ? Math.min(1.45, Math.max(1.08, width / 420)) : 1;
  const r = base * factor;
  return {
    radius: r,
    marker: Math.max(42, Math.ceil(r + 9)),
    minWidth: Math.max(84, Math.ceil(r * (world.visual.ring ? 3.12 : 2) + 18))
  };
}

function clear(a, b) {
  return a.left + a.width + 8 <= b.left || b.left + b.width + 8 <= a.left ||
    a.top + a.height + 8 <= b.top || b.top + b.height + 8 <= a.top;
}

function place(worlds, sizes, width, height, star) {
  const placed = [];
  for (const world of worlds) {
    const { marker, radius: r } = artwork(world, width);
    const size = sizes.get(world.id);
    const { orbitGroup, seed } = world.visual;
    const rx = (width - size.width) / 2 - 12;
    const ry = width < 440 ? star.y - marker - 12 : height * (.284 + orbitGroup * .012);
    // Prefer evenly spaced angles. A fixed search around each slot handles tall labels.
    const start = worlds.length === 1 ? 24 : 210 + 360 * placed.length / worlds.length;
    let found;
    for (let i = 0; i < 72; i++) {
      const offset = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 5;
      const angle = (start + offset + (seed % 9) - 4) * Math.PI / 180;
      const x = star.x + rx * Math.cos(angle);
      const y = star.y + ry * Math.sin(angle);
      const rect = { left: x - size.width / 2, top: y - marker, ...size };
      if (rect.left < 9 || rect.top < 9 || rect.left + size.width > width - 9 ||
          rect.top + size.height > height - 9 || !clear(rect, star) || placed.some(p => !clear(rect, p))) continue;
      found = { ...rect, x, y, rx, ry, world, radius: r };
      break;
    }
    if (!found) return null;
    placed.push(found);
  }
  return placed;
}

// Try the editorial composition only when all three measured targets fit.
function composition(worlds, sizes, width, height, star) {
  if (worlds.length !== 3 || !worlds.every(w => w.visual.position)) return null;
  const page = [];
  for (const world of worlds) {
    const size = sizes.get(world.id);
    const { marker, radius: r } = artwork(world, width);
    const [u, v] = world.visual.position;
    // Near the desktop breakpoint, slide the right label just beyond
    // the creator's box before giving up the single-page composition.
    const edge = size.width / 2 + 10;
    const compact = width < 480;
    const preferred = !compact && u > .5 ? Math.max(width * u, star.x + 61 + size.width / 2) : width * u;
    const x = Math.max(edge, Math.min(width - edge, preferred));
    const y = compact ? (v < .4 ? marker + 9 : star.top + star.height + marker + 12) : height * v;
    const rect = { left: x - size.width / 2, top: y - marker, ...size };
    if (rect.left < 9 || rect.top < 9 || rect.left + size.width > width - 9 ||
        rect.top + size.height > height - 9 || !clear(rect, star) || page.some(p => !clear(rect, p))) return null;
    page.push({ ...rect, x, y, world, radius: r });
  }
  return { width, height, star, pages: [page], capacity: 3 };
}

function fit(worlds, sizes, width, height) {
  const x = width / 2, y = height * .45;
  const star = { x, y, left: x - 52, top: y - 43, width: 104, height: 110 };
  const composed = composition(worlds, sizes, width, height, star);
  if (composed) return composed;
  const max = width >= 640 ? 6 : width >= 440 ? 4 : 2;
  for (let capacity = Math.min(worlds.length, max); capacity; capacity--) {
    const pages = [];
    for (let i = 0; i < worlds.length; i += capacity) {
      const page = place(worlds.slice(i, i + capacity), sizes, width, height, star);
      if (!page) break;
      pages.push(page);
    }
    if (pages.length * capacity >= worlds.length) return { width, height, star, pages, capacity };
  }
  return null;
}

export function layout(worlds, sizes, width, height) {
  // Allow a bounded amount of extra vertical space for wrapped labels on phones.
  for (const extra of [0, 80, 160, 240]) {
    const result = fit(worlds, sizes, width, height + extra);
    if (result) return result;
  }
  return null;
}

export function backing(width, height, dpr) {
  const scale = Math.min(dpr, 2, Math.sqrt(2_000_000 / (width * height)));
  return [Math.floor(width * scale), Math.floor(height * scale)];
}
