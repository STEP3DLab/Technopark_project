import {readSettings, writeSettings} from './storage.js';

const panel = document.getElementById('accessibility-panel');
const toggle = document.getElementById('accessibility-toggle');
const closeButton = document.getElementById('accessibility-close');
const settings = readSettings() || {};

function setPanel(open, returnFocus = false) {
  panel.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  if (open) closeButton.focus();
  else if (returnFocus) toggle.focus();
}

for (const [id, key] of [['large-text', 'large'], ['high-contrast', 'contrast']]) {
  const input = document.getElementById(id);
  input.checked = Boolean(settings[key]);
  document.documentElement.classList.toggle(id, input.checked);
  input.addEventListener('change', () => {
    settings[key] = input.checked;
    document.documentElement.classList.toggle(id, input.checked);
    writeSettings(settings);
  });
}

toggle.hidden = false;
toggle.addEventListener('click', () => setPanel(panel.hidden));
closeButton.addEventListener('click', () => setPanel(false, true));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !panel.hidden) setPanel(false, true);
});
document.addEventListener('click', event => {
  if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) setPanel(false);
});
document.addEventListener('focusin', event => {
  if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) setPanel(false);
});

const dialog = document.getElementById('artwork-detail');
if (typeof dialog.showModal === 'function') {
  const enlarged = document.getElementById('detail-image');
  document.getElementById('close-detail').addEventListener('click', () => dialog.close());
  for (const link of document.querySelectorAll('.relief-image')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enlarged.src = link.href;
      enlarged.alt = link.querySelector('img').alt;
      document.getElementById('detail-title').textContent = link.closest('figure').querySelector('h3').textContent;
      dialog.showModal();
    });
  }
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

// Links printed before the conference can contain fragments from the retired app.
function resolveFragment() {
  if (location.hash && !document.getElementById(location.hash.slice(1))) {
    history.replaceState(null, '', location.pathname + location.search + '#home');
    window.scrollTo({top: 0, behavior: 'instant'});
  }
}

resolveFragment();
window.addEventListener('hashchange', resolveFragment);
