'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const lab = require('../privacy-lab.js');

const screenAnswer = ['tabs', 'address', 'account', 'filename', 'notification'];
const sharingAnswer = { data: 'clean', audience: 'named', rights: 'view', term: 'planned', check: 'inspect' };
const incidentAnswer = ['restrict', 'facts', 'bounded'];

test('screenshot: remove disclosure risks while preserving the evidence needed for help', () => {
  assert.equal(lab.checkScreenshot(screenAnswer).passed, true);
  assert.equal(lab.checkScreenshot([...screenAnswer].reverse()).passed, true);
  for (const id of screenAnswer) {
    const result = lab.checkScreenshot(screenAnswer.filter(x => x !== id));
    assert.equal(result.passed, false, `must remove ${id}`);
    assert.equal(result.missed, 1);
    assert.equal(result.items.find(x => x.id === id).correct, false);
  }
  for (const id of ['version', 'error', 'settings']) {
    const result = lab.checkScreenshot([...screenAnswer, id]);
    assert.equal(result.passed, false, `must preserve ${id}`);
    assert.equal(result.over, 1);
  }
  assert.equal(lab.checkScreenshot(lab.screenshotFields.map(x => x.id)).passed, false, 'checking everything does not pass');
});

test('screenshot evaluator rejects malformed, duplicate and unknown choices without changing input', () => {
  const original = [...screenAnswer];
  assert.equal(lab.checkScreenshot([...screenAnswer, 'tabs']).passed, false);
  assert.equal(lab.checkScreenshot([...screenAnswer.slice(1), 'unknown']).passed, false);
  for (const invalid of [null, {}, '', 5, undefined]) assert.equal(lab.checkScreenshot(invalid).passed, false);
  lab.checkScreenshot(original);
  assert.deepEqual(original, screenAnswer);
});

test('sharing: every required control has to satisfy the stated task', () => {
  assert.equal(lab.checkSharing(sharingAnswer).passed, true);
  for (const field of lab.sharingFields) {
    for (const option of field.options) {
      const config = { ...sharingAnswer, [field.id]: option.id };
      const result = lab.checkSharing(config);
      assert.equal(result.passed, option.id === field.correct, `${field.id}/${option.id}`);
      assert.ok(result.items.every(x => x.reason.length > 25));
    }
    const incomplete = { ...sharingAnswer };
    delete incomplete[field.id];
    assert.equal(lab.checkSharing(incomplete).passed, false);
  }
  assert.equal(lab.checkSharing({ ...sharingAnswer, data: 'unrecognised' }).passed, false);
  assert.equal(lab.checkSharing({ ...sharingAnswer, extra: 'ignored?' }).passed, false);
  for (const invalid of [null, [], '', undefined]) assert.equal(lab.checkSharing(invalid).passed, false);
  const original = { ...sharingAnswer };
  lab.checkSharing(original);
  assert.deepEqual(original, sharingAnswer);
});

test('incident: each stage requires the correct intervention and the complete chain', () => {
  assert.equal(lab.checkIncidentSequence(incidentAnswer), true);
  lab.incidentSteps.forEach((step, index) => {
    step.options.forEach(option => {
      const result = lab.checkIncidentStep(index, option.id);
      assert.equal(result.passed, option.id === step.correct);
      assert.ok(result.reason.length > 30);
      assert.equal(!!result.outcome, result.passed);
      const sequence = [...incidentAnswer];
      sequence[index] = option.id;
      assert.equal(lab.checkIncidentSequence(sequence), option.id === step.correct);
    });
    assert.equal(lab.checkIncidentStep(index, 'unrecognised').passed, false);
  });
  assert.equal(lab.checkIncidentStep(99, 'restrict').passed, false);
  assert.equal(lab.checkIncidentSequence([...incidentAnswer].reverse()), false);
  assert.equal(lab.checkIncidentSequence(incidentAnswer.slice(1)), false);
  assert.equal(lab.checkIncidentSequence([...incidentAnswer, 'bounded']), false);
  for (const invalid of [null, {}, '', undefined]) assert.equal(lab.checkIncidentSequence(invalid), false);
});

test('exercise data is complete, uniquely keyed and has defensible feedback for every choice', () => {
  assert.deepEqual(lab.ids, ['screenshot', 'sharing', 'incident']);
  assert.equal(new Set(lab.screenshotFields.map(f => f.id)).size, 8);
  assert.equal(new Set(lab.sharingFields.map(f => f.id)).size, 5);
  for (const field of [...lab.sharingFields, ...lab.incidentSteps]) {
    assert.equal(new Set(field.options.map(o => o.id)).size, field.options.length);
    assert.equal(field.options.filter(o => o.id === field.correct).length, 1);
    assert.ok(field.options.every(o => o.text && o.reason.length >= 30));
  }
  assert.throws(() => lab.render(null), /DOM container/);
});

// Exercise the actual delegated event controller without a browser or mocked
// grading result. This guards the user-visible completion boundary.
function controllerHarness(completed = []) {
  const listeners = new Map();
  const calls = [];
  const container = {
    innerHTML: '',
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
    contains(el) { return el.owner === container; },
    querySelector() { return { focus() {} }; }
  };
  const controller = lab.render(container, { completed, onComplete: id => calls.push(id) });
  function element(attrs, values = {}) {
    return { owner: container, disabled: false, ...values, getAttribute(key) { return attrs[key] ?? null; }, closest() { return this; } };
  }
  return {
    container, calls, controller, listeners,
    click(action, attrs = {}) { listeners.get('click')?.({ target: element({ 'data-pl-action': action, ...attrs }) }); },
    changeScreen(id, checked = true) { listeners.get('change')?.({ target: element({ 'data-pl-field': id }, { checked }) }); },
    changeSharing(id, value) { listeners.get('change')?.({ target: element({ 'data-pl-share': id }, { value }) }); }
  };
}

test('completion requires checking the correct current state and then explicitly committing it', () => {
  const h = controllerHarness();
  h.click('complete');
  h.click('check-screen');
  h.click('complete');
  assert.deepEqual(h.calls, []);
  screenAnswer.forEach(id => h.changeScreen(id));
  h.click('complete');
  assert.deepEqual(h.calls, [], 'correct choices without checking are not complete');
  h.click('check-screen');
  assert.match(h.container.innerHTML, /Обращение полезно, лишнее убрано/);
  assert.deepEqual(h.calls, [], 'feedback is shown before completion');
  h.changeScreen('error');
  h.click('complete');
  assert.deepEqual(h.calls, [], 'a later edit invalidates checked success');
  h.changeScreen('error', false);
  h.click('check-screen');
  h.click('complete');
  h.click('complete');
  assert.deepEqual(h.calls, ['screenshot'], 'callback occurs once');
});

test('sharing and incident controllers cannot skip required decisions or the final acknowledgement', () => {
  const h = controllerHarness();
  h.click('switch', { 'data-pl-id': 'sharing' });
  Object.entries(sharingAnswer).forEach(([id, value]) => h.changeSharing(id, value));
  h.click('complete');
  assert.deepEqual(h.calls, []);
  h.click('check-sharing');
  h.click('complete');
  assert.deepEqual(h.calls, ['sharing']);
  h.click('switch', { 'data-pl-id': 'incident' });
  h.click('incident-next');
  assert.match(h.container.innerHTML, /Этап 1 из 3/);
  h.click('incident-choice', { 'data-pl-choice': 'delete-message' });
  h.click('incident-next');
  h.click('complete');
  assert.deepEqual(h.calls, ['sharing']);
  incidentAnswer.forEach((choice, index) => {
    h.click('incident-choice', { 'data-pl-choice': choice });
    if (index < 2) h.click('incident-next');
  });
  assert.deepEqual(h.calls, ['sharing'], 'the final explanation must be acknowledged');
  h.click('complete');
  assert.deepEqual(h.calls, ['sharing', 'incident']);
});

test('remounting removes old listeners and preserves only declared completion IDs', () => {
  const h = controllerHarness(['screenshot', 'not-an-exercise']);
  assert.match(h.container.innerHTML, /1 из 3 закреплено/);
  const oldClick = h.listeners.get('click');
  const second = lab.render(h.container, { completed: ['sharing'] });
  assert.notEqual(h.listeners.get('click'), oldClick);
  h.controller.destroy();
  assert.equal(h.listeners.size, 2, 'destroying an already disposed instance cannot remove the new one');
  second.destroy();
  assert.equal(h.listeners.size, 0);
});
