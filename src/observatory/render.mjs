import { backing } from './layout.mjs';

const tau = Math.PI * 2;
// Periods in milliseconds divide the scheduler's 120 s wrap.
export const pulse = (time, period, phase = 0) => .5 + .5 * Math.sin(tau * (time / period + phase));

// Each light uses the same rotated ellipse as its cached track.
export function orbits(width, height) {
  return [12, 15, 20, 24].map((seconds, i) => {
    const tilt = -.38 + i * .065;
    return { rx: width * (.23 + i * .077), ry: height * (.17 + i * .075),
      tilt, cos: Math.cos(tilt), sin: Math.sin(tilt), phase: i * .31, period: seconds * 1000 };
  });
}

export function glint(track, time) {
  const angle = tau * (track.phase + time / track.period);
  const u = track.rx * Math.cos(angle), v = track.ry * Math.sin(angle);
  return [u * track.cos - v * track.sin, u * track.sin + v * track.cos];
}

function ring(ctx, x, y, r, front) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.56, r * .34, -.38, front ? 0 : Math.PI, front ? Math.PI : tau);
  ctx.strokeStyle = '#6bcddd66';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#bffaffdd';
  ctx.stroke();
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function disc(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fillStyle = color;
  ctx.fill();
}

function glow(ctx, x, y, r, colors) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  disc(ctx, x, y, r, gradient);
}

// Seeded, smoothly interpolated noise for the cloud bands on a unit sphere.
function texture(canvas, { seed, palette }) {
  const rand = random(seed);
  const lattice = Float32Array.from({ length: 65536 }, rand);
  const sample = (x, y) => lattice[(x & 255) + ((y & 255) << 8)];
  const mix = (a, b, f) => a + (b - a) * f;
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    return mix(mix(sample(i, j), sample(i + 1, j), x - i),
      mix(sample(i, j + 1), sample(i + 1, j + 1), x - i), y - j);
  }
  const ctx = canvas.getContext('2d');
  const size = 160;
  canvas.width = canvas.height = size;
  const image = ctx.createImageData(size, size);
  const colors = palette.map(hex => hex.slice(1).match(/../g).map(v => parseInt(v, 16)));
  for (let i = 0; i < size * size; i++) {
    const x = (i % size + .5) / 80 - 1, y = (Math.floor(i / size) + .5) / 80 - 1;
    const z = Math.sqrt(1 - x * x - y * y);
    if (!(z > 0)) continue;
    const u = 4 * x + z, v = 5 * y - 2 * x + z;
    const swirl = noise(u, v) + .35 * noise(4 * u, 4 * v);
    const band = noise(u + swirl, 3 * v + swirl * 3) + .18 * noise(25 * u, 25 * v);
    const value = Math.min(.999, .16 + .78 * band) * (colors.length - 1);
    const a = Math.floor(value);
    const light = Math.max(0, -.68 * x - .48 * y + .52 * z);
    for (let c = 0; c < 3; c++) {
      const pigment = mix(colors[a][c], colors[a + 1][c], value - a);
      image.data[i * 4 + c] = pigment * (.19 + light) + 165 * (1 - z) ** 4 + light ** 6 * 60;
    }
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

// A wider strip lets the wisps drift without translating the lit sphere.
function clouds(canvas, seed) {
  canvas.width = 224;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const rand = random(seed);
  for (let i = 0; i < 32; i++) {
    const y = rand() * 180 - 10;
    ctx.beginPath();
    ctx.moveTo(0, y + 32);
    ctx.bezierCurveTo(75, y - 26 * rand(), 150, y + 34 * rand(), 224, y - 55);
    ctx.lineWidth = 1 + rand() * 6;
    ctx.strokeStyle = i % 3 ? '#fff9df33' : '#07162a38';
    ctx.stroke();
  }
  return canvas;
}

export function renderer(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  const textures = new Map();
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  halo.addColorStop(0, '#90f2ddcf');
  halo.addColorStop(.5, '#90f2dd66');
  halo.addColorStop(1, '#90f2dd00');
  let sky, geometry, visible, corona, tracks, look;
  const stars = [];

  function prepare(layout, page, dpr, era) {
    const pixel = era === '1990s';
    const { width, height, star } = layout;
    const [w, h] = backing(width, height, pixel ? .55 : dpr);
    if (look === era && geometry === layout && visible === page && w === canvas.width && h === canvas.height) return;
    if (pixel !== (look === '1990s')) textures.clear();
    look = era;
    geometry = layout;
    visible = page;
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
    sky = canvas.cloneNode();
    const bg = sky.getContext('2d');
    bg.setTransform(w / width, 0, 0, h / height, 0, 0);
    const rand = random(805);
    glow(bg, star.x, star.y, Math.min(width, height) * .55, ['#3166a33d', '#244e8933', '#14285700']);
    for (let i = 0; i < width * height / 750; i++) {
      disc(bg, rand() * width, rand() * height, .25 + rand() ** 5 * 1.1, 'rgba(194,227,255,' + (.12 + rand() * .7) + ')');
    }
    stars.length = 0;
    const scatter = random(471);
    for (let i = 0; i < width * height / 8000; i++) {
      const x = scatter() * width, y = scatter() * height;
      if (Math.hypot(x - star.x, y - star.y) < 115 || page.some(p =>
        x >= p.left && x <= p.left + p.width && y >= p.top && y <= p.top + p.height)) continue;
      stars.push({ x, y, phase: scatter(), period: [4000, 5000, 6000, 8000][i % 4] });
    }
    corona = ctx.createRadialGradient(star.x, star.y, 26, star.x, star.y, 113);
    corona.addColorStop(0, '#ffca5100');
    corona.addColorStop(.13, '#ffb63acc');
    corona.addColorStop(.45, '#ff862863');
    corona.addColorStop(.78, '#ff782014');
    corona.addColorStop(1, '#ff732000');
    tracks = orbits(width, height);
    function orbit(rx, ry, tilt, color) {
      bg.beginPath();
      bg.ellipse(star.x, star.y, rx, ry, tilt, 0, tau);
      bg.strokeStyle = color;
      bg.stroke();
    }
    for (const t of tracks) orbit(t.rx, t.ry, t.tilt, pixel ? '#61ffff88' :
      era === '2020s' ? '#cdafff66' : '#90c9ff55');
    for (const p of page) {
      if (!textures.has(p.world.id)) textures.set(p.world.id, {
        sphere: texture(canvas.cloneNode(), pixel ?
          { ...p.world.visual, palette: ['#00194f','#0fe1ef','#f3ffff'] } : p.world.visual),
        bands: clouds(canvas.cloneNode(), p.world.visual.seed)
      });
    }
    for (const id of textures.keys()) if (!page.some(p => p.world.id === id)) textures.delete(id);
    bg.translate(star.x, star.y);
    glow(bg, 0, 0, 122, ['#fff2a9', '#ffae4466', '#ed763523', '#e8752700']);
    for (let i = 0; i < 360; i++) {
      bg.rotate(tau / 360);
      bg.fillStyle = '#ffca693d';
      bg.fillRect(0, 24, .65, rand() ** 4 * 34 + (i % 90 === 89 ? 58 : 9));
    }
    glow(bg, 0, 0, 42, ['#fffef1', '#ffed95', '#ffad3b', '#ff7f2100']);
    disc(bg, 0, 0, 26, '#fff8c4');
    for (let i = 0; i < 900; i++) {
      const r = Math.sqrt(rand()) * 26, angle = rand() * tau;
      disc(bg, r * Math.cos(angle), r * Math.sin(angle), rand() * 2, '#ffac351f');
    }
    glow(bg, -4, -4, 28, ['#ffffff', '#fffed9aa', '#fff28400']);
  }

  return function draw(layout, page, selected, dpr, time = 0, era = null) {
    prepare(layout, page, dpr, era);
    const { width, height, star } = layout;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sky, 0, 0, width, height);
    for (const s of stars) {
      ctx.globalAlpha = .16 + .74 * pulse(time, s.period, s.phase);
      disc(ctx, s.x, s.y, 3.5, '#89d8ff32');
      disc(ctx, s.x, s.y, 1.25, '#d4f5ff');
    }
    ctx.globalAlpha = 1;
    for (const track of tracks) {
      const [dx, dy] = glint(track, time);
      if (Math.hypot(dx, dy) < 32) continue;
      const x = star.x + dx, y = star.y + dy;
      // Dim passes behind labels so the letters never pick up a bright flash.
      ctx.globalAlpha = page.some(p => x > p.left && x < p.left + p.width &&
        y > p.y + 35 && y < p.top + p.height) ? .12 : 1;
      disc(ctx, x, y, 8, '#56d9ff22');
      disc(ctx, x, y, 4, '#81ebff55');
      disc(ctx, x, y, 2.2, '#edffff');
    }
    ctx.globalAlpha = .12 + .74 * pulse(time, 6000);
    disc(ctx, star.x, star.y, 113, corona);
    ctx.globalAlpha = 1;
    for (const { x, y, radius: r, world } of page) {
      if (world.id === selected) {
        const strength = pulse(time, 5000);
        const size = r + 22 + 14 * strength;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        ctx.globalAlpha = .46 + .5 * strength;
        disc(ctx, 0, 0, 1, halo);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(x, y, r + 6, 0, tau);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#90f2dd';
        ctx.stroke();
      }
      const { sphere, bands } = textures.get(world.id);
      if (world.visual.ring) ring(ctx, x, y, r, false);
      ctx.drawImage(sphere, x - r, y - r, r * 2, r * 2);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r - 1, 0, tau);
      ctx.clip();
      ctx.globalAlpha = .58;
      const offset = 64 * pulse(time, 20000, (world.visual.seed % 100) / 100);
      ctx.drawImage(bands, offset, 0, 160, 160, x - r, y - r, r * 2, r * 2);
      ctx.restore();
      if (world.visual.ring) ring(ctx, x, y, r, true);
    }
  };
}
