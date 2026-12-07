const scene = document.querySelector('.particle-scene');
const canvas = document.querySelector('#particles');
const context = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const artwork = document.createElement('canvas');
artwork.width = artwork.height = 450;
const ink = artwork.getContext('2d');

function roundedRect(x, y, width, height, radius, color) {
  ink.fillStyle = color;
  ink.beginPath();
  ink.roundRect(x, y, width, height, radius);
  ink.fill();
}

function fan(x, y) {
  ink.save();
  ink.translate(x, y);
  for (const [radius, color] of [[55, '#a9a9a9'], [51, '#111'], [47, '#303030']]) {
    ink.fillStyle = color;
    ink.beginPath();
    ink.arc(0, 0, radius, 0, Math.PI * 2);
    ink.fill();
  }
  for (let blade = 0; blade < 11; blade++) {
    ink.rotate(Math.PI * 2 / 11);
    const shading = ink.createLinearGradient(0, 0, 28, -38);
    shading.addColorStop(0, '#333');
    shading.addColorStop(1, '#b2b2b2');
    ink.fillStyle = shading;
    ink.beginPath();
    ink.moveTo(7, -8);
    ink.bezierCurveTo(6, -19, 19, -38, 35, -32);
    ink.bezierCurveTo(41, -27, 36, -23, 32, -21);
    ink.quadraticCurveTo(21, -23, 10, -3);
    ink.fill();
  }
  for (const [radius, color] of [[15, '#aaa'], [12, '#272727'], [5, '#737373']]) {
    ink.fillStyle = color;
    ink.beginPath();
    ink.arc(0, 0, radius, 0, Math.PI * 2);
    ink.fill();
  }
  ink.restore();
}

function drawGraphicsCard() {
  ink.translate(224, 222);
  ink.rotate(-Math.PI * 0.31);
  roundedRect(-165, -58, 325, 136, 12, '#4a4a4a');
  roundedRect(-163, 53, 321, 22, 6, '#272727');
  for (let x = -146; x < 154; x += 5) {
    roundedRect(x, 61, 2, 12, 1, '#b4b4b4');
  }
  roundedRect(-87, 74, 111, 12, 1, '#737373');
  for (let x = -83; x < 20; x += 4) {
    if (x < -42 || x > -34) roundedRect(x, 76, 2, 10, 0, '#c9c9c9');
  }
  roundedRect(-173, -71, 13, 154, 3, '#878787');
  roundedRect(-179, -74, 23, 6, 1, '#969696');
  for (let y = -42; y < 44; y += 18) roundedRect(-174, y, 8, 10, 2, '#333');
  roundedRect(-163, -67, 322, 127, 13, '#222');
  roundedRect(-157, -62, 310, 116, 11, '#585858');
  roundedRect(-153, -58, 302, 107, 9, '#3c3c3c');
  fan(-81, -3);
  fan(76, -3);
  for (let y = -39; y < 41; y += 8) {
    roundedRect(-15, y, 25, 3, 1, '#969696');
  }
  for (const x of [-147, 140]) {
    for (const y of [-52, 43]) roundedRect(x, y, 6, 6, 3, '#d4d4d4');
  }
}

const points = [];
let size = 0;
let pointer = null;
let hover = false;
let strength = 0;
let frame = 0;

function resize() {
  size = canvas.getBoundingClientRect().width;
  if (!size) return;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.height = Math.round(size * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  queueDraw();
}

function queueDraw() {
  if (!frame) frame = requestAnimationFrame(draw);
}

function draw() {
  frame = 0;
  const target = hover && !motion.matches ? 1 : 0;
  strength += (target - strength) * 0.11;
  const scale = size / artwork.width;
  const origin = pointer ?? { x: size / 2, y: size / 2 };
  let moving = Math.abs(target - strength) > 0.002;

  context.clearRect(0, 0, size, size);
  context.fillStyle = '#252521';

  for (const point of points) {
    const x = point.x * scale;
    const y = point.y * scale;
    const dx = x - origin.x;
    const dy = y - origin.y;
    const distance = Math.hypot(dx, dy);
    const push = strength * Math.max(0, 1 - distance / (size * 0.42));
    const spreadX = (x - size / 2) * 0.12 * strength;
    const spreadY = (y - size / 2) * 0.08 * strength;
    const wave = Math.sin(distance * 0.12) * 3 * push;
    const targetX = spreadX + dx * push * 0.4 + wave;
    const targetY = spreadY + dy * push * 0.35 - wave;

    point.offsetX += (targetX - point.offsetX) * 0.17;
    point.offsetY += (targetY - point.offsetY) * 0.17;
    moving ||= Math.abs(targetX - point.offsetX) + Math.abs(targetY - point.offsetY) > 0.05;

    context.globalAlpha = point.opacity * (1 - strength * 0.23);
    context.beginPath();
    context.arc(x + point.offsetX, y + point.offsetY, point.radius * scale, 0, Math.PI * 2);
    context.fill();
  }

  context.globalAlpha = 1;
  if (moving) queueDraw();
}

if (ink && context) {
  drawGraphicsCard();
  const { data } = ink.getImageData(0, 0, artwork.width, artwork.height);
  for (let y = 2; y < artwork.height; y += 4) {
    for (let x = 2; x < artwork.width; x += 4) {
      const offset = (y * artwork.width + x) * 4;
      const alpha = data[offset + 3] / 255;
      if (alpha < 0.14) continue;
      const darkness = 1 - data[offset] / 255;
      points.push({ x, y, opacity: alpha * (0.25 + darkness * 0.65), radius: 0.75 + darkness * 0.85, offsetX: 0, offsetY: 0 });
    }
  }

  new ResizeObserver(resize).observe(canvas);
  scene.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    hover = true;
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
