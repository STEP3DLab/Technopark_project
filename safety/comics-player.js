/* Технопарк РГСУ · Интерактивные истории цифровой безопасности. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SafetyComicPlayer = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var mounted = typeof WeakMap === 'function' ? new WeakMap() : null;
  var instanceCount = 0;
  var PANEL_IDS = ['setup', 'temptation', 'pause', 'risk', 'safe', 'resolution'];
  var STAGES = ['Завязка', 'Возникает вопрос', 'Ваше решение', 'Последствие', 'Вывод'];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function validEpisode(episode) {
    return !!(episode && typeof episode.id === 'string' && episode.id &&
      typeof episode.title === 'string' && typeof episode.art === 'string' &&
      Array.isArray(episode.panels) && episode.panels.length === 6 &&
      PANEL_IDS.every(function (id, i) {
        return episode.panels.some(function (p) {
          return p.id === id && p.frame === i && typeof p.caption === 'string' &&
            typeof p.dialogue === 'string' && typeof p.alt === 'string';
        });
      }) && episode.decision && typeof episode.decision.prompt === 'string' &&
      Array.isArray(episode.decision.options) && episode.decision.options.length >= 2 &&
      new Set(episode.decision.options.map(function (o) { return o.id; })).size === episode.decision.options.length &&
      episode.decision.options.filter(function (o) { return o.correct === true; }).length === 1 &&
      episode.decision.options.every(function (o) {
        return typeof o.id === 'string' && o.id && typeof o.text === 'string' &&
          typeof o.consequence === 'string' && typeof o.why === 'string';
      }));
  }

  function render(container, options) {
    if (!container || typeof container.addEventListener !== 'function') throw new TypeError('A DOM container is required');
    options = options || {};
    var episode = options.episode;
    if (!validEpisode(episode)) throw new TypeError('A complete six-panel episode is required');
    if (mounted && mounted.has(container)) mounted.get(container).destroy();

    var prefix = 'cm-' + (++instanceCount) + '-';
    var state = { stage: 0, furthest: 0, selected: null, branch: null, safeSeen: false, complete: false };
    var disposed = false;
    var correctOption = episode.decision.options.find(function (o) { return o.correct === true; });

    function panel(id) { return episode.panels.find(function (p) { return p.id === id; }); }
    function selectedOption() { return episode.decision.options.find(function (o) { return o.id === state.selected; }); }
    function button(text, action, cls, attrs) {
      return '<button type="button" class="cm-button ' + (cls || '') + '" data-cm-action="' + action + '" ' + (attrs || '') + '>' + esc(text) + '</button>';
    }

    function illustration(p, compact) {
      var x = (p.frame % 3) * 100;
      var y = Math.floor(p.frame / 3) * 100;
      return '<figure class="cm-visual' + (compact ? ' cm-visual-small' : '') + '">' +
        '<div class="cm-art" role="img" aria-label="' + esc(p.alt || episode.alt) + '">' +
        '<img class="cm-atlas" src="' + esc(episode.art) + '" alt="" aria-hidden="true" decoding="async" style="left:-' + x + '%;top:-' + y + '%"></div>' +
        '<figcaption class="cm-speech"><span class="cm-speaker">' + esc(p.speaker || 'Рассказчик') + '</span><p>' + esc(p.dialogue) + '</p></figcaption></figure>';
    }

    function stageNav() {
      return '<nav class="cm-steps" aria-label="Этапы истории">' + STAGES.map(function (name, index) {
        var allowed = index <= state.furthest;
        return '<button type="button" class="cm-step' + (index === state.stage ? ' is-current' : '') + (index < state.stage ? ' is-read' : '') + '" data-cm-action="stage" data-cm-stage="' + index + '" aria-label="' + (index + 1) + '. ' + name + '" ' + (index === state.stage ? 'aria-current="step" ' : '') + (!allowed ? 'disabled ' : '') + '><span class="cm-step-mark" aria-hidden="true">' + (index + 1) + '</span><span>' + name + '</span></button>';
      }).join('') + '</nav>';
    }

    function comparison() {
      return '<details class="cm-compare"><summary>Сравнить два пути</summary><div class="cm-compare-grid">' +
        ['risk', 'safe'].map(function (id) {
          var p = panel(id);
          return '<section class="cm-compare-path ' + (id === 'safe' ? 'cm-safe-path' : '') + '"><h4>' + (id === 'safe' ? 'Безопасный ход' : 'Где остаётся риск') + '</h4>' + illustration(p, true) + '<p class="cm-compare-caption">' + esc(p.caption) + '</p>' + (id === 'safe' ? '<p>' + esc(correctOption.why) + '</p>' : '') + '</section>';
        }).join('') + '</div></details>';
    }

    function transcript() {
      return '<details class="cm-transcript"><summary>Прочитать историю целиком текстом</summary><div class="cm-transcript-content">' +
        ['setup', 'temptation', 'pause'].map(function (id) {
          var p = panel(id);
          return '<p>' + esc(p.caption) + '</p><blockquote><strong>' + esc(p.speaker || 'Рассказчик') + ':</strong> ' + esc(p.dialogue) + '</blockquote>';
        }).join('') + '<h3>Момент выбора</h3><p>' + esc(episode.decision.prompt) + '</p><ul>' +
        episode.decision.options.map(function (o) {
          return '<li><strong>' + esc(o.text) + '</strong><p>' + esc(o.consequence) + '</p><p>' + esc(o.why) + '</p></li>';
        }).join('') + '</ul>' + ['risk', 'safe', 'resolution'].map(function (id) {
          var p = panel(id);
          return '<h3>' + (id === 'risk' ? 'Возможное последствие' : id === 'safe' ? 'Безопасный ход' : 'Вывод') + '</h3><p>' + esc(p.caption) + '</p><blockquote><strong>' + esc(p.speaker || 'Рассказчик') + ':</strong> ' + esc(p.dialogue) + '</blockquote>';
        }).join('') + '<p class="cm-transcript-takeaway">' + esc(episode.takeaway) + '</p></div></details>';
    }

    function decisionMarkup() {
      return '<section class="cm-decision" aria-labelledby="' + prefix + 'question"><p class="cm-kicker">Теперь решаете вы</p><h3 id="' + prefix + 'question">' + esc(episode.decision.prompt) + '</h3><div class="cm-options">' +
        episode.decision.options.map(function (o, index) {
          return '<button type="button" class="cm-option' + (state.selected === o.id ? ' is-chosen' : '') + '" data-cm-action="choose" data-cm-choice="' + esc(o.id) + '" aria-pressed="' + (state.selected === o.id) + '"><span class="cm-option-letter" aria-hidden="true">' + String.fromCharCode(1040 + index) + '</span><span>' + esc(o.text) + '</span></button>';
        }).join('') + '</div><p class="cm-small">Выбор покажет продолжение. Здесь можно пробовать и сравнивать — это часть обучения.</p></section>';
    }

    function introStage() {
      var p = panel(PANEL_IDS[state.stage]);
      return '<div class="cm-stage-layout">' + illustration(p) + '<div class="cm-stage-copy"><p class="cm-kicker">' + STAGES[state.stage] + '</p><p class="cm-caption">' + esc(p.caption) + '</p>' +
        (state.stage === 2 ? decisionMarkup() : '<div class="cm-frame-action">' + button('Следующий кадр', 'next', 'cm-primary') + '</div>') + '</div></div>';
    }

    function outcomeStage() {
      var choice = selectedOption();
      var safe = state.branch === 'safe';
      var p = panel(safe ? 'safe' : 'risk');
      var explained = safe ? correctOption : choice;
      return '<div class="cm-stage-layout">' + illustration(p) + '<div class="cm-stage-copy"><p class="cm-kicker">' + (safe ? 'Безопасный ход' : 'Последствие выбора') + '</p><p class="cm-caption">' + esc(p.caption) + '</p>' +
        '<div class="cm-result ' + (safe ? 'cm-result-safe' : 'cm-result-risk') + '">' + (safe ? '<p class="cm-safe-choice"><strong>Безопасное решение:</strong> ' + esc(correctOption.text) + '</p>' : '') + '<h3>' + (safe ? 'Что меняет это решение' : 'Что осталось без защиты') + '</h3><p>' + esc(explained.consequence) + '</p><p class="cm-reason">' + esc(explained.why) + '</p></div>' +
        '<div class="cm-your-choice"><span>' + (safe && !choice.correct ? 'Ваш первый выбор' : 'Ваш выбор') + '</span><p>' + esc(choice.text) + '</p></div><div class="cm-outcome-actions">' +
        button(safe ? 'Чем закончилась история' : 'Разобрать безопасный ход', safe ? 'next' : 'safe', 'cm-primary') +
        button('Выбрать другое решение', 'retry', 'cm-secondary') + '</div></div></div>' + comparison();
    }

    function finalStage() {
      var p = panel('resolution');
      return '<div class="cm-stage-layout">' + illustration(p) + '<div class="cm-stage-copy"><p class="cm-kicker">Вывод истории</p><p class="cm-caption">' + esc(p.caption) + '</p><div class="cm-takeaway"><h3>Запомните действие</h3><p>' + esc(episode.takeaway) + '</p></div><div class="cm-transfer"><h3>Примените к своей ситуации</h3><p>' + esc(episode.transfer) + '</p></div>' +
        '<div class="cm-finish">' + button('История разобрана', 'complete', 'cm-primary', state.complete ? 'disabled' : '') + '<p class="cm-small">Дальше — разбор правил и вопрос для закрепления.</p></div></div></div>';
    }

    function paint(focus) {
      if (disposed) return;
      container.innerHTML = '<section class="cm-reader" aria-labelledby="' + prefix + 'title"><header class="cm-heading"><div><p class="cm-series">Истории цифровой безопасности · ' + esc(episode.number || '') + ' / 6</p><h2 id="' + prefix + 'title">' + esc(episode.title) + '</h2><p>' + esc(episode.subtitle) + '</p></div><span class="cm-length">Около ' + esc(episode.minutes || 3) + ' минут</span></header>' + stageNav() +
        '<div class="cm-stage" tabindex="-1" data-cm-focus="stage" aria-label="' + STAGES[state.stage] + '">' + (state.stage < 3 ? introStage() : state.stage === 3 ? outcomeStage() : finalStage()) + '</div><footer class="cm-controls">' +
        button('Предыдущий кадр', 'previous', 'cm-secondary', state.stage === 0 ? 'disabled' : '') + '<span class="cm-position">Этап ' + (state.stage + 1) + ' из ' + STAGES.length + '</span>' + button('Сначала', 'restart', 'cm-text') + '</footer>' +
        transcript() + '<p class="cm-live" role="status" aria-live="polite">' + (state.complete ? 'История разобрана. Можно перейти к правилам урока.' : 'Этап ' + (state.stage + 1) + ' из ' + STAGES.length + ': ' + STAGES[state.stage] + '.') + '</p></section>';
      if (focus) {
        var el = container.querySelector('[data-cm-focus="stage"]');
        if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
        if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start', behavior: 'auto' });
      }
    }

    function changeStage(stage) {
      if (!Number.isInteger(stage) || stage < 0 || stage > 4) return;
      if (stage >= 3 && !selectedOption()) return;
      if (stage === 4 && !state.safeSeen) return;
      state.stage = stage;
      state.furthest = Math.max(state.furthest, stage);
      paint(true);
    }

    function onClick(event) {
      if (disposed) return;
      var el = event.target && event.target.closest && event.target.closest('[data-cm-action]');
      if (!el || !container.contains(el) || el.disabled) return;
      var action = el.getAttribute('data-cm-action');
      if (action === 'next') {
        if (state.stage < 2) changeStage(state.stage + 1);
        else if (state.stage === 3 && state.branch === 'safe') changeStage(4);
      } else if (action === 'previous') {
        if (state.stage > 0) changeStage(state.stage - 1);
      } else if (action === 'stage') {
        var requested = Number(el.getAttribute('data-cm-stage'));
        if (requested <= state.furthest) changeStage(requested);
      } else if (action === 'choose' && state.stage === 2) {
        var id = el.getAttribute('data-cm-choice');
        var choice = episode.decision.options.find(function (o) { return o.id === id; });
        if (!choice) return;
        state.selected = choice.id;
        state.branch = choice.correct ? 'safe' : 'risk';
        state.safeSeen = !!choice.correct;
        state.furthest = 3;
        changeStage(3);
      } else if (action === 'safe' && state.stage === 3 && selectedOption()) {
        state.branch = 'safe';
        state.safeSeen = true;
        paint(true);
      } else if (action === 'retry' && selectedOption()) {
        changeStage(2);
      } else if (action === 'restart') {
        state.stage = 0;
        state.furthest = 0;
        state.selected = null;
        state.branch = null;
        state.safeSeen = false;
        paint(true);
      } else if (action === 'complete' && state.stage === 4 && state.safeSeen && !state.complete) {
        state.complete = true;
        paint(true);
        if (typeof options.onComplete === 'function') options.onComplete(episode.id);
      }
    }

    var controller = {
      destroy: function () {
        if (disposed) return;
        disposed = true;
        container.removeEventListener('click', onClick);
        if (mounted && mounted.get(container) === controller) mounted.delete(container);
      }
    };
    container.addEventListener('click', onClick);
    if (mounted) mounted.set(container, controller);
    paint(false);
    return controller;
  }

  return { version: '1.0.0', render: render };
});
