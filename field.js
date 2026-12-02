// These graphic fields live behind the section headings. The resonator plot
// on the instrument is generated independently by the numerical solver.
function mountField(canvas) {
  let ctx;
  try { ctx = canvas.getContext('2d', {alpha:true}); } catch { return; }
  if (!ctx) return;
  const compact = matchMedia('(max-width:720px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const owner = canvas.parentElement;
  const cavity = canvas.dataset.field === 'cavity';
  let w = 0, h = 0, frame = 0, visible = false, time = 0, previous = 0;
  let target = .5, pointer = .5;
  const palette = cavity ? ['151,227,185','187,246,123'] : ['117,217,200','190,236,116'];

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const midX = w * (compact.matches ? .67 : .69);
    const midY = h * (.48 + .07 * Math.sin(time * .41));
    const steer = (pointer - .5) * .42;
    const rings = compact.matches ? 35 : 62;
    const steps = compact.matches ? 80 : 110;
    // Project many cross sections of one gently turning optical caustic.
    // Each loop is broken on its back face to preserve the fine-line silhouette.
    for (let i = 0; i < rings; i++) {
      const s = i / (rings - 1);
      const z = s * 2 - 1;
      const wave = time * .38 + z * 2.7 + steer;
      const throat = cavity ? .16 + 1.04 * z * z : .34 + .55 * Math.sin(s * 2.7 + .18) ** 2;
      const radius = h * (.24 + .16 * Math.sin(wave * .79)) + h * .13;
      const cx = midX + z * w * (compact.matches ? .49 : .37);
      const cy = midY + Math.sin(wave + s * 3.6) * h * (cavity ? .13 : .20);
      const twist = wave + .8 * Math.sin(time * .32);
      const opacity = .10 + .19 * (1 + Math.cos(6.1 * s - time * .55)) / 2;
      ctx.beginPath();
      for (let j = 0; j <= steps; j++) {
        const a = j / steps * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const rim = cavity ? 1 : 1 + .14 * Math.sin(3 * a + twist);
        const x = cx + throat * radius * rim * (ca * .47 + sa * .27 * Math.sin(twist));
        const y = cy + throat * radius * rim * (sa * .99 + ca * .21 * Math.cos(twist));
        if (j === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.strokeStyle = 'rgba(' + palette[(i % 11 < 3) ? 1 : 0] + ',' + opacity + ')';
      ctx.lineWidth = (i % 11 === 0) ? 1.25 : .72;
      ctx.stroke();
    }
  }
  function canMove() {
    return visible && !document.hidden && !reduced.matches &&
      document.documentElement.dataset.motion !== 'off' && !navigator.connection?.saveData;
  }
  function tick(now) {
    frame = 0;
    if (!canMove()) return;
    if (!previous || now - previous >= 45) {
      const dt = previous ? Math.min(.09, (now - previous) / 1000) : 0;
      time = (time + dt) % 10000;
      pointer += (target - pointer) * .14;
      draw();
      previous = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (canMove()) frame = requestAnimationFrame(tick);
    else if (visible && !document.hidden) draw();
  }
  function size() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width; h = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 1.35);
    canvas.width = Math.max(1,Math.round(w * dpr));
    canvas.height = Math.max(1,Math.round(h * dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if (visible) draw();
  }
  owner.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !canMove()) return;
    const box = owner.getBoundingClientRect();
    target = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
  }, {passive:true});
  owner.addEventListener('pointerleave', () => { target = .5; });
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);
  else window.addEventListener('resize', size, {passive:true});
  size();
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  else { visible = true; schedule(); }
  reduced.addEventListener('change', schedule);
  window.addEventListener('beamweft:motion', schedule);
  document.addEventListener('visibilitychange', schedule);
}
document.querySelectorAll('canvas[data-field]').forEach(mountField);

