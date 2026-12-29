import { backing } from './layout.mjs';

const tau = Math.PI * 2;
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

export function renderer(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  const textures = new Map();
  let sky, geometry, visible;

  function prepare(layout, page, dpr) {
    const { width, height, star } = layout;
    const [w, h] = backing(width, height, dpr);
    if (geometry === layout && visible === page && w === canvas.width && h === canvas.height) return;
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
    const tracks = new Set();
    function orbit(rx, ry, tilt, color) {
      bg.beginPath();
      bg.ellipse(star.x, star.y, rx, ry, tilt, 0, tau);
      bg.strokeStyle = color;
      bg.stroke();
    }
    orbit(width * .44, height * .37, -.18, '#7ea8dd38');
    bg.setLineDash([2, 6]);
    orbit(width * .26, height * .19, -.18, '#b0d7ff66');
    bg.setLineDash([]);
    for (const p of page) {
      if (!textures.has(p.world.id)) textures.set(p.world.id, texture(canvas.cloneNode(), p.world.visual));
      if (!tracks.has(p.world.visual.orbitGroup)) orbit(p.rx, p.ry, 0, '#88c3f450');
      tracks.add(p.world.visual.orbitGroup);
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

  return function draw(layout, page, selected, dpr, time = 0) {
    prepare(layout, page, dpr);
    const { width, height, star } = layout;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sky, 0, 0, width, height);
    glow(ctx, star.x, star.y, 80 + 12 * Math.sin(time / 1250), ['#ffec8b55', '#ffd76b22', '#ffa73b00']);
    for (const { x, y, radius: r, world } of page) {
      if (world.id === selected) {
        glow(ctx, x, y, r + 26, ['#90f2dd88', '#90f2dd33', '#90f2dd00']);
        ctx.beginPath();
        ctx.arc(x, y, r + 6, 0, tau);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#90f2dd';
        ctx.stroke();
      }
      ctx.drawImage(textures.get(world.id), x - r, y - r, r * 2, r * 2);
    }
  };
}
