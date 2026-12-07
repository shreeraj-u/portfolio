const grid = document.querySelector('.gallery-grid');
const viewer = document.querySelector('.photo-viewer');
const photo = document.querySelector('#full-photo');
const caption = document.querySelector('#full-caption');
let activeTile;

for (const [index, entry] of photos.entries()) {
  const location = entry.location.trim();
  const tile = document.createElement('a');
  tile.className = 'gallery-tile';
  tile.href = new URL(encodeURIComponent(entry.file), photoFolder).href;
  tile.setAttribute('aria-label', location ? `Open photo ${index + 1} from ${location}` : `Open photo ${index + 1}`);

  const image = document.createElement('img');
  image.src = tile.href;
  image.alt = location ? `Photograph taken in ${location}` : `Photograph ${index + 1}`;
  image.decoding = 'async';
  if (index >= 6) image.loading = 'lazy';

  const label = document.createElement('span');
  label.textContent = location;
  tile.append(image, label);
  grid.append(tile);

  tile.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    activeTile = tile;
    photo.src = tile.href;
    photo.alt = image.alt;
    caption.textContent = location;
    caption.hidden = !location;
    viewer.showModal();
  });
}

viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => activeTile?.focus());
