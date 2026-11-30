'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const player = require('../comics-player.js');

function fixture() {
  return {
    id: 'data', number: 3, title: 'Лишнее в кадре', subtitle: 'Публикация скриншота', art: 'assets/comics/data.webp', minutes: 3,
    panels: ['setup', 'temptation', 'pause', 'risk', 'safe', 'resolution'].map((id, frame) => ({ id, frame, caption: 'Кадр ' + id, speaker: 'Аня', dialogue: 'Реплика ' + id, alt: 'Сцена ' + id })),
    decision: { prompt: 'Что передать?', options: [
      { id: 'a', text: 'Полный экран', correct: false, consequence: 'Остались личные данные.', why: 'Адрес и уведомление не нужны для обращения.' },
      { id: 'b', text: 'Проверенную копию', correct: true, consequence: 'Нужный контекст сохранён.', why: 'Обращение содержит только разрешённые сведения.' },
      { id: 'c', text: 'Закрытый чат', correct: false, consequence: 'Лишнее осталось.', why: 'Канал не заменяет минимизацию.' }
    ] }, takeaway: 'Проверяйте итоговую копию.', transfer: 'Подготовьте учебный пример.'
  };
}

function harness(episode = fixture()) {
  const listeners = new Map(), calls = [];
  const container = {
    innerHTML: '',
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
    contains(el) { return el.owner === container; },
    querySelector() { return { focus() {} }; }
  };
  const controller = player.render(container, { episode, onComplete: id => calls.push(id) });
  return {
    container, calls, controller, listeners,
    click(action, attrs = {}) {
      const data = { 'data-cm-action': action, ...attrs };
      const el = { owner: container, disabled: false, closest() { return this; }, getAttribute(key) { return data[key] ?? null; } };
      listeners.get('click')?.({ target: el });
    }
  };
}

test('a story requires a decision and explicit final acknowledgement, without awarding an exam result', () => {
  const h = harness();
  h.click('complete');
  h.click('stage', { 'data-cm-stage': '4' });
  h.click('choose', { 'data-cm-choice': 'b' });
  assert.deepEqual(h.calls, []);
  h.click('next'); h.click('next'); h.click('next');
  assert.match(h.container.innerHTML, /Теперь решаете вы/);
  h.click('choose', { 'data-cm-choice': 'b' });
  assert.match(h.container.innerHTML, /Что меняет это решение/);
  assert.match(h.container.innerHTML, /Безопасное решение:<\/strong> Проверенную копию/);
  assert.doesNotMatch(h.container.innerHTML, /Ваш первый выбор/);
  h.click('complete');
  assert.deepEqual(h.calls, []);
  h.click('next');
  assert.match(h.container.innerHTML, /Запомните действие/);
  assert.deepEqual(h.calls, []);
  h.click('complete'); h.click('complete');
  assert.deepEqual(h.calls, ['data']);
  h.click('restart'); h.click('next'); h.click('next');
  h.click('choose', { 'data-cm-choice': 'b' }); h.click('next'); h.click('complete');
  assert.deepEqual(h.calls, ['data'], 're-reading does not emit duplicate completion');
});

test('an unsafe choice reveals its consequence and cannot bypass the safe action', () => {
  const h = harness();
  h.click('next'); h.click('next'); h.click('choose', { 'data-cm-choice': 'a' });
  assert.match(h.container.innerHTML, /Что осталось без защиты/);
  assert.match(h.container.innerHTML, /Ваш выбор<\/span><p>Полный экран/);
  h.click('next'); h.click('stage', { 'data-cm-stage': '4' }); h.click('complete');
  assert.deepEqual(h.calls, []);
  assert.match(h.container.innerHTML, /Разобрать безопасный ход/);
  h.click('safe');
  assert.match(h.container.innerHTML, /Что меняет это решение/);
  assert.match(h.container.innerHTML, /Ваш первый выбор<\/span><p>Полный экран/);
  assert.match(h.container.innerHTML, /Безопасное решение:<\/strong> Проверенную копию/);
  h.click('next'); h.click('complete');
  assert.deepEqual(h.calls, ['data']);
});

test('changing a choice resets the branch gate; malformed choices and cross-instance events are ignored', () => {
  const h = harness();
  h.click('next'); h.click('next'); h.click('choose', { 'data-cm-choice': 'missing' });
  assert.match(h.container.innerHTML, /Теперь решаете вы/);
  h.click('choose', { 'data-cm-choice': 'b' }); h.click('next'); h.click('previous'); h.click('retry');
  h.click('choose', { 'data-cm-choice': 'c' }); h.click('stage', { 'data-cm-stage': '4' }); h.click('complete');
  assert.deepEqual(h.calls, []);
  h.listeners.get('click')({ target: { closest() { return this; }, getAttribute() { return 'complete'; } } });
  assert.deepEqual(h.calls, []);
});

test('mounting a new episode cleans the old listener; text is escaped and missing panels fail early', () => {
  const episode = fixture(); episode.title = '<script>alert(1)</script>';
  const h = harness(episode);
  assert.match(h.container.innerHTML, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(h.container.innerHTML, /<script>/);
  const oldListener = h.listeners.get('click');
  const fresh = player.render(h.container, { episode: fixture() });
  assert.notEqual(oldListener, h.listeners.get('click'));
  h.controller.destroy();
  assert.equal(h.listeners.size, 1);
  fresh.destroy();
  assert.equal(h.listeners.size, 0);
  assert.throws(() => player.render(null), /DOM container/);
  const invalid = fixture(); invalid.panels.pop();
  assert.throws(() => player.render(h.container, { episode: invalid }), /six-panel episode/);
});
