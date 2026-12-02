const controls = 'a[href], button:not(:disabled), [role="button"]:not([aria-disabled="true"])';
const zoom = 1.8;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
function positionOffset(value, remaining) {
  if (value === 'left' || value === 'top') return 0;
  if (value === 'right' || value === 'bottom') return remaining;
  if (value?.endsWith('%')) return remaining * parseFloat(value) / 100;
  if (value?.endsWith('px')) return parseFloat(value);
  return remaining / 2;
}

// Compute the displayed source rectangle before clipping, in viewport CSS pixels.
// Reading the real picture geometry keeps cover crops aligned at every breakpoint.
export function imageProjection(rect, width, height, fit, position) {
  if (!width || !height || !rect.width || !rect.height) return null;
  const sx = rect.width / width, sy = rect.height / height;
  let rw = rect.width, rh = rect.height;
  if (fit !== 'fill') {
    let scale = fit === 'cover' ? Math.max(sx, sy) : Math.min(sx, sy);
    if (fit === 'scale-down') scale = Math.min(1, scale);
    if (fit === 'none') scale = 1;
    rw = width * scale;
    rh = height * scale;
  }
  const [horizontal, vertical] = (position || '50% 50%').split(/\s+/);
  return {left:rect.left + positionOffset(horizontal, rect.width - rw),
    top:rect.top + positionOffset(vertical, rect.height - rh), width:rw, height:rh};
}

export function sourceWindow(projection, x, y, diameter, sourceWidth, sourceHeight) {
  const w = diameter * sourceWidth / (zoom * projection.width);
  const h = diameter * sourceHeight / (zoom * projection.height);
  return [(x - projection.left) * sourceWidth / projection.width - w / 2,
    (y - projection.top) * sourceHeight / projection.height - h / 2, w, h];
}

function element(tag, cls, parent) {
  const node = document.createElement(tag);
  node.className = cls;
  parent.append(node);
  return node;
}
function decoration(node) {
  node.setAttribute('aria-hidden','true');
  node.hidden = true;
}
const ns = 'http://www.w3.org/2000/svg';
function trailStroke(svg, stroke, weight) {
  const line = document.createElementNS(ns, 'polyline');
  line.setAttribute('stroke', stroke);
  line.setAttribute('stroke-width', String(weight));
  svg.append(line);
  return line;
}

export function mountPointerOptics(hero) {
  const art = hero.querySelector('img[data-optical-art]');
  if (!art || hero.dataset.pointerOptics) return;
  hero.dataset.pointerOptics = 'ready';
  const loupe = element('div','po-loupe',hero);
  decoration(loupe);
  const canvas = element('canvas','po-glass',loupe);
  let ctx;
  try { ctx = canvas.getContext('2d', {alpha:false}); } catch { ctx = null; }
  element('span','po-reticle',loupe);
  element('span','po-scale',loupe).textContent = '1.8×';
  const field = element('div','po-field',document.body);
  decoration(field);
  const trail = document.createElementNS(ns,'svg');
  trail.setAttribute('class','po-tail');
  trail.setAttribute('aria-hidden','true');
  trail.setAttribute('focusable','false');
  trail.style.display = 'none';
  document.body.append(trail);
  const wide = trailStroke(trail,'#80e7cd',2.5), fine = trailStroke(trail,'#d3ff99',1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const forced = matchMedia('(forced-colors: active)');
  let paused = document.documentElement.dataset.motion === 'off';
  let visible = true, layout = null, target = null, center = null, active = null, activeBox = null;
  let sample = null, trailPoints = [], frame = 0, last = 0, lastImpulse = -Infinity;
  let impulse = null, impulseTimer = 0, videoFrame = 0, videoSource = null;
  let lastPointerType = '';
  const canAnimate = () => !paused && !reduce.matches && !forced.matches && !document.hidden;
  const stopFilm = () => {
    if (videoFrame && videoSource?.cancelVideoFrameCallback) videoSource.cancelVideoFrameCallback(videoFrame);
    videoFrame = 0;
    videoSource = null;
  };
  function hideLens() {
    target = null;
    center = null;
    loupe.hidden = true;
    stopFilm();
  }
  function clearField() {
    active = null;
    activeBox = null;
    field.hidden = true;
    trailPoints.length = 0;
    trail.style.display = 'none';
  }
  function reset() {
    hideLens();
    clearField();
    sample = null;
    layout = null;
    last = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    impulse?.remove();
    impulse = null;
    clearTimeout(impulseTimer);
  }
  function schedule() { if (!frame && canAnimate()) frame = requestAnimationFrame(paint); }
  function measure() {
    const host = hero.getBoundingClientRect(), picture = art.getBoundingClientRect();
    const css = getComputedStyle(art);
    const projection = imageProjection(picture, art.naturalWidth, art.naturalHeight, css.objectFit, css.objectPosition);
    const d = Math.round(clamp(picture.width * .117, 104, 168));
    const block = [...hero.querySelectorAll('.hero-copy h1,.hero-copy p,.hero-actions,[data-scan-toggle],.explore-link')]
      .map(node => node.getBoundingClientRect()).filter(r => r.width && r.height);
    layout = {host, picture, projection, d, block};
    const pixels = Math.round(d * Math.min(devicePixelRatio || 1, 2));
    if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
    loupe.style.setProperty('--po-d', d + 'px');
    return layout;
  }
  function canInspect(x, y) {
    if (hero.querySelector('[data-laser-stage]') && window.matchMedia('(min-width:721px), (any-hover:hover) and (any-pointer:fine)').matches) return false;
    if (!ctx || !visible || !art.complete || !art.naturalWidth ||
        hero.querySelector('[data-optical-scan][data-visible], [data-scan-toggle][aria-pressed="true"]')) return false;
    const {picture, projection, block, d} = layout || measure();
    if (!projection) return false;
    const radius = d / 2 + 5;
    if (x < picture.left + radius || x > picture.right - radius ||
        y < picture.top + radius || y > picture.bottom - radius) return false;
    if ((x - projection.left) / projection.width < .31) return false;
    // The whole loupe clears the typesetting and the controls, including its rim.
    return !block.some(box => x > box.left - radius && x < box.right + radius &&
      y > box.top - radius && y < box.bottom + radius);
  }
  function paintLens(delta) {
    const {projection, host, d} = layout;
    if (!center) center = {...target};
    const t = 1 - Math.exp(-delta / 37);
    center.x += (target.x - center.x) * t;
    center.y += (target.y - center.y) * t;
    const {x,y} = center;
    const crop = sourceWindow(projection,x,y,d,art.naturalWidth,art.naturalHeight);
    try {
      ctx.drawImage(art,...crop,0,0,canvas.width,canvas.height);
      // An opt-in, registered movie can share the source coordinates. Keep the
      // high-resolution still as the substrate for clean optical edges.
      const film = hero.querySelector('video[data-optical-film]');
      if (film && film.readyState >= 2 && !film.hidden && Math.abs(film.videoWidth / film.videoHeight - art.naturalWidth / art.naturalHeight) < .035) {
        const opacity = Number(getComputedStyle(film).opacity);
        if (opacity > 0) {
          ctx.globalAlpha = opacity;
          ctx.drawImage(film,...sourceWindow(projection,x,y,d,film.videoWidth,film.videoHeight),0,0,canvas.width,canvas.height);
          ctx.globalAlpha = 1;
          if (!film.paused && !film.ended && !videoFrame && film.requestVideoFrameCallback) {
            videoSource = film;
            videoFrame = film.requestVideoFrameCallback(() => { videoFrame = 0; schedule(); });
          }
        }
      }
    } catch { ctx.globalAlpha = 1; hideLens(); return false; }
    loupe.style.transform = 'translate3d(' + (x - host.left - d/2) + 'px,' + (y - host.top - d/2) + 'px,0)';
    loupe.hidden = false;
    return Math.hypot(target.x - x,target.y - y) > .15;
  }
  function aimControl(node) {
    if (active === node) return;
    clearField();
    active = node;
    activeBox = node.getBoundingClientRect();
    const b = activeBox;
    field.style.transform = 'translate3d(' + b.left + 'px,' + b.top + 'px,0)';
    field.style.width = b.width + 'px';
    field.style.height = b.height + 'px';
    field.style.setProperty('--po-radius',getComputedStyle(node).borderRadius || '1px');
    field.toggleAttribute('data-primary',node.classList.contains('primary'));
    field.toggleAttribute('data-picture',node.classList.contains('screen-link'));
    field.hidden = false;
  }
  function paintField(now) {
    field.style.setProperty('--po-x', (sample.x-activeBox.left) + 'px');
    field.style.setProperty('--po-y', (sample.y-activeBox.top) + 'px');
    trailPoints = trailPoints.filter(p => now - p.time < 130);
    if (trailPoints.length < 2) { trail.style.display = 'none'; return false; }
    // A short pair of glints stays behind the pointer on an interactive surface.
    // Navigation labels, screenshot pixels and plot readouts remain visible.
    const head = trailPoints[trailPoints.length - 1];
    const points = trailPoints.filter(p => Math.hypot(p.x - head.x,p.y - head.y) < 62);
    if (points.length < 2) { trail.style.display = 'none'; return false; }
    const opacity = clamp(1 - (now - head.time) / 130, 0, 1);
    const coords = points.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
    fine.setAttribute('points',coords);
    wide.setAttribute('points',coords);
    fine.setAttribute('opacity',(.56*opacity).toFixed(2));
    wide.setAttribute('opacity',(.23*opacity).toFixed(2));
    trail.style.display = 'block';
    return true;
  }
  function paint(now) {
    frame = 0;
    if (!canAnimate()) { reset(); return; }
    const dt = last ? clamp(now-last, 1, 40) : 16;
    last = now;
    const follows = target && paintLens(dt);
    const trails = active && sample && paintField(now);
    if (follows || trails) schedule();
  }
  function moving(event) {
    if (event.pointerType !== 'mouse' || !finePointer.matches || !canAnimate()) { if (center || active) reset(); return; }
    const {clientX:x, clientY:y} = event;
    const match = event.target.closest?.(controls);
    if (match && !match.closest('dialog')) {
      hideLens();
      aimControl(match);
      sample = {x,y};
      const prev = trailPoints.at(-1);
      if (!prev || Math.hypot(x-prev.x,y-prev.y) > 1.5) {
        trailPoints.push({x,y,time:performance.now()});
        if (trailPoints.length > 12) trailPoints.shift();
      }
    } else {
      if (active) clearField();
      if (hero.contains(event.target) && canInspect(x,y)) target = {x,y};
      else if (target || center) hideLens();
    }
    if (target || active) schedule();
  }
  function activation(event) {
    const keyboard = event.detail === 0;
    if (!canAnimate() || (!keyboard && ((event.pointerType || lastPointerType) === 'touch' || !finePointer.matches))) return;
    const node = event.target.closest?.(controls);
    if (!node && !(target && hero.contains(event.target))) return;
    const now = performance.now();
    if (now - lastImpulse < 250) return;
    lastImpulse = now;
    const b = node?.getBoundingClientRect();
    const x = keyboard && b ? b.left + b.width / 2 : event.clientX;
    const y = keyboard && b ? b.top + b.height / 2 : event.clientY;
    impulse?.remove();
    clearTimeout(impulseTimer);
    impulse = element('i','po-impulse',node?.closest('dialog[open]') || document.body);
    impulse.setAttribute('aria-hidden','true');
    impulse.style.setProperty('--po-x',x+'px');
    impulse.style.setProperty('--po-y',y+'px');
    impulseTimer = setTimeout(() => { impulse?.remove(); impulse = null; }, 520);
  }
  document.addEventListener('pointermove',moving,{passive:true});
  document.addEventListener('pointerout',e => { if (!e.relatedTarget) reset(); },{passive:true});
  document.addEventListener('pointercancel',reset,{passive:true});
  document.addEventListener('pointerdown',e => {
    lastPointerType = e.pointerType;
    if (e.pointerType === 'touch') reset();
  },{passive:true});
  document.addEventListener('click',activation);
  document.addEventListener('keydown',e => { if (e.key === 'Tab' || e.key === 'Escape') reset(); });
  window.addEventListener('scroll',reset,{capture:true,passive:true});
  window.addEventListener('resize',reset,{passive:true});
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  window.addEventListener('beamweft:motion',e => { paused = e.detail?.enabled === false; reset(); });
  [reduce,finePointer,forced].forEach(query => query.addEventListener('change',reset));
  art.addEventListener('load',reset);
  const scan = hero.querySelector('[data-scan-toggle]');
  if (scan && 'MutationObserver' in window) {
    new MutationObserver(() => {
      if (scan.getAttribute('aria-pressed') === 'true') hideLens();
    }).observe(scan,{attributes:true,attributeFilter:['aria-pressed']});
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(reset);
    observer.observe(art);
    observer.observe(hero);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (!visible) reset(); }).observe(hero);
  }
}

if (typeof document !== 'undefined') {
  const start = () => { const hero = document.querySelector('[data-optical-hero]'); if (hero) mountPointerOptics(hero); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
}

