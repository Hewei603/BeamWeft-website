/* With tagged artwork, endpoints use its original image coordinates. Without
   artwork, endpoints use the hero frame. Both have an upper-left origin. */
const vertexSource = [
  'attribute vec2 aPosition;',
  'varying vec2 vUV;',
  'void main() {',
  '  vUV = aPosition * vec2(0.5, -0.5) + 0.5;',
  '  gl_Position = vec4(aPosition, 0., 1.);',
  '}',
].join('\n');

const fragmentSource = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUV;
uniform vec2 uStart, uEnd;
uniform float uAspect, uPixel, uFocus, uTime, uInspect;
uniform vec3 uTint;

float gaussian(float x) { return exp(-x * x); }

void main() {
  vec2 metric = vec2(uAspect, 1.);
  vec2 direction = (uEnd - uStart) * metric;
  float distance = max(length(direction), .001);
  vec2 axis = direction / distance;
  vec2 fromSource = (vUV - uStart) * metric;
  float z = dot(fromSource, axis) / distance;
  float y = dot(fromSource, vec2(-axis.y, axis.x));
  if (z < 0. || z > 1.) discard;

  // A nonzero waist and a hyperbolic envelope keep the beam continuous as
  // its focus moves. This is a visual study, independent of the solver.
  float waist = max(1.15 * uPixel, .0015);
  float cone = .056 * (z - uFocus);
  float radius = sqrt(waist * waist + cone * cone);
  if (abs(y) > radius * 3.5 + .036) discard;
  float normalized = y / radius;
  float fade = smoothstep(0., .095, z) * (1. - smoothstep(.90, 1., z));
  float nearWaist = waist / radius;
  float pen = max(.8 * uPixel, .00065);

  float volume = gaussian(normalized * 1.12) * (.12 + .18 * nearWaist);
  float lift = gaussian(y / (.007 + radius * 1.8)) * .06;
  float edge = gaussian((abs(y) - radius) / (pen + radius * .085));
  float inner = gaussian((abs(y) - radius * .47) / (pen + radius * .09));
  float axial = gaussian(y / (pen * 1.4 + radius * .09));
  float glint = gaussian((z - uFocus) / .013) * gaussian(y / (.004 + pen));
  // An illumination sweep follows the existing optical axis. Timing here is
  // cinematic; the resonator instrument below has its own physical model.
  float sweepZ = fract(uTime / 5.8 + .17) * 1.50 - .21;
  float packet = gaussian((z - sweepZ) / .075);
  float flare = gaussian((sweepZ - uFocus) / .14);
  float veil = gaussian(y / (.005 + radius * 1.5));
  float sheet = .86 + .14 * sin(z * 16. - uTime + normalized * .6);
  float light = (volume + edge * .32 + inner * .14 + axial * .15) * sheet + lift + glint * (.62 + flare * 1.42);
  light += packet * (veil * .45 + axial * .68 + edge * .76 + inner * .27);
  vec2 focal = vec2((z - uFocus) * distance, y);
  float ringRadius = max(.016, uPixel * 9.);
  float ring = gaussian((length(focal) - ringRadius) / pen);
  ring *= smoothstep(.15, .55, abs(focal.y) / ringRadius);
  vec3 color = mix(uTint, vec3(1., 1., .83), clamp(axial * .18 + glint * .55 + ring * .27, 0., 1.));
  gl_FragColor = vec4(color, clamp((light * (.46 + .15 * uInspect) + ring * uInspect * .74) * fade, 0., .92));
}
`;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const scenes = new WeakMap();

function makeWebGL(canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: true, premultipliedAlpha: false, antialias: false, depth: false,
    stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false,
  });
  if (!gl) return null;

  const program = gl.createProgram();
  const shaders = [];
  let buffer;
  function dispose() {
    if (buffer) gl.deleteBuffer(buffer);
    for (const shader of shaders) gl.deleteShader(shader);
    gl.deleteProgram(program);
  }
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 0);
  } catch {
    dispose();
    return null;
  }

  const uniform = Object.fromEntries(['Start', 'End', 'Aspect', 'Pixel', 'Focus', 'Time', 'Tint', 'Inspect']
    .map(name => [name, gl.getUniformLocation(program, 'u' + name)]));
  return {
    draw({x1, y1, x2, y2, focus, time, tint, inspect}) {
      const w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // Shade just the narrow rectangle containing the projected beam.
      const pad = Math.ceil(h * .20);
      const left = Math.max(0, Math.floor(Math.min(x1, x2) * w) - pad);
      const top = Math.max(0, Math.floor(Math.min(y1, y2) * h) - pad);
      const right = Math.min(w, Math.ceil(Math.max(x1, x2) * w) + pad);
      const bottom = Math.min(h, Math.ceil(Math.max(y1, y2) * h) + pad);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(left, h - bottom, Math.max(0, right - left), Math.max(0, bottom - top));
      gl.uniform2f(uniform.Start, x1, y1);
      gl.uniform2f(uniform.End, x2, y2);
      gl.uniform1f(uniform.Aspect, w / h);
      gl.uniform1f(uniform.Pixel, 1 / h);
      gl.uniform1f(uniform.Focus, focus);
      gl.uniform1f(uniform.Time, time);
      gl.uniform1f(uniform.Inspect, inspect);
      gl.uniform3fv(uniform.Tint, tint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose,
  };
}

function makeCanvas2D(canvas) {
  const ctx = canvas.getContext('2d', {alpha: true});
  if (!ctx) return null;
  return {
    draw({x1, y1, x2, y2, focus, time, tint, inspect}) {
      const w = canvas.width, h = canvas.height;
      const dx = (x2 - x1) * w, dy = (y2 - y1) * h, length = Math.hypot(dx, dy);
      const rgb = tint.map(c => Math.round(c * 255)).join(', ');
      ctx.clearRect(0, 0, w, h);
      if (length < 1) return;
      ctx.save();
      ctx.translate(x1 * w, y1 * h);
      ctx.rotate(Math.atan2(dy, dx));
      const fade = ctx.createLinearGradient(0, 0, length, 0);
      fade.addColorStop(0, 'rgba(' + rgb + ',0)');
      fade.addColorStop(.08, 'rgba(' + rgb + ',.72)');
      fade.addColorStop(focus, 'rgba(246,255,216,.96)');
      fade.addColorStop(.91, 'rgba(' + rgb + ',.68)');
      fade.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = fade;
      ctx.strokeStyle = fade;
      const samples = Array.from({length: 49}, (_, i) => {
        const z = i / 48;
        return [z * length, Math.hypot(Math.max(1.15, h * .0015), h * .056 * (z - focus))];
      });
      for (const width of [2.2, 1.45, 1, .72, .42]) {
        ctx.beginPath();
        samples.forEach(([x, r], i) => i ? ctx.lineTo(x, r * width) : ctx.moveTo(x, r * width));
        for (let j = samples.length - 1; j >= 0; j--) ctx.lineTo(samples[j][0], -samples[j][1] * width);
        ctx.closePath();
        ctx.globalAlpha = .024 + .004 * Math.cos(time * .4);
        ctx.fill();
      }
      ctx.lineWidth = Math.max(1, h * .0014);
      for (const ray of [-1, -.47, 0, .47, 1]) {
        ctx.globalAlpha = (ray === 0 ? .22 : .14) + .09 * inspect;
        ctx.beginPath();
        samples.forEach(([x, r], i) => i ? ctx.lineTo(x, r * ray) : ctx.moveTo(x, r * ray));
        ctx.stroke();
      }
      const sweepZ = ((time / 5.8 + .17) % 1) * 1.50 - .21;
      if (sweepZ > -.08 && sweepZ < 1.08) {
        const reach = Math.max(6, length * .085);
        const center = sweepZ * length;
        const stripe = ctx.createLinearGradient(center - reach, 0, center + reach, 0);
        stripe.addColorStop(0, 'rgba(' + rgb + ',0)');
        stripe.addColorStop(.5, 'rgba(236,255,188,.94)');
        stripe.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.strokeStyle = stripe;
        for (const ray of [-1, 0, 1]) {
          ctx.globalAlpha = ray === 0 ? .94 : .56;
          ctx.lineWidth = ray === 0 ? Math.max(1.8, h * .003) : Math.max(1, h * .0018);
          ctx.beginPath();
          samples.forEach(([px, radius], i) => i ? ctx.lineTo(px, ray * radius) : ctx.moveTo(px, ray * radius));
          ctx.stroke();
        }
      }
      if (inspect > .01) {
        const radius = Math.max(.016 * h, 9);
        ctx.globalAlpha = .74 * inspect;
        ctx.strokeStyle = 'rgb(' + rgb + ')';
        for (const start of [.18, 1.18]) {
          ctx.beginPath();
          ctx.arc(length * focus, 0, radius, Math.PI * start, Math.PI * (start + .64));
          ctx.stroke();
        }
      }
      ctx.restore();
    },
    dispose() {},
  };
}

function readPath(value, fallback) {
  if (!value) return fallback;
  const points = value.trim().split(/[\s,]+/).map(Number);
  return points.length === 4 && points.every(Number.isFinite) ? points : fallback;
}

function photoProjection(image, canvas, path) {
  if (!image?.naturalWidth || !image.naturalHeight) return path;
  const picture = image.getBoundingClientRect();
  const frame = canvas.getBoundingClientRect();
  if (!frame.width || !frame.height || !picture.width || !picture.height) return path;
  const style = getComputedStyle(image);
  let w = picture.width, h = picture.height;
  if (style.objectFit === 'cover' || style.objectFit === 'contain') {
    const ratio = style.objectFit === 'cover' ? Math.max : Math.min;
    const scale = ratio(w / image.naturalWidth, h / image.naturalHeight);
    w = image.naturalWidth * scale;
    h = image.naturalHeight * scale;
  }
  const [horizontal, vertical] = style.objectPosition.split(' ');
  function align(value, slack) {
    if (value?.endsWith('%')) return parseFloat(value) * slack / 100;
    if (value?.endsWith('px')) return parseFloat(value);
    if (value === 'left' || value === 'top') return 0;
    if (value === 'right' || value === 'bottom') return slack;
    return slack * .5;
  }
  const left = picture.left - frame.left + align(horizontal, picture.width - w);
  const top = picture.top - frame.top + align(vertical, picture.height - h);
  return path.map((v, i) => i % 2 ? (top + v * h) / frame.height : (left + v * w) / frame.width);
}

export function mountOpticalScene(hero) {
  if (scenes.has(hero)) return scenes.get(hero);
  let canvas = hero.querySelector('[data-optical-scene]');
  if (!canvas) return;
  let renderer;
  let active = true;
  let visible = true;
  let paused = false;
  let globalMotion = true;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls = new AbortController();
  const signal = controls.signal;
  const toggle = hero.querySelector('[data-optical-pause]');
  const image = hero.querySelector('img[data-optical-art]');
  const mobileSource = image?.closest('picture')?.querySelector('source[media]');
  const mobilePicture = mobileSource ? window.matchMedia(mobileSource.media) : null;
  const desktopPath = readPath(hero.dataset.opticalPath, [.24, .56, .99, .475]);
  const mobilePath = readPath(hero.dataset.opticalPathMobile, image ? desktopPath : [-.02, .66, 1.04, .52]);
  const tint = /^#[0-9a-f]{6}$/i.test(hero.dataset.opticalTint || '') ? hero.dataset.opticalTint : '#c1ff50';
  const tintRgb = [1, 3, 5].map(i => parseInt(tint.slice(i, i + 2), 16) / 255);
  let path = desktopPath;
  let frame = 0, last = 0, time = 0, mouseX = 0, mouseY = 0, x = 0, y = 0;
  const focus = .54;
  let nearFocus = false, inspect = 0;
  let observer, resizer;

  function animated() {
    return !paused && globalMotion && !reduced.matches;
  }
  function render(now) {
    frame = 0;
    if (!active || !visible || document.hidden || !renderer) return;
    const delta = last ? Math.min(.10, (now - last) / 1000) : 0;
    if (delta > 0 && delta < 1 / 32) {
      if (animated()) frame = requestAnimationFrame(render);
      return;
    }
    last = now;
    const blend = animated() && delta > 0 ? 1 - Math.exp(-delta * 12) : 1;
    inspect += (Number(nearFocus) - inspect) * blend;
    x += ((animated() ? mouseX : 0) - x) * blend;
    y += ((animated() ? mouseY : 0) - y) * blend;
    if (animated()) time = (time + delta) % 1024;
    renderer.draw({
      x1: path[0] + x * .0005, y1: path[1] + y * .0006,
      x2: path[2] + x * .001, y2: path[3] + y * .0013,
      focus, time, tint: tintRgb, inspect,
    });
    if (animated()) frame = requestAnimationFrame(render);
  }
  function invalidate() {
    if (!frame && active && visible && !document.hidden) frame = requestAnimationFrame(render);
    if (!animated()) last = 0;
  }
  function visibility() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    invalidate();
  }
  function fit() {
    const box = canvas.getBoundingClientRect();
    const area = box.width * box.height;
    if (area < 1) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1550000 / area));
    const w = Math.max(1, Math.round(box.width * ratio)), h = Math.max(1, Math.round(box.height * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const useMobilePath = mobilePicture ? mobilePicture.matches : box.width <= 720;
    path = photoProjection(image, canvas, useMobilePath ? mobilePath : desktopPath);
    invalidate();
  }
  function useFallback() {
    renderer?.dispose();
    // Browsers lock a canvas to its first context type, including after a loss.
    const substitute = canvas.cloneNode(false);
    canvas.replaceWith(substitute);
    canvas = substitute;
    try { renderer = makeCanvas2D(canvas); } catch { renderer = null; }
    fit();
  }
  try { renderer = makeWebGL(canvas); } catch { renderer = null; }
  if (!renderer) useFallback();
  else canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); useFallback(); }, {signal});
  if (!renderer) return;
  canvas.setAttribute('aria-hidden', 'true');
  if (toggle) {
    if (!toggle.textContent.trim() && !toggle.getAttribute('aria-label')) toggle.setAttribute('aria-label', '暂停光束动效');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.addEventListener('click', () => {
      paused = !paused;
      hero.dataset.opticalPaused = String(paused);
      toggle.setAttribute('aria-pressed', String(paused));
      visibility();
    }, {signal});
  }
  window.addEventListener('beamweft:motion', event => {
    globalMotion = event.detail?.enabled !== false;
    visibility();
  }, {signal});
  hero.addEventListener('pointermove', event => {
    if (!animated() || event.pointerType !== 'mouse') return;
    const box = hero.getBoundingClientRect();
    mouseX = clamp((event.clientX - box.left) / box.width * 2 - 1, -1, 1);
    mouseY = clamp((event.clientY - box.top) / box.height * 2 - 1, -1, 1);
    const tx = (path[0] + (path[2] - path[0]) * focus) * box.width;
    const ty = (path[1] + (path[3] - path[1]) * focus) * box.height;
    nearFocus = Math.hypot(event.clientX - box.left - tx, event.clientY - box.top - ty) < box.height * .16;
  }, {signal, passive: true});
  hero.addEventListener('pointerleave', () => { mouseX = 0; mouseY = 0; nearFocus = false; }, {signal});
  image?.addEventListener('load', fit, {signal});
  if ('ResizeObserver' in window) {
    resizer = new ResizeObserver(fit);
    resizer.observe(hero);
  }
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visibility(); });
    observer.observe(hero);
  }
  window.addEventListener('resize', fit, {signal, passive: true});
  document.addEventListener('visibilitychange', visibility, {signal});
  reduced.addEventListener('change', visibility, {signal});
  fit();
  const destroy = () => {
    active = false;
    cancelAnimationFrame(frame);
    controls.abort();
    observer?.disconnect();
    resizer?.disconnect();
    renderer?.dispose();
    scenes.delete(hero);
  };
  scenes.set(hero, destroy);
  return destroy;
}

function start() {
  const stageViewport = window.matchMedia('(min-width:721px), (any-hover:hover) and (any-pointer:fine)');
  document.querySelectorAll('[data-optical-hero]').forEach(hero => {
    if (!hero.querySelector('[data-laser-stage]')) { mountOpticalScene(hero); return; }
    const sync = () => stageViewport.matches ? scenes.get(hero)?.() : mountOpticalScene(hero);
    sync(); stageViewport.addEventListener('change', sync);
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
else start();
