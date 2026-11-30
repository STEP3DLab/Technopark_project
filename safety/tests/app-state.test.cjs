'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assessment = require('../assessment.js');
const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const contentContext = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'content.js'), 'utf8'), contentContext);
const course = contentContext.window.COURSE_DATA;
const freshDeclaration = app.split('\n').find(line => line.includes('const fresh ='));
assert.ok(freshDeclaration, 'The test must use the real app state constructor');

function functionSource(name, nextName) {
  const start = app.indexOf('  function ' + name + '(');
  const end = app.indexOf('  function ' + nextName + '(', start + 1);
  assert.ok(start >= 0 && end > start, 'Could not isolate app function ' + name);
  return app.slice(start, end);
}

function validWrongAnswer(q) {
  const answer = assessment.correctAnswer(q);
  if (q.type === 'order') return answer.slice().reverse();
  if (q.type === 'multi') return [q.options.find(o => !answer.includes(o.id)).id];
  return q.options.find(o => o.id !== answer).id;
}

function createHarness(profile) {
  const staged = {}, persisted = {}, observations = [], resetErrors = [];
  let failCommit = false, localReads = 0, localWrites = 0;
  const api = {
    LMSInitialize: () => 'true',
    LMSGetValue: key => staged[key] || '',
    LMSSetValue: (key, value) => {
      if (key === 'cmi.suspend_data' && value.length > 4096) return 'false';
      staged[key] = value;
      return 'true';
    },
    LMSCommit: () => {
      if (failCommit) return 'false';
      Object.assign(persisted, staged);
      return 'true';
    },
    LMSFinish: () => 'true'
  };
  const win = { API: api }; win.parent = win;
  vm.runInNewContext(fs.readFileSync(path.join(root, 'lms.js'), 'utf8'), { window: win, Date, JSON, Number, String, Object, Math, Array });
  const lms = win.SafetyLMS;
  assert.equal(lms.init(), true);
  const hazardDeclaration = app.slice(app.indexOf('  const HAZARDS = ['), app.indexOf('  const DIAG = ['));
  const context = {
    D: course, A: assessment, LMS: lms, VERSION: course.version, KEY: 'rgsu-safety-v3',
    REQUIRED: course.modules.map(m => m.id).concat('profile'), LAB_IDS: ['screenshot','sharing','incident'],
    localStorage: { getItem() { localReads++; return null; }, setItem() { localWrites++; } },
    renderExamQuestion: () => {}, toast: () => {}, Date,
    closeModal: () => {}, renderDiagnostic: () => {}, profile: () => ({ title: 'Test profile' }),
    document: { getElementById: id => id === 'modal-content' ? { insertAdjacentHTML: (position, text) => resetErrors.push(text) } : null },
    go: route => { context.hooks.state().location = route; context.hooks.save(); }
  };
  // Execute the actual non-DOM state transitions. Presentation calls are no-ops;
  // this is a state/serialization unit test, not a browser or rendering test.
  vm.runInNewContext(freshDeclaration + '\n' + hazardDeclaration + `
    let state = fresh(), lmsSaved = true, lmsInitFailed = false, storageAvailable = true, lmsVersionPending = false;
    ${functionSource('save', 'announce')}
    ${functionSource('allStudied', 'nextLesson')}
    ${functionSource('examQuestions', 'requirement')}
    ${functionSource('startExam', 'renderExamQuestion')}
    ${functionSource('submitExam', 'renderResult')}
    ${functionSource('confirmLmsReset', 'confirmProfile')}
    ${functionSource('confirmProfile', 'renderDiagnostic')}
    globalThis.hooks = { state: () => state, save, startExam, submitExam, examQuestions, confirmProfile, resetCourse, saved: () => lmsSaved, hazards: HAZARDS };
  `, context);
  const state = context.hooks.state();
  Object.assign(state, {
    profile, started: true,
    completed: course.modules.map(m => m.id).concat('profile'),
    scenarios: course.scenarios.map(s => s.id),
    hazards: Array.from(context.hooks.hazards, h => h.id), labs: ['screenshot','sharing','incident'], plan: ['accounts','phishing','data','devices','ai','incident'], comics: ['accounts','phishing','data','devices','ai','incident'], lessonFormat: 'text',
    diagnostic: { answers: { d1: 1, d2: 2, d3: 0, d4: 3, d5: 1, d6: 2 }, done: true },
    name: 'Я'.repeat(120), location: 'learn/profile'
  });
  function observe(stage) {
    context.hooks.save();
    const serialized = JSON.stringify({ schema: 1, state });
    const row = { profile, stage, characters: serialized.length, utf8Bytes: Buffer.byteLength(serialized), saved: context.hooks.saved() };
    observations.push(row);
    assert.ok(serialized.length <= 4096, JSON.stringify(row));
    assert.equal(staged['cmi.suspend_data'], serialized);
    return row;
  }
  function answer(allCorrect = true) {
    const exam = context.hooks.examQuestions();
    state.exam.answers = Object.fromEntries(exam.map(q => [q.id, allCorrect ? assessment.correctAnswer(q) : validWrongAnswer(q)]));
    state.exam.index = 11;
  }
  return {
    hooks: context.hooks, state, observe, answer, observations, staged, persisted, resetErrors,
    selectProfile: value => { context.selectedProfile = value; },
    setFailCommit: value => { failCommit = value; },
    localCalls: () => ({ localReads, localWrites })
  };
}

test('real complete-course, exam, result and pending-error state fits SCORM 1.2 without browser-storage fallback', () => {
  const sizes = [];
  for (const profile of assessment.profiles) {
    const h = createHarness(profile);
    h.observe('all-lessons-and-practice');
    h.hooks.startExam(); h.answer(true); h.observe('exam-fully-answered');
    h.hooks.submitExam(); h.observe('passed-result');
    assert.equal(h.state.result.passed, true);
    assert.equal(h.persisted['cmi.core.lesson_status'], 'passed');

    h.hooks.startExam(); h.answer(false); h.hooks.submitExam(); h.observe('passed-plus-failed-training');
    assert.equal(h.state.result.passed, true);
    assert.equal(h.state.trainingResult.passed, false);

    const lastPersisted = h.persisted['cmi.suspend_data'];
    h.setFailCommit(true);
    h.hooks.startExam(); h.answer(false); h.hooks.submitExam(); h.observe('passed-training-and-pending-result');
    assert.ok(h.state.lmsPendingResult);
    assert.equal(h.hooks.saved(), false);
    assert.equal(h.persisted['cmi.suspend_data'], lastPersisted, 'Failed commits cannot be claimed persisted');

    h.hooks.startExam(); h.answer(true); h.observe('pending-result-and-new-full-exam');
    assert.equal(h.hooks.saved(), false);
    h.setFailCommit(false); h.observe('storage-recovered');
    assert.equal(h.hooks.saved(), true);
    assert.equal(h.persisted['cmi.suspend_data'], h.staged['cmi.suspend_data']);
    assert.deepEqual(h.localCalls(), { localReads: 0, localWrites: 0 });
    sizes.push(...h.observations);
  }
  const largest = sizes.reduce((a, b) => a.characters > b.characters ? a : b);
  process.stdout.write('# suspend_data largest observed state: ' + JSON.stringify(largest) + '\n');
});

test('failed LMS reset keeps the previous profile and pass; retry changes profile only after confirmation', () => {
  const h = createHarness('general');
  h.hooks.startExam(); h.answer(true); h.hooks.submitExam();
  const original = JSON.stringify(h.state);
  const persisted = h.persisted['cmi.suspend_data'];
  h.selectProfile('robotics'); h.setFailCommit(true);
  assert.equal(h.hooks.confirmProfile(), false);
  assert.equal(JSON.stringify(h.state), original, 'The profile and successful result must remain unchanged');
  assert.equal(h.persisted['cmi.suspend_data'], persisted);
  assert.equal(h.resetErrors.length, 1);
  assert.match(h.resetErrors[0], /СДО не подтвердила сброс/);
  assert.match(h.resetErrors[0], /role="alert"/);
  assert.equal(h.hooks.saved(), false);

  h.setFailCommit(false);
  assert.equal(h.hooks.confirmProfile(), true);
  assert.equal(h.state.profile, 'robotics');
  assert.equal(h.state.result, null);
  assert.ok(!h.state.completed.includes('profile'));
  assert.equal(h.persisted['cmi.core.lesson_status'], 'incomplete');
  h.state.completed.push('profile');
  h.hooks.startExam(); h.answer(false); h.hooks.submitExam();
  assert.equal(h.state.result.passed, false);
  assert.equal(h.persisted['cmi.core.lesson_status'], 'failed', 'New-profile failure must not preserve the previous pass');
  assert.equal(h.persisted['cmi.core.score.raw'], '0');
});

test('failed full reset keeps the current state; repeating after API recovery clears it', () => {
  const h = createHarness('machines');
  h.hooks.startExam(); h.answer(true); h.hooks.submitExam();
  const original = JSON.stringify(h.hooks.state());
  h.setFailCommit(true);
  assert.equal(h.hooks.resetCourse(), false);
  assert.equal(JSON.stringify(h.hooks.state()), original);
  assert.equal(h.resetErrors.length, 1);
  h.setFailCommit(false);
  assert.equal(h.hooks.resetCourse(), true);
  assert.equal(h.hooks.state().profile, null);
  assert.equal(h.hooks.state().result, null);
  assert.equal(h.hooks.state().started, false);
  assert.equal(h.persisted['cmi.core.lesson_status'], 'incomplete');
});

test('failed first attempt with all eight remediation topics and a pending LMS result fits SCORM 1.2', () => {
  const h = createHarness('machines');
  h.hooks.startExam(); h.answer(false); h.setFailCommit(true); h.hooks.submitExam();
  assert.equal(h.state.result.passed, false);
  assert.equal(h.state.reviewRequired.length, 8);
  const size = h.observe('first-failure-all-remediation-pending');
  assert.equal(size.saved, false);
  process.stdout.write('# failed-attempt state: ' + JSON.stringify(size) + '\n');
});

test('real startup restores only the current LMS state and never another browser learner', () => {
  const start = app.indexOf('  let state = fresh()');
  const end = app.indexOf('  function normalize()', start);
  assert.ok(start >= 0 && end > start);
  for (const situation of ['lms-empty', 'lms-saved', 'lms-init-failed']) {
    let reads = 0;
    const saved = situation === 'lms-saved' ? { v: course.version, profile: 'printing', name: 'Текущий слушатель' } : null;
    const context = {
      VERSION: course.version, KEY: 'rgsu-safety-v3',
      LMS: { init() {}, isConnected: () => situation !== 'lms-init-failed', loadProgress: () => saved,
        lastError: () => situation === 'lms-init-failed' ? 'Initialization failed' : '' },
      localStorage: { getItem() { reads++; return JSON.stringify({ v: course.version, name: 'Другой слушатель', result: { passed: true } }); } }
    };
    vm.runInNewContext(freshDeclaration + '\n' + app.slice(start, end) + '\nglobalThis.resultState=state;', context);
    assert.equal(reads, 0, situation);
    assert.equal(context.resultState.name, situation === 'lms-saved' ? 'Текущий слушатель' : '');
    assert.equal(context.resultState.result, null);
  }
});


test('version migration: failed reset preserves v1 marker, blocks save/exam and retries safely into v3', () => {
  const previousState = { v: '1.0.0', profile: 'general', started: true, completed: ['start', 'space', 'electric', 'fire', 'help', 'finish', 'profile'], result: { passed: true, score: 100 } };
  const previousSuspend = JSON.stringify({ schema: 1, state: previousState });
  const staged = { 'cmi.core.lesson_status': 'passed', 'cmi.core.score.raw': '100', 'cmi.suspend_data': previousSuspend };
  const persisted = { ...staged }, writes = [], notices = [];
  let failCommit = true, localReads = 0, localWrites = 0;
  const api = {
    LMSInitialize: () => 'true',
    LMSGetValue: key => staged[key] || '',
    LMSSetValue: (key, value) => { staged[key] = value; writes.push([key, value]); return 'true'; },
    LMSCommit: () => { if (failCommit) return 'false'; Object.assign(persisted, staged); return 'true'; },
    LMSFinish: () => 'true'
  };
  const win = { API: api }; win.parent = win;
  vm.runInNewContext(fs.readFileSync(path.join(root, 'lms.js'), 'utf8'), { window: win, Date, JSON, Number, String, Object, Math, Array });
  const startupStart = app.indexOf('  let state = fresh()');
  const startupEnd = app.indexOf('  function normalize()', startupStart);
  const hazardDeclaration = app.slice(app.indexOf('  const HAZARDS = ['), app.indexOf('  const DIAG = ['));
  const context = {
    D: course, A: assessment, LMS: win.SafetyLMS, VERSION: course.version, KEY: 'rgsu-safety-v3',
    REQUIRED: course.modules.map(m => m.id).concat('profile'), LAB_IDS: ['screenshot','sharing','incident'],
    localStorage: { getItem() { localReads++; return null; }, setItem() { localWrites++; } },
    render: () => {}, renderExamQuestion: () => {}, toast: text => notices.push(text),
    go: route => { context.hooks.state().location = route; }, Date
  };
  vm.runInNewContext(freshDeclaration + '\n' + hazardDeclaration + '\n' + app.slice(startupStart, startupEnd) + `
    ${functionSource('save', 'announce')}
    ${functionSource('allStudied', 'nextLesson')}
    ${functionSource('examQuestions', 'requirement')}
    ${functionSource('startExam', 'renderExamQuestion')}
    ${functionSource('submitExam', 'renderResult')}
    ${functionSource('retryVersion', 'openTeacher')}
    globalThis.hooks = { state: () => state, pending: () => lmsVersionPending, saved: () => lmsSaved, save, canExam, startExam, examQuestions, submitExam, retryVersion, hazards: HAZARDS };
  `, context);
  const h = context.hooks, state = h.state();
  assert.equal(course.version, '3.0.0');
  assert.equal(h.pending(), true);
  assert.equal(h.saved(), false);
  assert.equal(state.v, '3.0.0');
  assert.equal(state.result, null, 'The previous version pass must never appear in the new course');
  assert.equal(state.profile, null);
  assert.equal(persisted['cmi.core.lesson_status'], 'passed', 'Unconfirmed reset may leave the external old status; app must not reuse it');
  assert.equal(h.save(), false);
  assert.equal(persisted['cmi.suspend_data'], previousSuspend);
  assert.equal(writes.filter(([key]) => key === 'cmi.suspend_data').length, 0, 'Keep the old version marker for the next launch');

  // Even when all new lessons and practice have been studied, pending migration
  // must block the exam until the old external pass is explicitly reset.
  Object.assign(state, {
    profile: 'general', started: true, completed: [...context.REQUIRED],
    hazards: Array.from(h.hazards, hazard => hazard.id), scenarios: course.scenarios.map(s => s.id), labs: ['screenshot','sharing','incident']
  });
  assert.equal(h.canExam(), false);
  h.startExam();
  assert.equal(state.exam, null);
  assert.equal(state.attempts, 0);
  h.retryVersion();
  assert.equal(h.pending(), true);
  assert.equal(h.saved(), false);
  assert.equal(persisted['cmi.suspend_data'], previousSuspend);
  assert.match(notices.at(-1), /не подтвердила новую версию/);

  failCommit = false;
  h.retryVersion();
  assert.equal(h.pending(), false);
  assert.equal(h.saved(), true);
  assert.equal(persisted['cmi.core.lesson_status'], 'incomplete');
  assert.equal(persisted['cmi.core.score.raw'], '0');
  assert.equal(JSON.parse(persisted['cmi.suspend_data']).state.v, '3.0.0');
  assert.equal(h.canExam(), true);
  h.startExam();
  const exam = h.examQuestions();
  assert.equal(exam.length, 12);
  state.exam.answers = Object.fromEntries(exam.map(q => [q.id, validWrongAnswer(q)]));
  h.submitExam();
  assert.equal(state.result.passed, false);
  assert.equal(persisted['cmi.core.lesson_status'], 'failed', 'The old version pass must not be preserved on a failed v3 exam');
  assert.equal(localReads, 0);
  assert.equal(localWrites, 0);
});


test('all three data labs are required and a partial ordered answer cannot finish the exam', () => {
  const h = createHarness('general');
  h.state.labs = [];
  h.hooks.startExam();
  assert.equal(h.state.exam, null);
  h.state.labs = ['screenshot', 'sharing'];
  h.hooks.startExam();
  assert.equal(h.state.exam, null);
  h.state.labs.push('incident');
  h.hooks.startExam();
  assert.equal(h.state.exam.ids.length, 12);
  h.answer(true);
  const ordered = h.hooks.examQuestions().find(q => q.type === 'order');
  assert.ok(ordered, 'Every exam includes a causal sequence');
  h.state.exam.answers[ordered.id].pop();
  h.hooks.submitExam();
  assert.equal(h.state.result, null);
  assert.ok(h.state.exam, 'Incomplete sequence remains resumable');
  h.answer(true);
  h.hooks.submitExam();
  assert.equal(h.state.result.passed, true);
  assert.equal(Object.keys(h.state.lastAnswers).length, 12);
  assert.deepEqual(Array.from(h.state.lastAnswers[ordered.id]), Array.from(assessment.correctAnswer(ordered)));
});
