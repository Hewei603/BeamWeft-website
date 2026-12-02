// The image is the first paint and the permanent fallback for the decorative film.
export function mountFilm(video) {
  const hero = video.closest('[data-optical-hero]');
  const scan = hero.querySelector('[data-scan-toggle]');
  const mobile = matchMedia('(max-width:720px)');
  const stageViewport = matchMedia('(min-width:721px), (any-hover:hover) and (any-pointer:fine)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const connection = navigator.connection;
  let inView = false;
  let request = 0;
  let current = '';

  function mayPlay() {
    const usesDesktopStage = stageViewport.matches && hero.querySelector('[data-laser-stage]');
    return !usesDesktopStage && inView && !document.hidden && !reduced.matches && !connection?.saveData &&
      document.documentElement.dataset.motion !== 'off' && scan?.getAttribute('aria-pressed') !== 'true';
  }
  function update() {
    const id = ++request;
    if (!mayPlay()) {
      video.pause();
      video.removeAttribute('data-playing');
      return;
    }
    const url = mobile.matches ? video.dataset.mobile : video.dataset.desktop;
    if (current !== url) {
      video.removeAttribute('data-playing');
      video.src = url;
      current = url;
    }
    video.muted = true;
    const play = video.play();
    play?.then(() => {
      if (id === request && mayPlay()) video.toggleAttribute('data-playing', true);
    }).catch(() => {
      if (id === request) video.removeAttribute('data-playing');
    });
  }
  video.addEventListener('playing', () => {
    if (mayPlay()) video.toggleAttribute('data-playing', true);
    else video.pause();
  });
  video.addEventListener('error', () => video.removeAttribute('data-playing'));
  mobile.addEventListener('change', update);
  stageViewport.addEventListener('change', update);
  reduced.addEventListener('change', update);
  connection?.addEventListener?.('change', update);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('beamweft:motion', update);
  window.addEventListener('pageshow', update);
  if (scan) new MutationObserver(update).observe(scan, {attributes:true, attributeFilter:['aria-pressed']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }).observe(hero);
  } else {
    inView = true;
    update();
  }
}
document.querySelectorAll('video[data-optical-film]').forEach(mountFilm);

