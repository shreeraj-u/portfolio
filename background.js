(() => {
  const canvas = document.createElement('canvas');
  canvas.className = 'cloud-field';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const context = canvas.getContext('2d');
  if (!context) return;

  const glow = document.querySelector('.gallery-page') ? 0.35 : 1;
  const stops = [
    [0, [9, 19, 55]],
    [.3, [20, 40, 95]],
    [.5, [38, 70, 140]],
    [.68, [134, 152, 196]],
    [.84, [214, 214, 204]],
    [1, [236, 232, 208]],
  ];

  function hash(x, y) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function noise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y) {
    let sum = 0;
    let amplitude = .5;
    for (let octave = 0; octave < 5; octave++) {
      sum += amplitude * noise(x, y);
      x = x * 2.03 + 5.2;
      y = y * 2.03 + 1.3;
      amplitude *= .5;
    }
    return sum / .97;
  }

  function smoothstep(low, high, value) {
    const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  }

  function color(t) {
    let index = 1;
    while (index < stops.length - 1 && t > stops[index][0]) index++;
    const [t0, c0] = stops[index - 1];
    const [t1, c1] = stops[index];
    const mix = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    return c0.map((channel, i) => channel + (c1[i] - channel) * mix);
  }

  function render() {
    const aspect = innerWidth / innerHeight;
    const amount = glow * (aspect < 1 ? .4 : 1);
    const long = 240;
    const width = aspect >= 1 ? long : Math.round(long * aspect);
    const height = aspect >= 1 ? Math.round(long / aspect) : long;
    canvas.width = width;
    canvas.height = height;
    const image = context.createImageData(width, height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = (x + .5) / width;
        const v = (y + .5) / height;
        const px = u * aspect * 1.5 + 3.1;
        const py = v * 1.5 + 7.7;
        const warpX = fbm(px, py);
        const warpY = fbm(px + 5.2, py + 1.3);
        const cloud = fbm(px + 2.2 * warpX, py + 2.2 * warpY);

        const sides = smoothstep(.72, 1, Math.abs(u - .5) * 2) * .8;
        const bottom = smoothstep(.88, 1, v);
        const light = Math.max(sides, bottom) * amount;
        const t = Math.min(1, .42 * Math.pow(cloud, 1.4) + light * (.5 + .5 * cloud) * .85);

        const [r, g, b] = color(t);
        const offset = (y * width + x) * 4;
        image.data[offset] = r;
        image.data[offset + 1] = g;
        image.data[offset + 2] = b;
        image.data[offset + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }

  let timer = 0;
  render();
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(render, 150);
  });
})();
