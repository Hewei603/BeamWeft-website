import { t } from './i18n.js';

const motion = document.querySelector('[data-motion]');
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
try { paused = localStorage.getItem('beamweft-motion') === 'off'; } catch {}
function applyMotion() {
  const off = paused || preference.matches;
  document.documentElement.dataset.motion = off ? 'off' : 'on';
  motion.setAttribute('aria-pressed', String(off));
  motion.querySelector('span').textContent = preference.matches
    ? t('已跟随系统减少动效', 'Reduced motion')
    : paused ? t('恢复动效', 'Resume') : t('暂停动效', 'Pause');
  motion.querySelector('use').setAttribute('href', off ? '#play-icon' : '#pause-icon');
  motion.disabled = preference.matches;
  motion.title = motion.querySelector('span').textContent;
  window.dispatchEvent(new CustomEvent('beamweft:motion', {detail:{enabled:!off}}));
}
motion.addEventListener('click', () => {
  paused = !paused;
  try { localStorage.setItem('beamweft-motion', paused ? 'off' : 'on'); } catch {}
  applyMotion();
});
preference.addEventListener('change', applyMotion);
motion.hidden = false;
applyMotion();
// Some browsers execute the scene's DOMContentLoaded hook after deferred modules.
if (document.readyState !== 'complete') window.addEventListener('load', applyMotion, {once:true});

const views = {
  raman: {
    video: './assets/demo-raman.mp4',
    poster: './assets/demo-raman.webp',
    caption: {
      zh: '拉曼全链路 · 1064→1176.8 nm KGW 主动调 Q 热腔、受激拉曼转换与二维 Stokes 接收光斑',
      en: 'Raman SystemChain · 1064→1176.8 nm KGW active Q-switched thermal cavity, SRS conversion & 2D Stokes spot',
    },
    alt: {
      zh: '1064 到 1176.8 nm KGW 受激拉曼激光全链路多段光路、沿程光斑半径与接收面二维光斑动态演示',
      en: '1064 to 1176.8 nm KGW stimulated Raman multi-stage optical schematic, beam envelope & 2D receiver spot demo',
    },
  },
  thermal: {
    video: './assets/demo-thermal.mp4',
    poster: './assets/demo-thermal.webp',
    caption: {
      zh: '热透镜 2D 稳定区 · 1030 nm Yb:YAG 折叠热腔像散演化、双稳区参数图与输出光斑热漂移',
      en: 'Thermal 2D Stability · 1030 nm Yb:YAG folded cavity T/S astigmatism, dual stability zones & thermal spot drift',
    },
    alt: {
      zh: '1030 nm Yb:YAG 折叠热腔随热透镜焦距扫描的 T/S 像散光束包络与 2D 稳定区实时动态演示',
      en: '1030 nm Yb:YAG folded thermal cavity scanning f_th with T/S beam envelopes and 2D stability map',
    },
  },
  pulse: {
    video: './assets/demo-pulse-tmm.mp4',
    poster: './assets/demo-pulse-tmm.webp',
    caption: {
      zh: '调Q放大 × 镀膜 · 10 kHz 主动调 Q 速率方程与 Frantz–Nodvik 饱和放大 + 21 层介质膜 TMM 偏振分光',
      en: 'Q-Switch × TMM · 10 kHz active Q-switch rate equations, Frantz–Nodvik amplification & 21-layer TMM s/p spectra',
    },
    alt: {
      zh: '主动调 Q 脉冲放大波形演化与 21 层 Ta2O5/SiO2 介质膜随入射角扫描的 TMM s/p 偏振反射谱动态演示',
      en: 'Active Q-switch pulse amplification waveform and 21-layer Ta2O5/SiO2 TMM s/p reflectance spectrum scan',
    },
  },
  fresnel: {
    video: './assets/demo-fresnel.mp4',
    poster: './assets/demo-fresnel.webp',
    caption: {
      zh: '2D 菲涅耳衍射 · 515 nm 硬边圆孔 2D 标量 FFT 传播：近场衍射波纹 → 焦面艾里斑 → 远场旁瓣环',
      en: '2D Fresnel FFT · 515 nm hard circular aperture propagation: near-field ripples → focal Airy disk → far-field rings',
    },
    alt: {
      zh: '515 nm 硬边圆孔 2D 菲涅耳标量衍射沿程光强热图、横向截面与焦散包络动态演示',
      en: '515 nm hard-aperture 2D Fresnel scalar diffraction intensity map, cross-section & caustic evolution',
    },
  },
};
const viewCaption = v => t(v.caption.zh, v.caption.en);
const viewAlt = v => t(v.alt.zh, v.alt.en);
const buttons = [...document.querySelectorAll('[data-view]')];
document.querySelector('.views').hidden = false;
const video = document.querySelector('[data-work-video]');
const caption = document.querySelector('[data-caption]');
const full = document.querySelector('[data-enlarge]');
const dialog = document.querySelector('.lightbox');
const expandedVideo = dialog.querySelector('[data-light-video]');
let active = views.thermal;

function syncWorkVideo() {
  if (!video) return;
  if (document.documentElement.dataset.motion === 'off') {
    video.pause();
  } else {
    video.play().catch(() => {});
  }
}

function syncViewCopy() {
  if (video) video.setAttribute('aria-label', viewAlt(active));
  full.setAttribute('aria-label', t('放大查看动态演示，', 'Expand live simulation demo: ') + viewCaption(active));
  caption.textContent = viewCaption(active);
}

function selectView(key) {
  if (!views[key] || views[key] === active) return;
  active = views[key];
  buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.view === key)));
  if (video) {
    video.poster = active.poster;
    video.src = active.video;
    video.load();
    syncWorkVideo();
  }
  full.href = active.video;
  syncViewCopy();
}
window.addEventListener('beamweft:motion', syncWorkVideo);
window.addEventListener('beamweft:lang', () => {
  applyMotion();
  syncViewCopy();
});
syncWorkVideo();
syncViewCopy();

for (const [index, button] of buttons.entries()) {
  button.addEventListener('click', () => selectView(button.dataset.view));
  button.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const step = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : -1;
    const next = buttons[(index + step + buttons.length) % buttons.length];
    next.focus();
    next.click();
  });
}
full.addEventListener('click', event => {
  if (typeof dialog.showModal !== 'function' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (expandedVideo) {
    expandedVideo.poster = active.poster;
    expandedVideo.src = active.video;
    expandedVideo.setAttribute('aria-label', viewAlt(active));
    expandedVideo.load();
    if (document.documentElement.dataset.motion !== 'off') expandedVideo.play().catch(() => {});
  }
  dialog.querySelector('p').textContent = viewCaption(active);
  dialog.showModal();
});
dialog.addEventListener('close', () => { expandedVideo?.pause(); });
dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

const toast = document.querySelector('[data-copy-toast]');
let toastTimer;
function showToast(msg) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 2600);
}
for (const btn of document.querySelectorAll('[data-copy-email]')) {
  btn.addEventListener('click', async () => {
    const email = btn.dataset.copyEmail || 'contact@beamweft.com';
    try {
      await navigator.clipboard.writeText(email);
      showToast(t('已复制官方邮箱：', 'Copied email: ') + email);
    } catch {
      window.prompt(t('请复制 BeamWeft 官方邮箱：', 'Copy BeamWeft email:'), email);
    }
  });
}
const qrDialog = document.querySelector('.qr-dialog');
const qrTrigger = document.querySelector('[data-enlarge-qr]');
if (qrDialog && qrTrigger) {
  qrTrigger.addEventListener('click', () => {
    if (typeof qrDialog.showModal === 'function') qrDialog.showModal();
    else qrDialog.setAttribute('open', '');
  });
  qrDialog.querySelector('button')?.addEventListener('click', () => qrDialog.close());
  qrDialog.addEventListener('click', event => {
    if (event.target !== qrDialog) return;
    const bounds = qrDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) qrDialog.close();
  });
}

const topHeader = document.querySelector('.top');
const menuToggle = document.querySelector('[data-menu-toggle]');
const primaryNav = document.getElementById('primary-nav');
if (topHeader && menuToggle && primaryNav) {
  const setMenuOpen = open => {
    topHeader.toggleAttribute('data-nav-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? t('关闭导航菜单', 'Close navigation menu') : t('展开导航菜单', 'Open navigation menu'));
    const useEl = menuToggle.querySelector('use');
    if (useEl) useEl.setAttribute('href', open ? '#close-icon' : '#menu-icon');
  };
  menuToggle.addEventListener('click', () => setMenuOpen(!topHeader.hasAttribute('data-nav-open')));
  primaryNav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenuOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && topHeader.hasAttribute('data-nav-open')) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (topHeader.hasAttribute('data-nav-open') && !topHeader.contains(event.target)) setMenuOpen(false);
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', event => {
    if (event.matches) setMenuOpen(false);
  });
}

