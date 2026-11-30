/* Технопарк РГСУ · Лаборатория данных. All examples are fictional. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PrivacyLab = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var IDS = ['screenshot', 'sharing', 'incident'];
  var TITLES = { screenshot: 'Подготовьте скриншот', sharing: 'Настройте передачу', incident: 'Ограничьте последствия' };
  var FIELDS = [
    { id: 'tabs', label: 'Другие вкладки', value: 'Кадры: договор Нины · Семейный бюджет', hide: true,
      reason: 'Названия вкладок раскрывают чужие дела и ваши занятия. Для ошибки экспорта они не нужны.' },
    { id: 'address', label: 'Адрес страницы', value: 'portal.example.invalid/export?share=DEMO_ACCESS_KEY', hide: true,
      reason: 'В условии это ссылка, которая открывает документ без отдельного приглашения. Её секретная часть может дать доступ; адрес нужно исключить.' },
    { id: 'account', label: 'Учётная запись', value: 'Нина Образцова · nina@example.invalid', hide: true,
      reason: 'Имя и адрес не помогают проверить экспорт. Уберите их из публичного обращения.' },
    { id: 'filename', label: 'Открытый документ', value: 'Договор_Нина_Образцова_17.xlsx', hide: true,
      reason: 'Название связывает человека с внутренним документом. В этой задаче его публикация не согласована.' },
    { id: 'version', label: 'Программа и версия', value: 'Таблицы 6.4 · браузер 131', hide: false,
      reason: 'Эти сведения разрешено публиковать, и они нужны для воспроизведения ошибки. Оставьте их.' },
    { id: 'error', label: 'Сообщение об ошибке', value: 'E214 · Экспорт в PDF прерван', hide: false,
      reason: 'Код и общий текст ошибки — ключевая часть обращения. Здесь нет личных данных или внутреннего пути.' },
    { id: 'settings', label: 'Параметры экспорта', value: 'PDF · весь лист · обычное качество', hide: false,
      reason: 'Параметры помогают воспроизвести сбой. Они не раскрывают содержимое документа и должны остаться.' },
    { id: 'notification', label: 'Всплывающее уведомление', value: 'Вход в почту · код 000 000 · учебный пример', hide: true,
      reason: 'Это уведомление содержит код входа и не нужно для обращения за помощью. Его следует исключить из публикуемого изображения.' }
  ];
  var SHARE_FIELDS = [
    { id: 'data', label: 'Что передать', correct: 'clean', options: [
      { id: 'hidden', text: 'Исходную книгу со скрытыми личными столбцами', reason: 'Скрытые столбцы и листы остаются в книге. Получатель может получить сведения, которые не предназначались ему.' },
      { id: 'clean', text: 'Новый файл только из согласованных полей', reason: 'Создайте файл из нужных значений: код задания, объём и срок. Не копируйте целую книгу; проверьте вкладки, комментарии, ссылки и свойства новой копии.' },
      { id: 'locked', text: 'Исходную книгу с защитой листов от изменений', reason: 'Защита от редактирования не убирает лишние сведения. Задача требует уменьшить состав данных, а не только запретить правки.' },
      { id: 'pdf', text: 'PDF всей книги, чтобы исключить редактирование', reason: 'Смена формата не делает полный список допустимым для передачи. В таком экспорте останется больше сведений, чем нужно подрядчику.' }
    ] },
    { id: 'audience', label: 'Кто получит доступ', correct: 'named', options: [
      { id: 'organization', text: 'Все в организации; ссылку отправить только Ольге', reason: 'Личная отправка ссылки не сужает её аудиторию. Кроме того, Ольга — внешний получатель и может не иметь такого доступа.' },
      { id: 'link', text: 'Любой по ссылке; разместить её в личном чате', reason: 'Личный чат не запрещает пересылку ссылки. Доступ должен зависеть от проверенного адресата, а не от знания адреса файла.' },
      { id: 'named', text: 'Только проверенный адрес olga@example.invalid', reason: 'Адресный доступ соответствует согласованному получателю. Он действует вместе с остальными правами файла и папки, которые нужно проверить.' },
      { id: 'password', text: 'Любой по ссылке; пароль в том же сообщении', reason: 'Пароль и ссылка могут уйти дальше одним сообщением. Здесь доступ согласован с конкретным человеком, поэтому выбирайте его проверенную учётную запись.' }
    ] },
    { id: 'rights', label: 'Что сможет делать получатель', correct: 'view', options: [
      { id: 'edit', text: 'Редактировать, чтобы не было проблем с открытием', reason: 'Права на изменение не нужны для просмотра. Они добавляют возможности, которых задача не требует.' },
      { id: 'view', text: 'Просматривать; правки и комментарии не нужны', reason: 'В задаче требуется только ознакомиться с тремя полями. Просмотр — достаточные права; ограничения копирования не заменяют минимизацию данных.' },
      { id: 'comment', text: 'Комментировать на случай будущих уточнений', reason: 'Возможные будущие задачи не оправдывают дополнительные права сейчас. Если потребность изменится, её можно согласовать отдельно.' }
    ] },
    { id: 'term', label: 'Когда доступ закончится', correct: 'planned', options: [
      { id: 'indefinite', text: 'Бессрочно; ссылка может пригодиться позже', reason: 'Согласованная задача длится три рабочих дня. После неё внешнему получателю не нужен постоянный доступ.' },
      { id: 'short', text: 'Через час; предложить заранее скачать копию', reason: 'Задача требует трёх дней работы. Короткая ссылка с предложением скачать копию не решает вопрос дальнейшего хранения данных.' },
      { id: 'planned', text: 'Через 3 рабочих дня: автоотзыв или проверка и отзыв', reason: 'Если сервис поддерживает срок, задайте его. Иначе заранее назначьте проверку и отзыв по завершении задачи. Получателю сообщите условия использования.' },
      { id: 'message', text: 'Через 3 дня удалить сообщение со ссылкой', reason: 'Удаление сообщения не отменяет настройки файла. Истечение срока нужно реализовать в правах доступа или их явным отзывом.' }
    ] },
    { id: 'check', label: 'Что проверить перед передачей', correct: 'inspect', options: [
      { id: 'owner', text: 'Файл открывается в моей учётной записи', reason: 'Владелец видит файл независимо от прав адресата. Такая проверка не показывает ни лишнюю аудиторию, ни доступ внешнего получателя.' },
      { id: 'size', text: 'Размер стал меньше, название выглядит нейтрально', reason: 'Размер и название не доказывают отсутствие лишних данных. Содержимое и действующие права проверяются отдельно.' },
      { id: 'https', text: 'В адресе HTTPS; на странице правильный логотип', reason: 'Защищённое соединение и логотип не определяют аудиторию файла. Ошибка в правах остаётся возможной.' },
      { id: 'inspect', text: 'Состав копии, адресата, роли и права родительской папки', reason: 'Посмотрите фактические данные новой копии и полный список прав. Общая папка может давать доступ дополнительно к персональному приглашению.' }
    ] }
  ];
  var INCIDENT_STEPS = [
    { id: 'contain', title: 'Ограничьте новые открытия', situation: 'Две минуты назад вы отправили общую ссылку на файл с контактами участников не в тот чат. Вы владелец файла; меню доступа доступно. Одна получательница уже написала: «Скачала». Какое действие в самом облаке уменьшит дальнейший доступ?', correct: 'restrict',
      options: [
        { id: 'delete-message', text: 'Удалить сообщение в чате; настройки файла оставить', reason: 'Сообщение исчезнет из чата, но сохранённая или пересланная ссылка продолжит работать. Это не заменяет отзыв доступа.' },
        { id: 'restrict', text: 'Отключить общую ссылку и убрать лишние права доступа', reason: 'Это ограничит новые обращения к исходному файлу. Проверьте также права папки и персональные приглашения. Уже скачанную копию эта настройка не удаляет.' },
        { id: 'download-off', text: 'Запретить скачивание; общую ссылку оставить для просмотра', reason: 'Лишние получатели всё ещё увидят данные и смогут перенести их другим способом. Требуется ограничить саму аудиторию.' },
        { id: 'rename', text: 'Переименовать файл и переместить его в другую папку', reason: 'Имя и расположение сами по себе не подтверждают отзыв. В этой учебной среде общая ссылка действует до изменения настроек доступа.' }
      ], outcome: 'Общая ссылка отключена, лишние права сняты. Новые открытия ограничены. Факт прежнего доступа и скачанная копия требуют отдельной реакции.' },
    { id: 'report', title: 'Сообщите факты без новой утечки', situation: 'Доступ ограничен. Вы знаете официальный закрытый канал для сообщений об инцидентах; поддержку уже предупредили. Она просит первое описание события, исходный файл пока не запрашивала. Что передать и о чём попросить получательницу?', correct: 'facts',
      options: [
        { id: 'full-file', text: 'Приложить всю таблицу в общий рабочий чат; попросить коллег оценить масштаб', reason: 'Так данные получат ещё больше людей. Первое описание отправляйте по установленному закрытому каналу; исходный файл — только если он нужен и способ передачи согласован.' },
        { id: 'all-fixed', text: 'Сообщить «ошибка исправлена»; попросить получательницу больше не отвечать', reason: 'Без времени, типа данных, аудитории и выполненных мер нельзя оценить последствия. Скачанная копия остаётся отдельным фактом, который нужно зафиксировать.' },
        { id: 'facts', text: 'Передать время, состав данных, аудиторию и меры; попросить не пересылать и удалить копию', reason: 'Сообщите известные факты без повторной отправки списка. Укажите подтверждённое скачивание и неопределённость. Получательницу попросите не использовать и не распространять копию, удалить её и подтвердить это.' },
        { id: 'wait', text: 'Дождаться ответа получательницы об удалении; затем сообщить итог без деталей', reason: 'Ожидание ответа не должно задерживать разбор. Передайте известные факты сейчас и дополните сообщение, когда появится новая информация.' }
      ], outcome: 'Ответственный получил факты по закрытому каналу. Получательнице направлена просьба прекратить использование и распространение копии. Детали инцидента не размещены в общем чате.' },
    { id: 'verify', title: 'Проверьте пределы исправления', situation: 'Получательница ответила: «Копию удалила». Дальнейшие действия ведёт ответственный. Как корректно зафиксировать результат ваших действий?', correct: 'bounded',
      options: [
        { id: 'guaranteed', text: 'Данные полностью возвращены под контроль: общая ссылка закрыта и удаление подтверждено', reason: 'Подтверждение получателя — полезный факт, но не техническое доказательство отсутствия других копий. Нельзя обещать полный возврат данных под контроль.' },
        { id: 'password', text: 'Осталось сменить пароль: это сделает скачанную таблицу недоступной на чужом устройстве', reason: 'Пароль от облака не управляет уже скачанным обычным файлом. Его меняют при основаниях подозревать доступ к аккаунту, а не как замену реакции на раскрытие.' },
        { id: 'bounded', text: 'Права отозваны; удаление копии подтверждено получателем; дальнейшие копии не исключены', reason: 'Отделяйте проверенные настройки от сообщения другого человека и от того, что неизвестно. Сохраните согласованные сведения о событии и следуйте решению ответственного.' },
        { id: 'erase', text: 'Удалить переписку и сведения о событии: они больше не нужны после подтверждения', reason: 'Не уничтожайте сведения, необходимые для разбора. Храните только согласованный минимум по установленному порядку; общедоступную ссылку при этом не восстанавливайте.' }
      ], outcome: 'Вы ограничили новые раскрытия, сообщили факты и обозначили, что остаётся неизвестным. Исправление доступа не выдаётся за гарантированное удаление всех копий.' }
  ];
  var SOURCES = [
    { label: 'Google: скрытые листы и ограничения защиты', url: 'https://support.google.com/docs/answer/1218656' },
    { label: 'Microsoft: проверка скрытых сведений в документах', url: 'https://support.microsoft.com/en-us/office/collab-files/remove-hidden-data-and-personal-information-by-inspecting-documents-presentations-or-workbooks' },
    { label: 'Google: аудитория и управление доступом', url: 'https://support.google.com/drive/answer/7166529?hl=ru' }
  ];
  var instances = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var nextInstance = 0;

  function exactSet(actual, expected) {
    return Array.isArray(actual) && actual.length === expected.length && new Set(actual).size === actual.length && actual.every(function (id) { return expected.indexOf(id) !== -1; });
  }
  function checkScreenshot(selected) {
    var values = Array.isArray(selected) ? selected : [];
    var expected = FIELDS.filter(function (f) { return f.hide; }).map(function (f) { return f.id; });
    var items = FIELDS.map(function (f) {
      var chosen = values.indexOf(f.id) !== -1;
      return { id: f.id, label: f.label, selected: chosen, expected: f.hide, correct: chosen === f.hide, reason: f.reason };
    });
    var missed = items.filter(function (i) { return i.expected && !i.selected; }).length;
    var over = items.filter(function (i) { return !i.expected && i.selected; }).length;
    return { passed: exactSet(selected, expected), items: items, missed: missed, over: over };
  }
  function checkSharing(config) {
    var values = config && typeof config === 'object' && !Array.isArray(config) ? config : {};
    var items = SHARE_FIELDS.map(function (f) {
      var option = f.options.find(function (o) { return o.id === values[f.id]; });
      return { id: f.id, label: f.label, correct: !!option && option.id === f.correct, selected: option ? option.text : 'Решение пока не выбрано', reason: option ? option.reason : 'Выберите вариант, чтобы проверить весь план передачи.' };
    });
    return { passed: items.every(function (i) { return i.correct; }) && Object.keys(values).length === SHARE_FIELDS.length, items: items };
  }
  function checkIncidentStep(index, choice) {
    var step = INCIDENT_STEPS[index];
    var option = step && step.options.find(function (o) { return o.id === choice; });
    return { passed: !!option && option.id === step.correct, reason: option ? option.reason : 'Выберите одно действие.', outcome: option && option.id === step.correct ? step.outcome : '' };
  }
  function checkIncidentSequence(answers) {
    return Array.isArray(answers) && answers.length === INCIDENT_STEPS.length && INCIDENT_STEPS.every(function (step, index) { return answers[index] === step.correct; });
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function badge(text, cls) { return '<span class="pl-badge ' + (cls || '') + '">' + esc(text) + '</span>'; }
  function button(text, action, cls, extra) {
    return '<button type="button" class="button ' + (cls || 'button-primary') + '" data-pl-action="' + action + '" ' + (extra || '') + '>' + esc(text) + '</button>';
  }
  function render(container, options) {
    if (!container || typeof container.addEventListener !== 'function') throw new TypeError('PrivacyLab.render requires a DOM container');
    if (instances && instances.has(container)) instances.get(container).destroy();
    var opts = options || {};
    var prefix = 'pl-' + (++nextInstance) + '-';
    var state = { active: IDS[0], completed: new Set((opts.completed || []).filter(function (id) { return IDS.indexOf(id) !== -1; })), screen: [], sharing: {}, step: 0, incident: [], selected: null, result: null };
    var disposed = false;

    function fieldMarkup(field) {
      var selected = state.screen.indexOf(field.id) !== -1;
      return '<label class="pl-screen-field pl-field-' + field.id + (selected ? ' is-redacted' : '') + '" for="' + prefix + field.id + '"><span class="pl-field-top"><span>' + esc(field.label) + '</span><input type="checkbox" id="' + prefix + field.id + '" data-pl-field="' + field.id + '" data-pl-focus="' + field.id + '" aria-label="Убрать: ' + esc(field.label) + '" aria-describedby="' + prefix + field.id + '-value" ' + (selected ? 'checked' : '') + '></span><span class="pl-value" id="' + prefix + field.id + '-value">' + esc(field.value) + '</span><span class="pl-redacted">Фрагмент исключён</span></label>';
    }
    function context(title, text) {
      return '<div class="pl-context"><strong>' + esc(title) + '</strong><p>' + esc(text) + '</p></div>';
    }
    function completion() {
      if (!state.result || !state.result.passed) return '';
      return '<div class="pl-commit"><p>Изучите разбор, затем сохраните выполненное упражнение.</p>' + button(state.completed.has(state.active) ? 'Упражнение закреплено' : 'Закрепить упражнение', 'complete', 'button-success', state.completed.has(state.active) ? 'disabled' : '') + '</div>';
    }
    function listFeedback(items) {
      return '<ul class="pl-review-list">' + items.map(function (item) {
        return '<li class="' + (item.correct ? 'is-correct' : 'needs-review') + '"><span class="pl-review-marker" aria-hidden="true">' + (item.correct ? '✓' : '!') + '</span><div><strong>' + esc(item.label) + '</strong><p>' + esc(item.reason) + '</p></div></li>';
      }).join('') + '</ul>';
    }
    function feedbackScreenshot() {
      if (!state.result) return '';
      var r = state.result;
      var title = r.passed ? 'Обращение полезно, лишнее убрано' : r.missed ? 'В кадре остались сведения, которые нельзя публиковать' : 'Скриншот потерял нужные детали';
      return '<section class="pl-feedback ' + (r.passed ? 'is-pass' : 'is-retry') + '" aria-live="polite"><h3 tabindex="-1" data-pl-focus="feedback">' + title + '</h3><p>' + (r.passed ? 'Код ошибки, версия и параметры сохранились. Теперь специалист сможет понять задачу.' : 'Поправьте выбор по разбору ниже. Удаление всех фрагментов тоже не решает задачу обращения.') + '</p>' + listFeedback(r.items) + '<div class="pl-transfer"><strong>В настоящем скриншоте</strong><p>Обрежьте лишнее или необратимо удалите фрагменты в копии, затем откройте итоговый файл и проверьте его. Полупрозрачный маркер и наложенная фигура в редактируемом документе не равны удалению данных. Макет здесь лишь показывает принцип.</p></div>' + completion() + '</section>';
    }
    function screenshotView() {
      return '<section class="pl-task"><header class="pl-task-heading"><div>' + badge('Публикация · около 3 минут') + '<h2 tabindex="-1" data-pl-focus="title">Оставьте смысл. Уберите лишнее.</h2><p>Вы готовите обращение на открытом форуме. Ссылка на него будет доступна любому.</p></div></header>' + context('Условия задачи', 'Специалист просит код ошибки, версию программы и параметры экспорта. Эти технические сведения разрешено публиковать; сведения о людях и внутренних документах — нет. Подготовьте изображение, которое не раскроет их и не передаст доступ. В этой учебной среде адрес страницы открывает документ без персонального приглашения.') + '<div class="pl-lab-layout"><div><div class="pl-browser" role="group" aria-label="Учебный скриншот: выберите фрагменты для удаления"><div class="pl-browser-top"><span aria-hidden="true">● ● ●</span><strong>Макет экрана</strong><span>Вымышленные данные</span></div>' + fieldMarkup(FIELDS[0]) + fieldMarkup(FIELDS[1]) + '<div class="pl-appbar">' + fieldMarkup(FIELDS[2]) + fieldMarkup(FIELDS[3]) + '</div><div class="pl-browser-body">' + fieldMarkup(FIELDS[4]) + fieldMarkup(FIELDS[5]) + fieldMarkup(FIELDS[6]) + fieldMarkup(FIELDS[7]) + '</div></div></div><aside class="pl-task-aside"><h3>Выберите, что убрать</h3><p>Отметьте фрагменты прямо на макете. Галочка означает, что фрагмент исключён из будущего изображения.</p><p>Сохраните данные, без которых проблему не воспроизвести.</p><div class="pl-count"><strong>' + state.screen.length + ' из ' + FIELDS.length + '</strong><span>фрагментов выбрано для удаления</span></div>' + button('Проверить публикацию', 'check-screen') + '<p class="pl-small">Здесь ничего не отправляется. Вы работаете только с учебным макетом.</p></aside></div>' + feedbackScreenshot() + '</section>';
    }
    function sharingPreview() {
      var clean = state.sharing.data === 'clean';
      return '<aside class="pl-sharing-preview"><div class="pl-preview-heading">' + badge('Учебный файл') + '<h3>' + (clean ? 'Задания для подрядчика' : 'Исходная рабочая книга') + '</h3></div><div class="pl-table-wrap"><table><caption>' + (clean ? 'Новая копия: только согласованные поля' : 'Фрагмент исходника: лишние данные остаются') + '</caption><thead><tr><th>Код</th><th>Объём</th><th>Срок</th>' + (clean ? '' : '<th>Контакт</th>') + '</tr></thead><tbody><tr><td>А-17</td><td>20</td><td>3 дня</td>' + (clean ? '' : '<td>nina@example.invalid</td>') + '</tr><tr><td>Б-09</td><td>12</td><td>3 дня</td>' + (clean ? '' : '<td>ilya@example.invalid</td>') + '</tr></tbody></table></div><div class="pl-sheet-tabs"><span>Задания</span>' + (clean ? '' : '<span>Контакты</span><span>Скрытый лист</span>') + '</div><dl class="pl-access-summary">' + SHARE_FIELDS.slice(1, 4).map(function (f) {
        var chosen = f.options.find(function (o) { return o.id === state.sharing[f.id]; });
        return '<div><dt>' + esc(f.label) + '</dt><dd>' + esc(chosen ? chosen.text : 'Не выбрано') + '</dd></div>';
      }).join('') + '</dl><p class="pl-small">Макет показывает последствия выбора. Реальный файл не создаётся и не передаётся.</p></aside>';
    }
    function sharingView() {
      return '<section class="pl-task"><header class="pl-task-heading"><div>' + badge('Облачные файлы · около 4 минут') + '<h2 tabindex="-1" data-pl-focus="title">Дайте ровно тот доступ, который нужен.</h2><p>Получатель выбран верно. Теперь проверьте, что именно окажется у него.</p></div></header>' + context('Условия задачи', 'Передача внешнему подрядчику согласована. Ольге нужны только код задания, объём и срок — для просмотра в течение 3 рабочих дней. Адрес olga@example.invalid уже проверен. В исходнике также есть контакты, комментарии и скрытый лист. Используется разрешённое облако с персональными правами; автоматический срок доступа может быть недоступен.') + '<div class="pl-sharing-layout"><div class="pl-settings">' + SHARE_FIELDS.map(function (f, index) {
        var chosen = f.options.find(function (o) { return o.id === state.sharing[f.id]; });
        return '<div class="pl-setting"><label for="' + prefix + 'share-' + f.id + '"><span class="pl-step-index" aria-hidden="true">' + (index + 1) + '</span>' + esc(f.label) + '</label><select id="' + prefix + 'share-' + f.id + '" data-pl-share="' + f.id + '" data-pl-focus="share-' + f.id + '"><option value="">Выберите решение</option>' + f.options.map(function (o) { return '<option value="' + o.id + '"' + (state.sharing[f.id] === o.id ? ' selected' : '') + '>' + esc(o.text) + '</option>'; }).join('') + '</select>' + (chosen ? '<p class="pl-selected-choice">Выбрано: ' + esc(chosen.text) + '</p>' : '') + '</div>';
      }).join('') + button('Проверить план передачи', 'check-sharing') + '</div>' + sharingPreview() + '</div>' + (state.result ? '<section class="pl-feedback ' + (state.result.passed ? 'is-pass' : 'is-retry') + '" aria-live="polite"><h3 tabindex="-1" data-pl-focus="feedback">' + (state.result.passed ? 'Передача соответствует задаче' : 'В плане остаются ошибки или пробелы') + '</h3><p>Состав файла, аудитория, права, срок и проверка работают вместе.</p>' + listFeedback(state.result.items) + '<div class="pl-transfer"><strong>Перенесите в свою практику</strong><p>Перед отправкой спросите: кому, какие данные, зачем, с какими правами и на какой срок? Затем проверьте именно итоговую копию и фактический доступ, включая папку. Нейтральное имя файла этого не заменяет.</p></div>' + completion() + '</section>' : '') + '</section>';
    }
    function otherDecisions(step) {
      return '<details class="pl-other-decisions"><summary>Разобрать остальные решения</summary><ul>' + step.options.filter(function (o) { return o.id !== state.selected; }).map(function (o) { return '<li><strong>' + esc(o.text) + '</strong><p>' + esc(o.reason) + '</p></li>'; }).join('') + '</ul></details>';
    }
    function incidentView() {
      var step = INCIDENT_STEPS[state.step];
      var current = state.selected === null ? null : checkIncidentStep(state.step, state.selected);
      return '<section class="pl-task"><header class="pl-task-heading"><div>' + badge('После ошибки · около 3 минут') + '<h2 tabindex="-1" data-pl-focus="title">Ссылка ушла не туда. Что дальше?</h2><p>Три решения: ограничить распространение, сообщить факты, проверить результат.</p></div></header><ol class="pl-incident-progress" aria-label="Этапы разбора">' + INCIDENT_STEPS.map(function (s, index) { return '<li class="' + (index === state.step ? 'is-current' : index < state.step ? 'is-done' : '') + '"><span aria-hidden="true">' + (index < state.step ? '✓' : index + 1) + '</span><strong>' + esc(s.title) + '</strong></li>'; }).join('') + '</ol><div class="pl-incident-scene"><div class="pl-chat"><div class="pl-chat-caption">Учебный фрагмент чата</div><div class="pl-bubble pl-bubble-own"><strong>Вы · 14:02</strong><p>Файл с контактами: cloud.example.invalid/share/DEMO</p></div><div class="pl-bubble"><strong>Получательница · 14:03</strong><p>' + (state.step === 2 ? 'Копию удалила.' : 'Скачала файл, спасибо.') + '</p></div><div class="pl-chat-status">' + (state.step > 0 ? 'Общая ссылка уже отключена' : 'Доступ: любой по ссылке') + '</div></div><div class="pl-incident-question"><p class="pl-stage-label">Этап ' + (state.step + 1) + ' из ' + INCIDENT_STEPS.length + '</p><h3>' + esc(step.title) + '</h3><p>' + esc(step.situation) + '</p><div class="pl-decisions" role="group" aria-label="Решение на этапе ' + (state.step + 1) + '">' + step.options.map(function (o, index) {
        return '<button type="button" class="pl-decision' + (state.selected === o.id ? ' is-selected' : '') + '" data-pl-action="incident-choice" data-pl-choice="' + o.id + '" aria-pressed="' + (state.selected === o.id) + '"' + (current && current.passed ? ' disabled' : '') + '><span class="pl-choice-letter" aria-hidden="true">' + String.fromCharCode(1040 + index) + '</span><span>' + esc(o.text) + '</span></button>';
      }).join('') + '</div></div></div>' + (current ? '<section class="pl-feedback ' + (current.passed ? 'is-pass' : 'is-retry') + '" aria-live="polite"><h3 tabindex="-1" data-pl-focus="feedback">' + (current.passed ? 'Что изменилось после решения' : 'Почему этого недостаточно') + '</h3><p>' + esc(current.reason) + '</p>' + otherDecisions(step) + (current.passed ? '<div class="pl-outcome"><strong>Состояние ситуации</strong><p>' + esc(current.outcome) + '</p></div>' + (state.step < 2 ? button('Продолжить разбор', 'incident-next') : '<div class="pl-transfer"><strong>Ограничить доступ — не значит вернуть все копии</strong><p>Не откладывайте сообщение о событии до полной уверенности. Назовите факты, принятые меры и неизвестное. Для личного файла тот же принцип применяется через получателя и официальный канал помощи сервиса; для рабочих данных действует установленный порядок организации.</p></div>' + completion()) : '<p class="pl-small">Выберите другой вариант. В этом упражнении ошибка не закрепляется как выполненное действие.</p>') + '</section>' : '') + '</section>';
    }
    function draw(focus) {
      if (disposed) return;
      container.innerHTML = '<div class="privacy-lab"><div class="pl-intro"><p>Работайте с деталями, которые легко пропустить. Все имена, адреса и коды вымышлены; личные файлы загружать не нужно.</p>' + badge(state.completed.size + ' из ' + IDS.length + ' закреплено', state.completed.size === IDS.length ? 'is-done' : '') + '</div><nav class="pl-navigation" aria-label="Упражнения лаборатории">' + IDS.map(function (id, index) { return '<button type="button" class="pl-nav-item' + (id === state.active ? ' is-active' : '') + '" data-pl-action="switch" data-pl-id="' + id + '" aria-pressed="' + (id === state.active) + '"><span class="pl-nav-number" aria-hidden="true">' + (state.completed.has(id) ? '✓' : index + 1) + '</span><span><strong>' + TITLES[id] + '</strong><small>' + (state.completed.has(id) ? 'Закреплено' : index === 0 ? 'Убрать лишнее, оставить полезное' : index === 1 ? 'Данные, адресат и права' : 'Решения и их последствия') + '</small></span></button>'; }).join('') + '</nav>' + (state.active === 'screenshot' ? screenshotView() : state.active === 'sharing' ? sharingView() : incidentView()) + '<details class="pl-sources"><summary>На чём основан практикум</summary><p>Настройки конкретных сервисов отличаются. Здесь отрабатывается способ принятия решения; интерфейсы и документы условные.</p><ul>' + SOURCES.map(function (s) { return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a></li>'; }).join('') + '</ul></details><div class="pl-live" role="status" aria-live="polite">' + (state.completed.size === IDS.length ? 'Все три упражнения лаборатории закреплены.' : '') + '</div></div>';
      if (focus) { var element = container.querySelector('[data-pl-focus="' + focus + '"]'); if (element && typeof element.focus === 'function') element.focus(); }
    }
    function canComplete() {
      if (!state.result || !state.result.passed) return false;
      return state.active === 'screenshot' ? checkScreenshot(state.screen).passed : state.active === 'sharing' ? checkSharing(state.sharing).passed : checkIncidentSequence(state.incident);
    }
    function onClick(event) {
      var el = event.target.closest && event.target.closest('[data-pl-action]');
      if (!el || !container.contains(el) || el.disabled) return;
      var action = el.getAttribute('data-pl-action');
      if (action === 'switch') {
        var next = el.getAttribute('data-pl-id');
        if (IDS.indexOf(next) < 0 || next === state.active) return;
        state.active = next; state.result = null;
        if (next === 'incident') { state.step = 0; state.incident = []; state.selected = null; }
        draw('title');
      } else if (action === 'check-screen') {
        state.result = checkScreenshot(state.screen); draw('feedback');
      } else if (action === 'check-sharing') {
        state.result = checkSharing(state.sharing); draw('feedback');
      } else if (action === 'incident-choice') {
        var choice = el.getAttribute('data-pl-choice');
        state.selected = choice;
        var result = checkIncidentStep(state.step, choice);
        if (result.passed) state.incident[state.step] = choice;
        else state.incident.splice(state.step);
        state.result = state.step === 2 && result.passed && checkIncidentSequence(state.incident) ? { passed: true } : null;
        draw('feedback');
      } else if (action === 'incident-next') {
        if (state.step >= 2 || !checkIncidentStep(state.step, state.selected).passed) return;
        state.step += 1; state.selected = null; state.result = null; draw('title');
      } else if (action === 'complete' && canComplete() && !state.completed.has(state.active)) {
        var finished = state.active;
        state.completed.add(finished); draw('feedback');
        if (typeof opts.onComplete === 'function') opts.onComplete(finished);
      }
    }
    function onChange(event) {
      var el = event.target;
      var field = el.getAttribute && el.getAttribute('data-pl-field');
      var share = el.getAttribute && el.getAttribute('data-pl-share');
      if (field && FIELDS.some(function (f) { return f.id === field; })) {
        state.screen = state.screen.filter(function (id) { return id !== field; });
        if (el.checked) state.screen.push(field);
        state.result = null; draw(field);
      } else if (share && SHARE_FIELDS.some(function (f) { return f.id === share; })) {
        state.sharing[share] = el.value; state.result = null; draw('share-' + share);
      }
    }
    var controller = { destroy: function () { if (disposed) return; disposed = true; container.removeEventListener('click', onClick); container.removeEventListener('change', onChange); if (instances) instances.delete(container); } };
    container.addEventListener('click', onClick);
    container.addEventListener('change', onChange);
    if (instances) instances.set(container, controller);
    draw();
    return controller;
  }
  return { version: '3.0.0', ids: IDS.slice(), render: render, checkScreenshot: checkScreenshot, checkSharing: checkSharing, checkIncidentStep: checkIncidentStep, checkIncidentSequence: checkIncidentSequence,
    screenshotFields: FIELDS, sharingFields: SHARE_FIELDS, incidentSteps: INCIDENT_STEPS };
});
