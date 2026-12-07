const scene = document.querySelector('.particle-scene');
const canvas = document.querySelector('#particles');
const context = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

const GRID = 88;
const blobs = [
  { x: .30, y: .64, ax: .10, ay: .08, fx: .9, fy: .7, phase: 0.0, spread: .14 },
  { x: .72, y: .34, ax: .09, ay: .10, fx: .6, fy: .8, phase: 1.7, spread: .12 },
  { x: .22, y: .22, ax: .08, ay: .07, fx: .7, fy: 1.0, phase: 3.1, spread: .10 },
  { x: .64, y: .74, ax: .12, ay: .07, fx: .5, fy: .9, phase: 4.4, spread: .13 },
  { x: .50, y: .48, ax: .06, ay: .12, fx: .8, fy: .5, phase: 2.4, spread: .09 },
];

const points = [];
let size = 0;
let pointer = null;
let hover = false;
let visible = true;
let strength = 0;
let frame = 0;
let ping = null;
let nextPing = 1400;
let engaged = false;
try { engaged = sessionStorage.getItem('explored') === '1'; } catch {}

function smoothstep(low, high, value) {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

function brightness(u, v, time) {
  let field = 0;
  for (const blob of blobs) {
    const dx = u - (blob.x + Math.sin(time * blob.fx + blob.phase) * blob.ax);
    const dy = v - (blob.y + Math.cos(time * blob.fy + blob.phase) * blob.ay);
    field += Math.exp(-(dx * dx + dy * dy) / (2 * blob.spread * blob.spread));
  }
  const edge = Math.pow(Math.pow(Math.abs(u - .5), 4) + Math.pow(Math.abs(v - .5), 4), .25);
  return (0.1 + 0.9 * smoothstep(0.2, 0.9, field)) * (1 - smoothstep(0.36, 0.5, edge));
}

function resize() {
  size = canvas.getBoundingClientRect().width;
  if (!size) return;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.height = Math.round(size * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  queueDraw();
}

function queueDraw() {
  if (!frame && visible) frame = requestAnimationFrame(draw);
}

function draw(now) {
  frame = 0;
  const target = hover && !motion.matches ? 1 : 0;
  strength += (target - strength) * 0.11;
  const time = motion.matches ? 0 : now / 1000 * 0.35;
  const cell = size / GRID;
  const origin = pointer ?? { x: size / 2, y: size / 2 };
  let moving = Math.abs(target - strength) > 0.002;

  if (!engaged && !ping && !motion.matches && now >= nextPing) {
    ping = { x: size * (.45 + Math.random() * .1), y: size * (.45 + Math.random() * .1), start: now };
  }
  let ringRadius = 0;
  let ringFade = 0;
  if (ping) {
    const age = now - ping.start;
    if (age > 2400) {
      ping = null;
      nextPing = now + 6500;
    } else {
      ringRadius = age / 1000 * size * 0.34;
      ringFade = 1 - age / 2400;
    }
  }

  context.clearRect(0, 0, size, size);
  context.fillStyle = '#ecebd6';
  context.globalAlpha = 0.92 - strength * 0.2;
  context.beginPath();

  for (const point of points) {
    const x = point.u * size;
    const y = point.v * size;
    let pulse = 0;
    let ringX = 0;
    let ringY = 0;
    if (ringFade) {
      const rx = x - ping.x;
      const ry = y - ping.y;
      const ringDistance = Math.hypot(rx, ry) || 1;
      pulse = Math.exp(-(((ringDistance - ringRadius) / (size * 0.07)) ** 2)) * ringFade;
      ringX = rx / ringDistance * pulse * cell * 2.5;
      ringY = ry / ringDistance * pulse * cell * 2.5;
    }

    const level = brightness(point.u, point.v, time);
    const radius = cell * 0.6 * Math.pow(level, 0.85) * (1 + pulse * 0.7);
    if (radius < 0.25) continue;

    const dx = x - origin.x;
    const dy = y - origin.y;
    const distance = Math.hypot(dx, dy);
    const push = strength * Math.max(0, 1 - distance / (size * 0.42));
    const spreadX = (x - size / 2) * 0.12 * strength;
    const spreadY = (y - size / 2) * 0.08 * strength;
    const wave = Math.sin(distance * 0.12) * 3 * push;
    const targetX = spreadX + dx * push * 0.4 + wave + ringX;
    const targetY = spreadY + dy * push * 0.35 - wave + ringY;

    point.offsetX += (targetX - point.offsetX) * 0.17;
    point.offsetY += (targetY - point.offsetY) * 0.17;
    moving ||= Math.abs(targetX - point.offsetX) + Math.abs(targetY - point.offsetY) > 0.05;

    const px = x + point.offsetX;
    const py = y + point.offsetY;
    context.moveTo(px + radius, py);
    context.arc(px, py, radius, 0, Math.PI * 2);
  }

  context.fill();
  context.globalAlpha = 1;
  if (moving || !motion.matches) queueDraw();
}

if (context) {
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      points.push({ u: (col + .5) / GRID, v: (row + .5) / GRID, offsetX: 0, offsetY: 0 });
    }
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    queueDraw();
  }).observe(canvas);
  scene.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    hover = true;
    if (!engaged) {
      engaged = true;
      ping = null;
      try { sessionStorage.setItem('explored', '1'); } catch {}
    }
    queueDraw();
  });
  scene.addEventListener('pointerleave', () => {
    hover = false;
    queueDraw();
  });
  motion.addEventListener('change', queueDraw);
}

const fanPreviews = document.querySelector('.photo-fan');
for (const entry of photos.slice(0, 4)) {
  const link = document.createElement('a');
  link.href = 'photography/index.html';
  const location = entry.location.trim();
  link.setAttribute('aria-label', location ? `View photography from ${location}` : 'View photography gallery');
  const image = document.createElement('img');
  image.src = new URL(encodeURIComponent(entry.file), photoFolder).href;
  image.alt = '';
  image.draggable = false;
  link.append(image);
  fanPreviews.append(link);
}
