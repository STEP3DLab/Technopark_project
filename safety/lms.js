/* Minimal, dependency-free SCORM bridge. Course completion is recorded only by recordResult. */
(function (root) {
  'use strict';
  var api = null, standard = 'standalone', initialized = false, terminated = false;
  var sessionStart = 0, passedAlready = false, error = '', learnerName = '';

  function resultTrue(value) { return value === true || String(value).toLowerCase() === 'true'; }
  function methodName(action) {
    var names = standard === 'scorm2004'
      ? { init: 'Initialize', get: 'GetValue', set: 'SetValue', commit: 'Commit', finish: 'Terminate', last: 'GetLastError' }
      : { init: 'LMSInitialize', get: 'LMSGetValue', set: 'LMSSetValue', commit: 'LMSCommit', finish: 'LMSFinish', last: 'LMSGetLastError' };
    return names[action];
  }
  function call(action, args) {
    if (!api || typeof api[methodName(action)] !== 'function') return null;
    try { return api[methodName(action)].apply(api, args || []); }
    catch (cause) { error = 'Связь с СДО прервана.'; return null; }
  }
  function get(key) {
    var value = call('get', [key]);
    return typeof value === 'string' ? value : '';
  }
  function set(key, value) {
    var ok = resultTrue(call('set', [key, String(value)]));
    if (!ok) error = 'СДО не приняла значение ' + key + '.';
    return ok;
  }
  function commit() {
    var ok = resultTrue(call('commit', ['']));
    if (!ok) error = 'СДО не подтвердила сохранение.';
    return ok;
  }
  function scan(start, visited) {
    var win = start;
    for (var count = 0; win && count < 50; count += 1) {
      if (visited.indexOf(win) >= 0) return null;
      visited.push(win);
      try {
        if (win.API_1484_11 && typeof win.API_1484_11.Initialize === 'function') return { api: win.API_1484_11, standard: 'scorm2004' };
        if (win.API && typeof win.API.LMSInitialize === 'function') return { api: win.API, standard: 'scorm12' };
        if (!win.parent || win.parent === win) break;
        win = win.parent;
      } catch (cause) { break; } // A cross-origin parent is not traversable; never try to bypass it.
    }
    return null;
  }
  function init() {
    if (initialized && !terminated) return true;
    if (terminated) return false;
    error = '';
    var visited = [], found = scan(root, visited);
    if (!found) {
      try { if (root.opener && !root.opener.closed) found = scan(root.opener, visited); }
      catch (cause) { /* opener can be inaccessible by design */ }
    }
    if (!found) { standard = 'standalone'; return false; }
    api = found.api; standard = found.standard;
    if (!resultTrue(call('init', ['']))) { error = 'СДО не открыла учебную сессию.'; api = null; standard = 'standalone'; return false; }
    initialized = true; sessionStart = Date.now();
    var statusKey = standard === 'scorm2004' ? 'cmi.success_status' : 'cmi.core.lesson_status';
    passedAlready = get(statusKey) === 'passed';
    learnerName = get(standard === 'scorm2004' ? 'cmi.learner_name' : 'cmi.core.student_name').trim().slice(0, 200);
    var completionKey = standard === 'scorm2004' ? 'cmi.completion_status' : 'cmi.core.lesson_status';
    var completion = get(completionKey);
    if (!completion || completion === 'not attempted' || completion === 'unknown') set(completionKey, 'incomplete');
    set(standard === 'scorm2004' ? 'cmi.exit' : 'cmi.core.exit', 'suspend');
    commit();
    return true;
  }
  function isConnected() { return initialized && !terminated && !!api; }
  function sessionTime() {
    var centiseconds = Math.max(0, Math.floor((Date.now() - sessionStart) / 10));
    var seconds = centiseconds / 100;
    if (standard === 'scorm2004') return 'PT' + seconds.toFixed(2) + 'S';
    var hours = Math.floor(seconds / 3600);
    var minutes = Math.floor(seconds / 60) % 60;
    var secs = Math.floor(seconds) % 60;
    return String(Math.min(hours, 9999)).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + '.' + String(centiseconds % 100).padStart(2, '0');
  }
  function saveProgress(state) {
    if (!isConnected() || !state || typeof state !== 'object' || Array.isArray(state)) return false;
    error = '';
    var serialized;
    try { serialized = JSON.stringify({ schema: 1, state: state }); }
    catch (cause) { error = 'Прогресс нельзя преобразовать для сохранения.'; return false; }
    var limit = standard === 'scorm2004' ? 64000 : 4096;
    if (serialized.length > limit) { error = 'Объём прогресса превышает лимит формата ' + standard + '.'; return false; }
    var ok = set('cmi.suspend_data', serialized);
    var location = typeof state.location === 'string' ? state.location : '';
    if (location) ok = set(standard === 'scorm2004' ? 'cmi.location' : 'cmi.core.lesson_location', location.slice(0, standard === 'scorm2004' ? 1000 : 255)) && ok;
    ok = set(standard === 'scorm2004' ? 'cmi.session_time' : 'cmi.core.session_time', sessionTime()) && ok;
    return commit() && ok;
  }
  function loadProgress() {
    if (!isConnected()) return null;
    var text = get('cmi.suspend_data');
    if (!text) return null;
    try {
      var saved = JSON.parse(text);
      return saved && saved.schema === 1 && saved.state && typeof saved.state === 'object' && !Array.isArray(saved.state) ? saved.state : null;
    } catch (cause) { error = 'Сохранённый прогресс СДО не удалось прочитать.'; return null; }
  }
  function validatedResult(result) {
    if (!result || result.total !== 12 || !Number.isInteger(result.correct) || result.correct < 0 || result.correct > 12 || result.answered !== 12) return null;
    if (!Array.isArray(result.mistakes) || !Array.isArray(result.criticalMisses) || result.mistakes.length !== 12 - result.correct) return null;
    if (result.criticalTotal !== 5 && result.criticalTotal !== 6) return null;
    if (!Number.isInteger(result.criticalCorrect) || result.criticalCorrect < 0 || result.criticalCorrect > result.criticalTotal) return null;
    if (result.criticalMisses.length !== result.criticalTotal - result.criticalCorrect) return null;
    if (result.criticalMisses.some(function (question) { return !question || !question.critical || !result.mistakes.some(function (mistake) { return mistake.id === question.id; }); })) return null;
    var score = Math.round(result.correct / result.total * 100);
    var passed = result.correct / result.total >= 0.8 && result.criticalCorrect === result.criticalTotal && result.criticalMisses.length === 0;
    if (result.score !== score || result.passed !== passed) return null;
    return { score: score, passed: passed };
  }
  function recordResult(result) {
    if (!isConnected()) return false;
    error = '';
    var checked = validatedResult(result);
    if (!checked) { error = 'Итоговый результат неполон или не согласован с правилами зачёта.'; return false; }
    // A failed voluntary repeat must not overwrite an already passed course.
    if (passedAlready && !checked.passed) return commit();
    var prefix = standard === 'scorm2004' ? 'cmi.score.' : 'cmi.core.score.';
    var ok = set(prefix + 'min', '0');
    ok = set(prefix + 'max', '100') && ok;
    ok = set(prefix + 'raw', checked.score) && ok;
    if (standard === 'scorm2004') {
      ok = set(prefix + 'scaled', (checked.score / 100).toFixed(2)) && ok;
      ok = set('cmi.completion_status', checked.passed ? 'completed' : 'incomplete') && ok;
      ok = set('cmi.success_status', checked.passed ? 'passed' : 'failed') && ok;
    } else {
      ok = set('cmi.core.lesson_status', checked.passed ? 'passed' : 'failed') && ok;
    }
    // Retakes after an explicit profile change use resetResult().
    var confirmed = commit() && ok;
    if (confirmed && checked.passed) passedAlready = true;
    return confirmed;
  }
  function resetResult() {
    if (!isConnected()) return false;
    error = '';
    var prefix = standard === 'scorm2004' ? 'cmi.score.' : 'cmi.core.score.';
    var ok = set(prefix + 'raw', '0');
    if (standard === 'scorm2004') {
      ok = set('cmi.score.scaled', '0') && ok;
      ok = set('cmi.completion_status', 'incomplete') && ok;
      ok = set('cmi.success_status', 'unknown') && ok;
    } else ok = set('cmi.core.lesson_status', 'incomplete') && ok;
    ok = set(standard === 'scorm2004' ? 'cmi.exit' : 'cmi.core.exit', 'suspend') && ok;
    var confirmed = commit() && ok;
    if (confirmed) passedAlready = false;
    return confirmed;
  }
  function finish() {
    if (!isConnected()) return false;
    // This closes a runtime session. It does not mark the course complete.
    var ok = set(standard === 'scorm2004' ? 'cmi.session_time' : 'cmi.core.session_time', sessionTime());
    ok = set(standard === 'scorm2004' ? 'cmi.exit' : 'cmi.core.exit', passedAlready ? (standard === 'scorm2004' ? 'normal' : '') : 'suspend') && ok;
    ok = commit() && ok;
    var ended = resultTrue(call('finish', ['']));
    if (ended) terminated = true;
    else error = 'СДО не подтвердила завершение сессии.';
    return ended && ok;
  }
  root.SafetyLMS = {
    init: init, saveProgress: saveProgress, loadProgress: loadProgress,
    recordResult: recordResult, resetResult: resetResult, finish: finish, isConnected: isConnected,
    mode: function () { return standard; }, getLearnerName: function () { return learnerName; },
    lastError: function () { return error; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
