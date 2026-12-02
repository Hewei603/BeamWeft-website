let filterCount = 0;
function filteredPhoto(image, host) {
  // A local file may display normally while its canvas pixels cannot be read.
  // In that case the compositor can still etch the displayed image in place.
  const id = 'optic-etch-filter-' + (++filterCount);
  const filter = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  filter.setAttribute('width', '0');
  filter.setAttribute('height', '0');
  filter.setAttribute('aria-hidden', 'true');
  filter.innerHTML = '<defs><filter id="' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
    '<feColorMatrix type="matrix" values=".11 .11 .03 0 .02  .13 .22 .04 0 .05  .13 .25 .07 0 .06  0 0 0 1 0" result="plate"/>' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation=".65" result="smooth"/>' +
    '<feConvolveMatrix in="smooth" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" divisor=".7" preserveAlpha="true"/>' +
    '<feColorMatrix type="matrix" values=".35 .4 .12 0 0  .34 .76 .18 0 0  .34 .76 .33 0 0  0 0 0 1 0"/>' +
    '<feComposite in2="plate" operator="arithmetic" k2="1" k3="1"/>' +
    '</filter></defs>';
  const layer = document.createElement('img');
  layer.alt = '';
  layer.src = image.currentSrc || image.src;
  layer.style.filter = 'url(#' + id + ')';
  host.append(filter);
  return layer;
}

// These are colour-and-edge passes from the exact responsive source photos.
// Unknown artwork uses a live image filter, so its registration stays correct.
const cachedSurfaces = new Map([
  ['optic-assembly.webp', new URL('./assets/optic-scan.webp', import.meta.url).href],
  ['optic-assembly-mobile.webp', new URL('./assets/optic-scan-mobile.webp', import.meta.url).href],
]);

export function mountStructureScan(hero) {
  const image = hero.querySelector('img[data-optical-art]');
  const host = hero.querySelector('[data-optical-scan]');
  const button = hero.querySelector('[data-scan-toggle]');
  if (!image || !host || !button) return;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = document.documentElement.dataset.motion === 'off';
  let selected = false, progress = 0, frame = 0;
  let asset = '', surface;

  function fit() {
    // Keep the same picture bounds and responsive mask, even when its mobile
    // art direction places the entire photograph inside the text layout.
    const rect = image.getBoundingClientRect(), parent = hero.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    host.style.left = (rect.left - parent.left - hero.clientLeft) + 'px';
    host.style.top = (rect.top - parent.top - hero.clientTop) + 'px';
    host.style.width = rect.width + 'px';
    host.style.height = rect.height + 'px';
    const style = getComputedStyle(image);
    host.style.maskImage = style.maskImage;
    host.style.maskComposite = style.maskComposite;
    host.style.webkitMaskImage = style.webkitMaskImage;
    if (surface) {
      surface.style.objectFit = style.objectFit;
      surface.style.objectPosition = style.objectPosition;
    }
  }
  function prepare() {
    const current = image.currentSrc || image.src;
    if (surface && current === asset) return;
    host.replaceChildren();
    surface = filteredPhoto(image, host);
    surface.classList.add('scan-surface');
    host.append(surface);
    asset = current;
    fit();
    const etching = cachedSurfaces.get(new URL(current, document.baseURI).pathname.split('/').pop());
    if (!etching) return;
    const plate = new Image();
    plate.alt = '';
    plate.decoding = 'async';
    plate.classList.add('scan-surface');
    plate.addEventListener('load', () => {
      if (asset !== current) return;
      host.replaceChildren(plate);
      surface = plate;
      fit();
    }, {once: true});
    // The filter already shows the same subject if the optional texture fails.
    plate.src = etching;
  }
  function paint(value) {
    progress = value;
    host.style.setProperty('--scan-position', (116 - value * 132).toFixed(3) + '%');
    host.toggleAttribute('data-visible', value > 0);
  }
  function settle() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    paint(selected ? 1 : 0);
    host.removeAttribute('data-sweeping');
  }
  function transition() {
    if (frame) cancelAnimationFrame(frame);
    if (paused || media.matches || document.hidden) { settle(); return; }
    const target = selected ? 1 : 0;
    const initial = progress, distance = Math.abs(target - initial);
    if (!distance) { settle(); return; }
    host.setAttribute('data-sweeping', '');
    const started = performance.now(), duration = 1020 * distance;
    function advance(now) {
      const t = Math.min(1, (now - started) / duration);
      // Ease only at the ends. A steady middle makes the scan legible.
      const eased = t * .6 + t * t * (3 - 2 * t) * .4;
      paint(initial + (target - initial) * eased);
      if (t < 1) frame = requestAnimationFrame(advance);
      else settle();
    }
    frame = requestAnimationFrame(advance);
  }
  function ready() {
    const loaded = image.complete && image.naturalWidth > 0;
    button.hidden = !loaded;
    if (loaded && selected) prepare();
    if (!loaded) {
      selected = false;
      button.setAttribute('aria-pressed', 'false');
      button.textContent = '扫描镜组';
      settle();
    }
    fit();
  }
  button.addEventListener('click', () => {
    selected = !selected;
    if (selected) prepare();
    button.setAttribute('aria-pressed', String(selected));
    button.textContent = selected ? '返回光场' : '扫描镜组';
    transition();
  });
  window.addEventListener('beamweft:motion', event => {
    paused = event.detail?.enabled === false;
    if (paused) settle();
  });
  media.addEventListener('change', () => { if (media.matches) settle(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); });
  image.addEventListener('load', ready);
  image.addEventListener('error', ready);
  if ('ResizeObserver' in window) {
    const resizer = new ResizeObserver(fit);
    resizer.observe(hero);
    resizer.observe(image);
  }
  window.addEventListener('resize', fit, {passive: true});
  ready();
}

if (typeof document !== 'undefined') {
  function start() { document.querySelectorAll('[data-optical-hero]').forEach(mountStructureScan); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
}
