(() => {
  const KEY = 'beamweft-kb-theme';
  const root = document.documentElement;
  const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
  const initial = saved === 'light' || saved === 'dark' ? saved : 'dark';

  function applyTheme(mode) {
    root.dataset.theme = mode;
    try { localStorage.setItem(KEY, mode); } catch {}
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.textContent = mode === 'dark' ? '☀ 纸白阅读' : '☾ 暗色阅读';
      btn.setAttribute('aria-pressed', String(mode === 'light'));
    });
    document.querySelectorAll('img[data-dark][data-light]').forEach(img => {
      const next = mode === 'light' ? img.dataset.light : img.dataset.dark;
      if (next && img.getAttribute('src') !== next) img.setAttribute('src', next);
    });
  }

  applyTheme(initial);

  document.addEventListener('click', e => {
    const toggle = e.target.closest('[data-theme-toggle]');
    if (toggle) {
      applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
      return;
    }
    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      const val = copyBtn.getAttribute('data-copy');
      if (val && navigator.clipboard) {
        navigator.clipboard.writeText(val).then(() => {
          const orig = copyBtn.textContent;
          copyBtn.textContent = '已复制 ✓';
          setTimeout(() => { copyBtn.textContent = orig; }, 1600);
        }).catch(() => {});
      }
    }
  });
})();
