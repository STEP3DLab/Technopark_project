import { readSettings, writeSettings } from '../storage.js?v=1.4.0';
import { setupMap } from './map.js?v=20261209a';

const el = (id) => document.getElementById(id);
const map = setupMap();
const form = el('survey');
const googleAction =
  'https://docs.google.com/forms/d/e/1FAIpQLSfmQsQlM71AECnh54VuNQlrIW2Cd6WrgZ6GJh3cxxNmkzRCUA/formResponse?embedded=true&hl=ru';
const fields = {
  stand: 1331411228,
  recognized: 717025027,
  count: 1636456629,
  layout: 28061933,
  distinction: 505656331,
  whole: 480914392,
  familiar: 1412069869,
  comment: 1680993060,
  marks: 808826688,
  geometry: 425195227,
  run: 576892775,
};
const stationPrompts = {
  1: 'Где вам было легче всего проследить границу формы?',
  2: 'Какие части рельефа было проще всего отделить друг от друга?',
  3: 'Что на ощупь казалось ближе к вам, а что дальше?',
};
const count = {
  key: 'count',
  title: 'Сколько отдельных объектов вы различили?',
  options: ['Ни одного', '1', '2–3', '4–5', '6 и более', 'Не могу определить'],
};
const impressions = [
  {
    key: 'layout',
    title: 'Понятно ли, как предметы расположены друг относительно друга?',
    options: ['Да, уверенно', 'Частично', 'Нет', 'Затрудняюсь ответить'],
  },
  {
    key: 'distinction',
    title: 'Легко ли было различать соседние формы?',
    scale: true,
    hint: '1 — очень трудно, 5 — очень легко',
  },
  {
    key: 'whole',
    title: 'Насколько понятна картина в целом?',
    scale: true,
    hint: '1 — совсем непонятна, 5 — полностью понятна',
  },
  {
    key: 'familiar',
    title: 'До начала вы знали, какая картина в коробке?',
    options: ['Да', 'Возможно', 'Нет', 'Не могу определить'],
  },
];
const settings = readSettings() || {};
for (const name of ['large', 'contrast']) {
  const button = el(name);
  function apply() {
    document.documentElement.classList.toggle(name, !!settings[name]);
    button.setAttribute('aria-pressed', String(!!settings[name]));
  }
  apply();
  button.onclick = () => {
    settings[name] = !settings[name];
    writeSettings({ ...readSettings(), [name]: settings[name] });
    apply();
  };
}
function skipQuestion(button) {
  announce('Вопрос оставлен без ответа.');
  const section = button.closest('section');
  const blocks = [...section.querySelectorAll('.question, .map-box, .actions')];
  const next = blocks[blocks.indexOf(button.closest('.question')) + 1];
  const control =
    next?.querySelector('input:checked') || next?.querySelector('textarea, input, summary, button');
  control?.focus();
}
function buildChoices(q, target) {
  const wrapper = document.createElement('div');
  wrapper.className = 'question';
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.className = 'prompt';
  legend.textContent = q.title;
  group.append(legend);
  if (q.hint) {
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.id = `${q.key}-hint`;
    hint.textContent = q.hint;
    group.append(hint);
    group.setAttribute('aria-describedby', hint.id);
  }
  const row = document.createElement('div');
  row.className = q.scale ? 'choices scale' : 'choices';
  for (const value of q.options || ['1', '2', '3', '4', '5']) {
    const label = document.createElement('label');
    label.className = 'choice';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = q.key;
    input.value = value;
    const span = document.createElement('span');
    span.textContent = value;
    label.append(input, span);
    row.append(label);
  }
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'skip';
  skip.textContent = 'Пропустить';
  skip.setAttribute('aria-label', `Пропустить вопрос «${q.title}»`);
  skip.onclick = () => {
    const checked = group.querySelector('input:checked');
    if (checked) checked.checked = false;
    skipQuestion(skip);
  };
  row.append(skip);
  group.append(row);
  wrapper.append(group);
  target.append(wrapper);
}
buildChoices(count, el('count-question'));
impressions.forEach((q) => buildChoices(q, el('impression-questions')));
const status = document.createElement('span');
status.setAttribute('role', 'status');
status.className = 'sr-only';
document.body.append(status);
function announce(message) {
  status.textContent = '';
  requestAnimationFrame(() => {
    status.textContent = message;
  });
}
const unsureText = el('unsure').textContent;
function syncUnsure() {
  el('unsure').setAttribute('aria-pressed', String(el('recognized').value.trim() === unsureText));
}
el('unsure').onclick = () => {
  const value = el('recognized').value.trim();
  if (value === unsureText) el('recognized').value = '';
  else if (!value || window.confirm('Заменить введённый текст ответом «Не удалось узнать»?'))
    el('recognized').value = unsureText;
  syncUnsure();
};
el('recognized').oninput = syncUnsure;
for (const button of form.querySelectorAll('[data-clear]'))
  button.onclick = () => {
    el(button.dataset.clear).value = '';
    syncUnsure();
    skipQuestion(button);
  };

let station = '',
  runId = '',
  phase = 'welcome';
const pinned = new URLSearchParams(location.search).get('stand');
function screen(which, focus = true) {
  phase = which;
  form.hidden = !['touch', 'impression'].includes(which);
  for (const id of ['welcome', 'touch', 'impression', 'receipt']) el(id).hidden = id !== which;
  el('progress').textContent = which === 'touch' ? 'Шаг 1 из 2' : 'Шаг 2 из 2';
  if (focus) {
    el(which).querySelector('h1').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function clearVisit() {
  form.reset();
  map.reset();
  syncUnsure();
  el('send-error').hidden = true;
  el('receipt-window').replaceChildren();
  status.textContent = '';
  station = '';
  runId = '';
}
function newRunId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join(
    '-'
  );
}
function start(id, focus = true) {
  clearVisit();
  station = id;
  runId = newRunId();
  el('station').textContent = `Стенд ${id}`;
  el('comment-label').textContent = stationPrompts[id];
  screen('touch', focus);
}
function hasAnswers() {
  return (
    map.dirty ||
    !!el('recognized').value.trim() ||
    !!el('comment').value.trim() ||
    !!form.querySelector('input[type="radio"]:checked')
  );
}
for (const link of document.querySelectorAll('[data-stand]'))
  link.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    start(link.dataset.stand);
  };
el('choose').onclick = () => {
  if (hasAnswers() && !window.confirm('Начать заново на другом стенде? Текущие ответы будут сброшены.'))
    return;
  clearVisit();
  screen('welcome');
};
el('next').onclick = () => {
  if (map.ready()) screen('impression');
};
el('back').onclick = () => screen('touch');
function collect() {
  const values = new FormData(form);
  const marks = map.result();
  const answers = {
    stand: `Стенд ${station}`,
    recognized: el('recognized').value.trim(),
    comment: el('comment').value.trim(),
    marks: marks.summary,
    geometry: marks.geometry,
    run: runId,
  };
  for (const q of [count, ...impressions]) answers[q.key] = values.get(q.key);
  return answers;
}
function addHidden(target, name, value) {
  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = name;
  input.value = value;
  target.append(input);
}
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (phase !== 'impression') return;
  if (!navigator.onLine) {
    const error = el('send-error');
    error.textContent =
      'Нет связи с интернетом. Ответы остались в этой вкладке. Подключитесь и отправьте их ещё раз.';
    error.hidden = false;
    return;
  }
  el('send-error').hidden = true;
  const answers = collect();
  const frame = document.createElement('iframe');
  frame.name = `receipt-${runId}`;
  frame.title = 'Подтверждение записи ответа от Google Форм';
  frame.referrerPolicy = 'no-referrer';
  el('receipt-window').replaceChildren(frame);
  const post = document.createElement('form');
  post.hidden = true;
  post.method = 'POST';
  post.action = googleAction;
  post.target = frame.name;
  post.acceptCharset = 'UTF-8';
  for (const [key, value] of Object.entries(answers))
    if (value) addHidden(post, `entry.${fields[key]}`, value);
  addHidden(post, 'fvv', '1');
  addHidden(post, 'pageHistory', '0');
  el('receipt-stand').textContent = `Стенд ${station}`;
  screen('receipt');
  // The visible Google receipt is the acknowledgement. A frame load or an opaque fetch is insufficient.
  document.body.append(post);
  post.submit();
  post.remove();
});
el('retry').onclick = () => {
  el('receipt-window').replaceChildren();
  screen('impression');
};
el('another').onclick = () => {
  if (stationPrompts[pinned] && pinned === station) start(pinned);
  else {
    clearVisit();
    screen('welcome');
  }
};
window.addEventListener('beforeunload', (event) => {
  if ((phase === 'touch' || phase === 'impression') && hasAnswers()) {
    event.preventDefault();
    event.returnValue = '';
  }
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    clearVisit();
    if (Object.hasOwn(stationPrompts, pinned)) start(pinned);
    else screen('welcome');
  }
});
if (Object.hasOwn(stationPrompts, pinned)) start(pinned, false);
else screen('welcome', false);
