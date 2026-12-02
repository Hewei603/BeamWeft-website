const desktop = matchMedia('(min-width:721px), (any-hover:hover) and (any-pointer:fine)');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const connection = navigator.connection;

for (const host of document.querySelectorAll('[data-laser-stage]')) {
  let handle = null;
  let loading = false;
  let failed = false;
  let nearby = false;
  const allowMotion = () => desktop.matches && !reduced.matches && !connection?.saveData &&
    document.documentElement.dataset.motion !== 'off';

  async function update() {
    if (!desktop.matches && handle) {
      handle.dispose();
      handle = null;
      host.removeAttribute('data-live');
    }
    if (handle) { handle.update(); return; }
    if (loading || failed || !nearby || document.hidden || !allowMotion()) return;
    loading = true;
    try {
      // Keep the rendering engine and geometry out of the initial page load.
      const {mountStage} = await import('./assets/hero/laser-renderer.js');
      if (!allowMotion() || document.hidden || !nearby) return;
      handle = await mountStage(host,new URL('./assets/hero-optics.glb',import.meta.url).href,allowMotion,live=>{
        host.toggleAttribute('data-live',live);
        if (!live) { failed = true; handle = null; }
      });
      if (!desktop.matches) { handle.dispose(); handle = null; host.removeAttribute('data-live'); }
      else handle.update();
    } catch {
      failed = true;
      host.removeAttribute('data-live');
    } finally {
      loading = false;
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      nearby = entry.isIntersecting;
      update();
    }).observe(host.closest('.hero'));
  } else { nearby=true; update(); }
  desktop.addEventListener('change',update);
  reduced.addEventListener('change',update);
  connection?.addEventListener?.('change',update);
  window.addEventListener('beamweft:motion',update);
  document.addEventListener('visibilitychange',update);
}

