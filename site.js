const motion = document.querySelector('[data-motion]');
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
try { paused = localStorage.getItem('beamweft-motion') === 'off'; } catch {}
function applyMotion() {
  const off = paused || preference.matches;
  document.documentElement.dataset.motion = off ? 'off' : 'on';
  motion.setAttribute('aria-pressed', String(off));
  motion.querySelector('span').textContent = preference.matches ? '已跟随系统减少动效' : paused ? '恢复动效' : '暂停动效';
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
  overview: {src:'./assets/workbench.webp', caption:'全链路光路 · 808→1064→532→354.67 nm 调 Q 倍频和频整机', alt:'BeamWeft 工作台中的 808 到 355 nm 多段全链路光路、光谱着色光束包络与仿真结果'},
  mirror: {src:'./assets/mirror.webp', caption:'元件参数抽屉 · 选中 LBO 晶体直接微调整机坐标与物理参数', alt:'BeamWeft 暗色工作台打开右侧属性抽屉查看与微调 LBO 晶体坐标和长度'},
  agent: {src:'./assets/agent.webp', caption:'Agent 同屏协作 · 左侧改光路，右侧直接交给内置 Agent 分析推演', alt:'BeamWeft 左侧全链路光学画布与右侧工程对话 Agent 同屏协作界面'},
  toolkit: {src:'./assets/toolkit-overview.webp', caption:'AI 工具箱全链路出图 · 808→1064→532→354.67 nm 11 节点求解与 355 nm 二维光斑', alt:'BeamWeft Agent Toolkit 自动生成的 808 到 354.67 nm 暗色三栏全链路光学总图与二维光斑热图'}
};
const buttons = [...document.querySelectorAll('[data-view]')];
document.querySelector('.views').hidden = false;
const image = document.querySelector('[data-work-image]');
const caption = document.querySelector('[data-caption]');
const full = document.querySelector('[data-enlarge]');
const dialog = document.querySelector('.lightbox');
const expanded = dialog.querySelector('img');
let active = views.overview;
image.dataset.crop = 'overview';
let shutter;
function selectView(key) {
  if (views[key] === active) return;
  shutter?.abort();
  const animate = document.documentElement.dataset.motion !== 'off' && typeof image.animate === 'function' &&
    typeof image.decode === 'function' && image.complete && image.naturalWidth > 0;
  const prior = animate ? image.cloneNode(false) : null;
  if (prior) {
    prior.removeAttribute('data-work-image');
    prior.removeAttribute('loading');
    prior.alt = '';
    prior.className = 'last-view';
    image.before(prior);
    image.style.opacity = '0';
  }
  active = views[key];
  buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.view === key)));
  image.src = active.src;
  image.alt = active.alt;
  image.dataset.crop = key;
  full.href = active.src;
  full.setAttribute('aria-label', '放大截图，' + active.caption);
  caption.textContent = active.caption;
  if (prior) {
    const controller = new AbortController();
    shutter = controller;
    let opening;
    controller.signal.addEventListener('abort', () => {
      opening?.cancel();
      image.style.opacity = '';
      prior.remove();
    }, {once:true});
    image.decode().then(() => {
      if (controller.signal.aborted) return;
      image.style.opacity = '';
      opening = image.animate([{clipPath:'circle(0% at 54% 52%)'}, {clipPath:'circle(114% at 54% 52%)'}],
        {duration:560, easing:'cubic-bezier(.19,.76,.3,1)'});
      return opening.finished;
    }).catch(() => {}).finally(() => controller.abort());
  }
}
window.addEventListener('beamweft:motion', event => { if (!event.detail?.enabled) shutter?.abort(); });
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
  expanded.src = active.src;
  expanded.alt = active.alt;
  dialog.querySelector('p').textContent = active.caption;
  dialog.showModal();
});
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
for (const btn of document.querySelectorAll('[data-copy-wechat]')) {
  btn.addEventListener('click', async () => {
    const id = btn.dataset.copyWechat || '13716482732';
    try {
      await navigator.clipboard.writeText(id);
      showToast('已复制微信号：' + id + '，添加时请备注 BeamWeft');
    } catch {
      window.prompt('请复制作者微信号（添加时备注 BeamWeft）：', id);
    }
  });
}

