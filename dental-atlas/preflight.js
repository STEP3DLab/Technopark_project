(() => {
  'use strict';

  const parts = [
    { id: 'enamel', name: 'Эмаль', detail: 'Колпачок коронки' },
    { id: 'dentin', name: 'Дентин', detail: 'Основание с каналами' }
  ];
  const dimensions = {
    22: { gap: '0,14', inlet: '2,04', vent: '0,92', edge: 'одним вырезом' },
    60: { gap: '0,25', inlet: '4,20', vent: '2,00', edge: 'двумя вырезами' }
  };
  const checks = [
    { id: 'seat', title: 'Посадка', note: 'Сухой колпачок доходит до упора от руки.' },
    { id: 'flow', title: 'Проходимость', note: 'При промывке жидкость выходит через оба мезиальных отверстия.' },
    { id: 'wax', title: 'Заливка', note: 'При заливке коронкой вниз воск появляется у обоих выходов.' }
  ];
  const downloadIcon = '<svg class="pf-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v11m-4-4 4 4 4-4M5 15v4h14v-4"/></svg>';
  const sizeOf = value => Number(value) === 60 ? 60 : 22;
  const keyOf = size => 'dental-atlas:FDI36:print-trial:v1:' + size;
  const session = new Map();

  function readTrial(size) {
    try {
      const stored = localStorage.getItem(keyOf(size));
      if (stored) return JSON.parse(stored) || {};
    } catch { /* Use the current session when browser storage is unavailable. */ }
    return session.get(size) || {};
  }

  function writeTrial(size, marks) {
    const copy = { ...marks };
    session.set(size, copy);
    try { localStorage.setItem(keyOf(size), JSON.stringify(copy)); } catch { /* Keep marks in memory. */ }
  }

  function modelCard(part) {
    const formats = ['stl', '3mf'].map(format => `
      <a data-pf-file="${part.id}" data-format="${format}" class="pf-format" download>
        ${downloadIcon}<span>${format.toUpperCase()}</span>
      </a>`).join('');
    return `<div class="pf-model pf-model-${part.id}">
      <img class="pf-model-image" data-pf-view="${part.id}" width="800" height="400" alt="${part.name} в заданной ориентации над платформой.">
      <div class="pf-model-info">
        <div class="pf-model-name"><h3>${part.name}</h3><span>${part.detail}</span></div>
        <div class="pf-formats">${formats}</div>
      </div>
    </div>`;
  }

  function mount(container, options = {}) {
    const root = document.createElement('section');
    root.className = 'pf';
    root.innerHTML = `
      <header class="pf-heading">
        <div class="pf-title"><h1>Подготовка к первой печати</h1><span class="pf-size"></span></div>
        <a class="pf-kit" download>${downloadIcon} Скачать STL и пробники <small>ZIP</small></a>
      </header>
      <div class="pf-box pf-prep">
        <h2>Детали для слайсера</h2>
        <p>Импортируйте каждую деталь отдельно, в миллиметрах при масштабе 100%. Наклон уже задан в файлах.</p>
        <div class="pf-models">${parts.map(modelCard).join('')}</div>
        <p class="pf-slicer-note"><strong>Перед нарезкой</strong> выберите профиль принтера и смолы. Проверьте подъём на 5 мм над платформой и добавьте поддержки. Оставьте посадочную кромку и отверстия свободными от точек контакта.</p>
        <div data-pf-layers></div>
      </div>
      <div class="pf-bench">
        <section class="pf-box pf-coupon">
          <h2>Проба на двух планках</h2>
          <p>Напечатайте каждую планку той же смолой и с теми же настройками, что и соответствующую деталь зуба.</p>
          <img class="pf-coupon-image" src="./print/calibration/FDI36_coupon_preview.webp" width="1222" height="433" alt="Две пробные планки. Гнёзда в светлой детали, штифт и четыре отверстия в янтарной.">
          <div class="pf-coupons">
            <a href="./print/calibration/FDI36_test_enamel.stl" download aria-label="Скачать планку с гнёздами для эмали в формате STL"><span>Эмаль · гнёзда</span><small>STL</small>${downloadIcon}</a>
            <a href="./print/calibration/FDI36_test_dentin.stl" download aria-label="Скачать планку со штифтом и отверстиями для дентина в формате STL"><span>Дентин · штифт и отверстия</span><small>STL</small>${downloadIcon}</a>
          </div>
          <p class="pf-coupon-note"></p>
        </section>
        <section class="pf-box pf-trial">
          <div class="pf-trial-heading"><h2>Проверка отпечатка</h2><output class="pf-counter" aria-live="polite"></output></div>
          <p>Запишите результат проверки самого зуба. Отметки сохраняются в этом браузере отдельно для каждого размера.</p>
          <div class="pf-observations">${checks.map(check => `
            <label class="pf-observation">
              <span><strong>${check.title}</strong><small>${check.note}</small></span>
              <select data-pf-check="${check.id}" aria-label="Результат проверки: ${check.title.toLowerCase()}">
                <option value="">Не проверено</option><option value="pass">Пройдено</option><option value="adjust">Доработать</option>
              </select>
            </label>`).join('')}</div>
          <div class="pf-nominals">Номинальные размеры зуба</div>
          <dl class="pf-specs" aria-label="Номинальные размеры цифровой модели">
            <div><dt>Зазор на сторону</dt><dd data-nominal="gap"></dd></div>
            <div><dt>Вход воска</dt><dd data-nominal="inlet"></dd></div>
            <div><dt>Выходы воздуха</dt><dd data-nominal="vent"></dd></div>
          </dl>
        </section>
      </div>`;
    container.replaceChildren(root);
    const $ = selector => root.querySelector(selector);
    const inputs = [...root.querySelectorAll('[data-pf-check]')];
    const links = [...root.querySelectorAll('[data-pf-file]')];
    let size = sizeOf(options.size);
    let marks = {};
    const layers = window.DentalPrepLayers?.mount($('[data-pf-layers]'), { size });

    function drawMarks() {
      let count = 0;
      for (const input of inputs) {
        const value = marks[input.dataset.pfCheck];
        input.value = value === 'pass' || value === 'adjust' ? value : '';
        input.dataset.status = input.value;
        if (input.value) count++;
      }
      $('.pf-counter').textContent = `${count} из ${checks.length}`;
    }

    function setSize(next) {
      const previous = size;
      size = sizeOf(next);
      if (size !== previous) layers?.setSize(size);
      const data = dimensions[size];
      $('.pf-size').textContent = size + ' мм';
      const kit = $('.pf-kit');
      kit.download = `FDI36_${size}mm_first_print.zip`;
      kit.href = './print/prep/' + kit.download;
      kit.setAttribute('aria-label', `Скачать набор для первой печати, ${size} мм. ZIP с деталями STL, пробными планками и инструкцией`);
      for (const preview of root.querySelectorAll('[data-pf-view]')) {
        preview.src = `./print/prep/FDI36_${size}mm_${preview.dataset.pfView}_view.webp`;
      }
      for (const link of links) {
        const id = link.dataset.pfFile;
        const part = parts.find(item => item.id === id);
        const format = link.dataset.format;
        const filename = `FDI36_${size}mm_${id}_oriented.${format}`;
        link.href = './print/prep/' + filename;
        link.download = filename;
        link.setAttribute('aria-label', `Скачать деталь «${part.name}», ${size} мм, в формате ${format.toUpperCase()}`);
      }
      $('.pf-coupon-note').textContent = `Для ${size} мм используйте край с ${data.edge}. После промывки, сушки и отверждения по инструкции к смоле примерьте штифт к гнезду без усилия. Проверьте проход жидкости через оба коротких отверстия на этом краю.`;
      $('[data-nominal="gap"]').textContent = data.gap + ' мм';
      $('[data-nominal="inlet"]').textContent = 'Ø ' + data.inlet + ' мм';
      $('[data-nominal="vent"]').textContent = '2 × Ø ' + data.vent + ' мм';
      marks = readTrial(size);
      drawMarks();
    }

    function onChange(event) {
      const input = event.target;
      if (!inputs.includes(input)) return;
      marks = { ...readTrial(size), [input.dataset.pfCheck]: input.value };
      writeTrial(size, marks);
      drawMarks();
    }
    root.addEventListener('change', onChange);
    setSize(size);
    return {
      setSize,
      destroy() {
        layers?.destroy();
        root.removeEventListener('change', onChange);
        root.remove();
      }
    };
  }

  window.DentalPreflight = Object.freeze({ mount });
})();
