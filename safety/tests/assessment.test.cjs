'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assessment = require('../assessment.js');

function seeded(seed) {
  let state = seed >>> 0;
  return () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
}
function answersFor(exam) { return Object.fromEntries(exam.map(q => [q.id, assessment.correctAnswer(q)])); }
function wrongAnswer(q) {
  if (q.type === 'single') return q.options.find(o => o.id !== q.correctId).id;
  if (q.type === 'order') return assessment.correctAnswer(q).reverse();
  return [q.options.find(o => !q.correctIds.includes(o.id)).id];
}

test('bank v3: 72 contextual questions with complete four-option feedback and valid keys', () => {
  const bank = assessment.questionBank;
  assert.equal(bank.length, 72);
  assert.equal(assessment.version, '3.0.0');
  assert.equal(new Set(bank.map(q => q.id)).size, 72);
  assert.equal(bank.filter(q => q.profile === 'common').length, 52);
  for (const moduleId of assessment.cyberModules) {
    assert.equal(bank.filter(q => q.moduleId === moduleId && q.profile === 'common').length, 8);
  }
  assert.deepEqual(assessment.cyberModules, ['accounts', 'phishing', 'data', 'devices', 'ai', 'incident']);
  assert.equal(bank.filter(q => q.moduleId === 'onsite').length, 4);
  assert.deepEqual(bank.filter(q => q.profile === 'common' && q.critical).map(q => q.id).sort(), [...assessment.criticalIds].sort());
  for (const profile of assessment.profiles.filter(p => p !== 'general')) {
    assert.equal(bank.filter(q => q.profile === profile).length, 5);
  }
  assert.ok(bank.some(q => q.type === 'multi' && q.correctIds.length === 3));
  for (const q of bank) {
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options.map(o => o.id)).size, 4, q.id);
    assert.equal(new Set(q.options.map(o => o.text)).size, 4, q.id);
    assert.ok(['single', 'multi', 'order'].includes(q.type), q.id);
    assert.ok(q.prompt.length > 50 && q.explanation.length > 50 && q.skill.length > 5, q.id);
    for (const option of q.options) {
      assert.ok(option.text.length > 20 && option.feedback.length > 30, q.id + '/' + option.id);
    }
    assert.equal(assessment.isAnswered(q, assessment.correctAnswer(q)), true, q.id);
    assert.equal(assessment.isCorrect(q, assessment.correctAnswer(q)), true, q.id);
    assert.deepEqual(assessment.explainAnswer(q, assessment.correctAnswer(q)), [], q.id);
  }
});

test('200 variants per profile preserve cyber coverage, first-response scenario and answer formats', () => {
  const modules = [...assessment.cyberModules, 'onsite'];
  for (const profile of assessment.profiles) {
    for (let attempt = 1; attempt <= 200; attempt++) {
      const exam = assessment.buildExam(profile, attempt, seeded(attempt * 31));
      assert.equal(exam.length, 12);
      assert.equal(new Set(exam.map(q => q.id)).size, 12);
      const expectedCritical = ['ac01', 'ph01', 'dt01', 'in01', 'c03'];
      if (profile !== 'general') expectedCritical.push(assessment.profileCriticalIds[profile]);
      assert.deepEqual(exam.filter(q => q.critical).map(q => q.id).sort(), expectedCritical.sort());
      for (const moduleId of modules) assert.ok(exam.some(q => q.moduleId === moduleId));
      assert.ok(exam.some(q => ['in02','in03','in04','in05'].includes(q.id)), 'First response missing');
      assert.ok(exam.filter(q => q.type === 'multi').length >= 2);
      assert.ok(exam.filter(q => q.type === 'order').length >= 1);
      assert.equal(exam.filter(q => q.profile === 'common').length, profile === 'general' ? 12 : 10);
      assert.equal(exam.filter(q => assessment.cyberModules.includes(q.moduleId)).length, profile === 'general' ? 10 : 8);
      assert.equal(exam.filter(q => q.moduleId === 'onsite').length, 2);
      assert.equal(exam.filter(q => q.moduleId === 'profile').length, profile === 'general' ? 0 : 2);
      assert.equal(exam.filter(q => q.critical).length, profile === 'general' ? 5 : 6);
      assert.ok(exam.every(q => q.profile === 'common' || q.profile === profile));
      assert.equal(assessment.gradeExam(exam, answersFor(exam)).passed, true);
    }
  }
});

test('retakes and seeds change sampled questions or their ordering without mutating the bank', () => {
  const original = JSON.stringify(assessment.questionBank);
  const first = assessment.buildExam('printing', 1, () => 0);
  const second = assessment.buildExam('printing', 2, () => 0);
  assert.notDeepEqual(first.map(q => q.id), second.map(q => q.id));
  assert.notDeepEqual(first[0].options.map(o => o.id), assessment.questionBank.find(q => q.id === first[0].id).options.map(o => o.id));
  assert.equal(JSON.stringify(assessment.questionBank), original);
  assert.ok(assessment.buildExam('unknown', 1, seeded(2)).every(q => q.profile === 'common'));
});

test('all correct answers produce an internally consistent pass and module breakdown', () => {
  const exam = assessment.buildExam('machines', 1, seeded(72));
  const result = assessment.gradeExam(exam, answersFor(exam));
  assert.equal(result.passed, true);
  assert.equal(result.score, 100);
  assert.equal(result.correct, 12);
  assert.equal(result.answered, 12);
  assert.equal(result.criticalMisses.length, 0);
  assert.equal(result.criticalTotal, 6);
  assert.equal(result.criticalCorrect, 6);
  assert.equal(result.mistakes.length, 0);
  assert.equal(Object.values(result.byModule).reduce((n, m) => n + m.total, 0), 12);
});

test('each of the five common critical mistakes fails despite a 92% overall score', () => {
  const exam = assessment.buildExam('general', 1, seeded(3));
  for (const critical of exam.filter(q => q.critical)) {
    const answers = answersFor(exam);
    answers[critical.id] = wrongAnswer(critical);
    const result = assessment.gradeExam(exam, answers);
    assert.equal(result.score, 92);
    assert.equal(result.passed, false);
    assert.deepEqual(result.criticalMisses.map(q => q.id), [critical.id]);
    assert.equal(result.criticalTotal, 5);
    assert.equal(result.criticalCorrect, 4);
    assert.ok(result.byModule[critical.moduleId].mistakes.includes(critical.id));
  }
});

test('a profile critical mistake fails every specialist route despite 92% overall score', () => {
  for (const profile of assessment.profiles.filter(p => p !== 'general')) {
    const exam = assessment.buildExam(profile, 1, seeded(20));
    const critical = exam.find(q => q.id === assessment.profileCriticalIds[profile]);
    assert.ok(critical && critical.critical);
    const answers = answersFor(exam);
    answers[critical.id] = wrongAnswer(critical);
    const result = assessment.gradeExam(exam, answers);
    assert.equal(result.score, 92);
    assert.equal(result.criticalTotal, 6);
    assert.equal(result.criticalCorrect, 5);
    assert.equal(result.passed, false);
    assert.deepEqual(result.criticalMisses.map(q => q.id), [critical.id]);
  }
});

test('two ordinary mistakes pass at 83%; three fail at 75%', () => {
  const exam = assessment.buildExam('robotics', 1, seeded(7));
  const ordinary = exam.filter(q => !q.critical);
  const answers = answersFor(exam);
  ordinary.slice(0, 2).forEach(q => { answers[q.id] = wrongAnswer(q); });
  assert.equal(assessment.gradeExam(exam, answers).score, 83);
  assert.equal(assessment.gradeExam(exam, answers).passed, true);
  answers[ordinary[2].id] = wrongAnswer(ordinary[2]);
  assert.equal(assessment.gradeExam(exam, answers).score, 75);
  assert.equal(assessment.gradeExam(exam, answers).passed, false);
});

test('missing or invalid answers never pass, even if the score is high', () => {
  const exam = assessment.buildExam('digital', 1, seeded(14));
  const ordinary = exam.find(q => !q.critical);
  const answers = answersFor(exam);
  delete answers[ordinary.id];
  let result = assessment.gradeExam(exam, answers);
  assert.equal(result.score, 92);
  assert.equal(result.answered, 11);
  assert.equal(result.passed, false);
  answers[ordinary.id] = 'any-truthy-value';
  result = assessment.gradeExam(exam, answers);
  assert.equal(result.answered, 11);
  assert.equal(result.passed, false);
  assert.equal(assessment.gradeExam([], {}).passed, false);
  assert.equal(assessment.gradeExam(exam, {}).correct, 0);
});

test('multi-select requires the exact set, rejects duplicate and unknown IDs without mutation', () => {
  const q = assessment.questionBank.find(q => q.id === 'ac01');
  const key = assessment.correctAnswer(q);
  const before = JSON.stringify(q);
  const reversed = key.slice().reverse();
  assert.equal(assessment.isCorrect(q, reversed), true);
  assert.deepEqual(reversed, key.slice().reverse());
  const extra = q.options.find(o => !key.includes(o.id)).id;
  for (const wrong of [key.slice(0, 1), [...key, extra], [extra], q.options.map(o => o.id)]) {
    assert.equal(assessment.isAnswered(q, wrong), true);
    assert.equal(assessment.isCorrect(q, wrong), false);
  }
  for (const invalid of [undefined, null, '', key[0], [], [...key, key[0]], [...key, 'unknown'], [42]]) {
    assert.equal(assessment.isAnswered(q, invalid), false);
    assert.equal(assessment.isCorrect(q, invalid), false);
  }
  const missing = assessment.explainAnswer(q, key.slice(0, 1));
  assert.equal(missing.length, 1);
  assert.equal(missing[0].kind, 'missed');
  const over = assessment.explainAnswer(q, [...key, extra]);
  assert.equal(over.length, 1);
  assert.equal(over[0].kind, 'extra');
  assert.equal(over[0].reason, q.options.find(o => o.id === extra).feedback);
  assert.equal(JSON.stringify(q), before);
  key.reverse().push('locally-mutated');
  assert.equal(JSON.stringify(q), before);
});

test('ordered answers require a complete unique sequence and explain misplaced or missing steps', () => {
  const q = assessment.questionBank.find(q => q.id === 'in01');
  const key = assessment.correctAnswer(q);
  const before = JSON.stringify(q);
  const wrongOrder = [key[1], key[0], key[2], key[3]];
  assert.equal(assessment.isAnswered(q, wrongOrder), true);
  assert.equal(assessment.isCorrect(q, wrongOrder), false);
  const reasons = assessment.explainAnswer(q, wrongOrder);
  assert.equal(reasons.length, 2);
  assert.ok(reasons.every(r => r.kind === 'wrong-order' && r.reason.length > 20));
  for (const invalid of [undefined, key[0], [], key.slice(0, 3), [...key, key[0]], [key[0], key[0], key[2], key[3]], [...key.slice(0, 3), 'unknown']]) {
    assert.equal(assessment.isAnswered(q, invalid), false);
    assert.equal(assessment.isCorrect(q, invalid), false);
  }
  assert.ok(assessment.explainAnswer(q, key.slice(0, 3)).some(r => r.kind === 'missed'));
  const shuffled = assessment.shuffledOptions(q, seeded(22));
  assert.equal(assessment.isCorrect(shuffled, key), true);
  shuffled.correctIds.reverse();
  shuffled.options[0].text = 'Changed clone';
  assert.equal(JSON.stringify(q), before);
});

test('single choices reject array coercion; feedback explains the selected distractor and correct action', () => {
  const q = assessment.questionBank.find(q => q.id === 'ph01');
  const wrong = wrongAnswer(q);
  assert.equal(assessment.isAnswered(q, q.correctId), true);
  assert.equal(assessment.isAnswered(q, [q.correctId]), false);
  assert.equal(assessment.isCorrect(q, [q.correctId]), false);
  const reasons = assessment.explainAnswer(q, wrong);
  assert.deepEqual(reasons.map(r => r.kind), ['incorrect', 'missed']);
  assert.equal(reasons[0].reason, q.options.find(o => o.id === wrong).feedback);
});

test('malformed questions, inherited answers and duplicate questions cannot yield a pass', () => {
  const q = assessment.questionBank.find(q => q.type === 'single');
  const inherited = Object.create({ [q.id]: q.correctId });
  assert.equal(assessment.gradeExam([q], inherited).answered, 0);
  assert.equal(assessment.gradeExam([q, q], { [q.id]: q.correctId }).passed, false);
  assert.equal(assessment.isCorrect({ ...q, options: [q.options[0], q.options[0], q.options[2], q.options[3]] }, q.correctId), false);
  const multi = assessment.questionBank.find(q => q.type === 'multi');
  assert.equal(assessment.isCorrect({ ...multi, correctIds: [...multi.correctIds, multi.correctIds[0]] }, multi.correctIds), false);
  const exam = assessment.buildExam('general', 1, seeded(24));
  const answerSet = answersFor(exam);
  const snapshot = JSON.stringify(answerSet);
  assessment.gradeExam(exam, answerSet);
  assert.equal(JSON.stringify(answerSet), snapshot);
});

function scormHarness(version = 'scorm12', initial = {}) {
  const values = { ...initial }, writes = [], calls = [];
  let failCommit = false;
  const methods = version === 'scorm2004'
    ? ['Initialize', 'GetValue', 'SetValue', 'Commit', 'Terminate', 'GetLastError']
    : ['LMSInitialize', 'LMSGetValue', 'LMSSetValue', 'LMSCommit', 'LMSFinish', 'LMSGetLastError'];
  const api = {
    [methods[0]]: arg => { calls.push(['init', arg]); return 'true'; },
    [methods[1]]: key => values[key] || '',
    [methods[2]]: (key, value) => { writes.push([key, value]); values[key] = value; return 'true'; },
    [methods[3]]: arg => { calls.push(['commit', arg]); return failCommit ? 'false' : 'true'; },
    [methods[4]]: arg => { calls.push(['finish', arg]); return 'true'; },
    [methods[5]]: () => '0'
  };
  const parent = { [version === 'scorm2004' ? 'API_1484_11' : 'API']: api };
  parent.parent = parent;
  const win = { parent, opener: null };
  const context = { window: win, Date, JSON, Object, Number, String, Math, Array };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../lms.js'), 'utf8'), context);
  return { lms: win.SafetyLMS, values, writes, calls, setFailCommit: v => { failCommit = v; } };
}

test('SCORM 1.2: initialize, store and restore compact progress, record pass, close session', () => {
  const h = scormHarness('scorm12', { 'cmi.core.student_name': 'Иванов, Иван' });
  assert.equal(h.lms.init(), true);
  assert.equal(h.lms.init(), true);
  assert.equal(h.calls.filter(c => c[0] === 'init').length, 1);
  assert.equal(h.lms.getLearnerName(), 'Иванов, Иван');
  assert.equal(h.lms.mode(), 'scorm12');
  assert.equal(h.values['cmi.core.lesson_status'], 'incomplete');
  const state = { v: '3.0.0', profile: 'general', completed: ['accounts'], location: 'learn/phishing' };
  assert.equal(h.lms.saveProgress(state), true);
  assert.equal(JSON.stringify(h.lms.loadProgress()), JSON.stringify(state));
  assert.equal(h.values['cmi.core.lesson_location'], 'learn/phishing');
  const exam = assessment.buildExam('general', 1, seeded(99));
  assert.equal(h.lms.recordResult(assessment.gradeExam(exam, answersFor(exam))), true);
  assert.equal(h.values['cmi.core.lesson_status'], 'passed');
  assert.equal(h.values['cmi.core.score.raw'], '100');
  assert.equal(h.lms.finish(), true);
  assert.equal(h.lms.isConnected(), false);
  assert.equal(h.lms.saveProgress(state), false);
  assert.equal(h.values['cmi.core.exit'], '');
});

test('SCORM 2004: critical fail is incomplete/failed; valid pass is completed/passed', () => {
  const h = scormHarness('scorm2004');
  h.lms.init();
  const exam = assessment.buildExam('printing', 1, seeded(4));
  const answers = answersFor(exam);
  const critical = exam.find(q => q.id === assessment.profileCriticalIds.printing);
  answers[critical.id] = wrongAnswer(critical);
  assert.equal(h.lms.recordResult(assessment.gradeExam(exam, answers)), true);
  assert.equal(h.values['cmi.completion_status'], 'incomplete');
  assert.equal(h.values['cmi.success_status'], 'failed');
  assert.equal(h.values['cmi.score.scaled'], '0.92');
  assert.equal(h.lms.recordResult(assessment.gradeExam(exam, answersFor(exam))), true);
  assert.equal(h.values['cmi.completion_status'], 'completed');
  assert.equal(h.values['cmi.success_status'], 'passed');
});

test('SCORM rejects forged critical totals or success counts', () => {
  const h = scormHarness('scorm2004');
  h.lms.init();
  const exam = assessment.buildExam('robotics', 1, seeded(4));
  const result = assessment.gradeExam(exam, answersFor(exam));
  assert.equal(h.lms.recordResult({ ...result, criticalTotal: 4 }), false);
  assert.equal(h.lms.recordResult({ ...result, criticalCorrect: 5 }), false);
  assert.equal(h.lms.recordResult({ ...result, criticalCorrect: 7 }), false);
  assert.equal(h.lms.recordResult(result), true);
});

test('SCORM preserves a previous pass on a failed repeat; explicit profile reset invalidates it', () => {
  const h = scormHarness('scorm12', { 'cmi.core.lesson_status': 'passed', 'cmi.core.score.raw': '100' });
  h.lms.init();
  const exam = assessment.buildExam('machines', 1, seeded(4));
  const answers = Object.fromEntries(exam.map(q => [q.id, wrongAnswer(q)]));
  assert.equal(h.lms.recordResult(assessment.gradeExam(exam, answers)), true);
  assert.equal(h.values['cmi.core.lesson_status'], 'passed');
  assert.equal(h.values['cmi.core.score.raw'], '100');
  assert.equal(h.lms.resetResult(), true);
  assert.equal(h.values['cmi.core.lesson_status'], 'incomplete');
  assert.equal(h.lms.recordResult(assessment.gradeExam(exam, answers)), true);
  assert.equal(h.values['cmi.core.lesson_status'], 'failed');
});

test('SCORM rejects incomplete/inconsistent results and oversized JSON without corrupting the saved state', () => {
  const h = scormHarness();
  h.lms.init();
  const exam = assessment.buildExam('general', 1, seeded(4));
  const answers = answersFor(exam);
  delete answers[exam[0].id];
  assert.equal(h.lms.recordResult(assessment.gradeExam(exam, answers)), false);
  const result = assessment.gradeExam(exam, answersFor(exam));
  result.score = 90;
  assert.equal(h.lms.recordResult(result), false);
  h.lms.saveProgress({ location: 'home', completed: ['accounts'] });
  const previous = h.values['cmi.suspend_data'];
  assert.equal(h.lms.saveProgress({ long: 'x'.repeat(5000) }), false);
  assert.equal(h.values['cmi.suspend_data'], previous);
  h.setFailCommit(true);
  assert.equal(h.lms.saveProgress({ location: 'learn/phishing' }), false);
  assert.ok(h.lms.lastError());
});

test('closing an unfinished SCORM session suspends it and never grants completion', () => {
  const h = scormHarness('scorm2004');
  h.lms.init();
  assert.equal(h.lms.finish(), true);
  assert.equal(h.values['cmi.completion_status'], 'incomplete');
  assert.equal(h.values['cmi.exit'], 'suspend');
});

test('standalone and inaccessible cross-origin parents do not throw or imply LMS recording', () => {
  const win = { opener: null };
  Object.defineProperty(win, 'parent', { get() { throw new Error('cross-origin'); } });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../lms.js'), 'utf8'), { window: win, Date, JSON, Object, Number, String, Math, Array });
  assert.equal(win.SafetyLMS.init(), false);
  assert.equal(win.SafetyLMS.mode(), 'standalone');
  assert.equal(win.SafetyLMS.isConnected(), false);
  assert.equal(win.SafetyLMS.saveProgress({ completed: [] }), false);
  assert.equal(win.SafetyLMS.loadProgress(), null);
});
