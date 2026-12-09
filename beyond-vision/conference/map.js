const zones = [
  'Сверху слева',
  'Сверху по центру',
  'Сверху справа',
  'Посередине слева',
  'В центре',
  'Посередине справа',
  'Снизу слева',
  'Снизу по центру',
  'Снизу справа',
  'Место не определено',
];
const width = 760;
const height = 620;
const maxMarks = 16;
const maxPoints = 64;
const clamp = (x) => Math.max(0, Math.min(1, x));
const round = (x) => Math.round(clamp(x) * 1000) / 1000;

function nearbyZone(points) {
  const middle = points.reduce(([x, y], p) => [x + p[0], y + p[1]], [0, 0]);
  const third = (total) => Math.min(2, Math.floor((total / points.length) * 3));
  return zones[third(middle[1]) * 3 + third(middle[0])];
}
function limitPoints(points) {
  if (points.length <= maxPoints) return points;
  return Array.from(
    { length: maxPoints },
    (_, i) => points[Math.round((i * (points.length - 1)) / (maxPoints - 1))]
  );
}

export function setupMap() {
  const el = (id) => document.getElementById(id);
  const board = el('board');
  const zone = el('zone');
  const marks = [];
  let draft = null;
  let edited = -1;
  let stroke = null;
  let cursor = [0.5, 0.5];
  let showCursor = false;
  for (const value of zones) zone.add(new Option(value, value));

  function shape(tag, attrs, value) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (value !== undefined) node.textContent = value;
    board.append(node);
  }
  function drawMark(mark, index, temporary = false) {
    if (!mark.points.length) return;
    const pairs = mark.points.map(([x, y]) => [x * width, y * height]);
    if (pairs.length > 1) {
      const d = pairs.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
      shape('path', {
        d: d + (temporary ? '' : ' Z'),
        class: 'on-board',
        'fill-opacity': '.12',
        'stroke-width': 3,
        'stroke-linejoin': 'round',
      });
    }
    const cx = Math.max(17, Math.min(width - 17, pairs[0][0]));
    const cy = Math.max(17, Math.min(height - 17, pairs[0][1]));
    shape('circle', { cx, cy, r: 16, class: 'on-board' });
    shape(
      'text',
      {
        x: cx,
        y: cy + 1,
        class: 'mark-number',
        'font-size': 20,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
      },
      String(index + 1)
    );
  }
  function paint() {
    board.replaceChildren();
    marks.forEach((mark, i) => {
      if (!draft || edited !== i) drawMark(mark, i);
    });
    if (draft) drawMark(draft, edited < 0 ? marks.length : edited);
    if (stroke) drawMark(stroke, marks.length, true);
    if (showCursor && !draft) {
      const [x, y] = [cursor[0] * width, cursor[1] * height];
      shape('path', {
        d: `M${x - 12} ${y}h24M${x} ${y - 12}v24`,
        class: 'board-cross',
        'stroke-width': 3,
      });
    }
  }
  function canAdd() {
    if (draft) return false;
    if (marks.length < maxMarks) return true;
    el('map-status').textContent =
      `Можно сохранить до ${maxMarks} отметок. Чтобы добавить другую, удалите одну из имеющихся.`;
    return false;
  }
  function refresh() {
    el('mark-editor').hidden = !draft;
    el('use-zone').disabled = !!draft;
    zone.disabled = !!draft;
    const list = el('mark-list');
    list.replaceChildren();
    marks.forEach((mark, i) => {
      const li = document.createElement('li');
      li.append(`${mark.label || 'Не знаю'} · ${mark.zone}`);
      const edit = document.createElement('button');
      const remove = document.createElement('button');
      for (const [button, label] of [
        [edit, 'Изменить'],
        [remove, 'Удалить'],
      ]) {
        button.type = 'button';
        button.textContent = label;
        button.setAttribute('aria-label', `${label} отметку ${i + 1}`);
        button.disabled = !!draft;
        li.append(button);
      }
      edit.onclick = () => begin({ ...mark }, i);
      remove.onclick = () => {
        marks.splice(i, 1);
        refresh();
        el('map-status').textContent = `Отметка удалена. Осталось ${marks.length}.`;
        zone.focus();
      };
      list.append(li);
    });
    paint();
  }
  function begin(mark, i = -1) {
    draft = mark;
    edited = i;
    el('mark-label').value = mark.label || '';
    el('map-status').textContent = '';
    refresh();
    el('mark-label').focus();
  }
  function finish(mode) {
    if (!draft) return;
    const label = el('mark-label').value.trim();
    if (mode === 'save' && !label) {
      el('map-status').textContent = 'Введите название или выберите «Не знаю».';
      el('mark-label').focus();
      return;
    }
    const returnTo = draft.type === 'zone' ? zone : board;
    if (mode !== 'cancel') {
      const saved = { ...draft, label: mode === 'save' ? label : null };
      if (edited < 0) marks.push(saved);
      else marks[edited] = saved;
    }
    draft = null;
    edited = -1;
    refresh();
    el('map-status').textContent = `Сохранено отметок: ${marks.length}.`;
    returnTo.focus({ preventScroll: true });
  }
  function coords(event) {
    const point = board.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(board.getScreenCTM().inverse());
    return [round(local.x / width), round(local.y / height)];
  }
  board.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0 || stroke || !canAdd()) return;
    showCursor = false;
    stroke = {
      id: event.pointerId,
      start: [event.clientX, event.clientY],
      dragged: false,
      points: [coords(event)],
    };
    board.setPointerCapture(event.pointerId);
    paint();
  };
  function extend(event) {
    const p = coords(event),
      last = stroke.points.at(-1);
    if (Math.hypot(event.clientX - stroke.start[0], event.clientY - stroke.start[1]) > 6)
      stroke.dragged = true;
    if (Math.hypot((p[0] - last[0]) * width, (p[1] - last[1]) * height) > 3) stroke.points.push(p);
    if (stroke.points.length > 512)
      stroke.points = stroke.points.filter((_, i) => i % 2 === 0 || i === stroke.points.length - 1);
  }
  board.onpointermove = (event) => {
    if (stroke?.id === event.pointerId) {
      extend(event);
      paint();
    }
  };
  board.onpointerup = (event) => {
    if (stroke?.id !== event.pointerId) return;
    extend(event);
    const isArea = stroke.dragged && stroke.points.length > 2;
    const points = isArea ? limitPoints(stroke.points) : [stroke.points[0]];
    stroke = null;
    begin({ type: isArea ? 'area' : 'point', points, zone: nearbyZone(points) });
  };
  board.onpointercancel = board.onlostpointercapture = () => {
    if (stroke) {
      stroke = null;
      paint();
    }
  };
  board.onkeydown = (event) => {
    if (draft || stroke) return;
    const dirs = {
      ArrowLeft: [-0.025, 0],
      ArrowRight: [0.025, 0],
      ArrowUp: [0, -0.025],
      ArrowDown: [0, 0.025],
    };
    if (dirs[event.key]) {
      event.preventDefault();
      showCursor = true;
      cursor = cursor.map((v, i) => round(v + dirs[event.key][i]));
      paint();
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (canAdd()) begin({ type: 'point', points: [[...cursor]], zone: nearbyZone([cursor]) });
    }
  };
  el('use-zone').onclick = () => {
    if (!canAdd()) return;
    if (!zone.value) {
      el('map-status').textContent = 'Выберите место из списка.';
      zone.focus();
      return;
    }
    begin({ type: 'zone', points: [], zone: zone.value });
    zone.value = '';
  };
  el('save-mark').onclick = () => finish('save');
  el('unknown-mark').onclick = () => finish('unknown');
  el('cancel-mark').onclick = () => finish('cancel');
  el('mark-label').onkeydown = (event) => {
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      finish(event.key === 'Enter' ? 'save' : 'cancel');
    }
  };
  return {
    get dirty() {
      return !!draft || marks.length > 0;
    },
    ready() {
      if (!draft) return true;
      el('map-box').open = true;
      el('map-status').textContent = 'Сохраните начатую отметку или нажмите «Отменить».';
      el('mark-label').focus();
      return false;
    },
    result() {
      if (!marks.length) return { summary: '', geometry: '' };
      return {
        summary: marks.map((m, i) => `${i + 1}. ${m.label || 'Не знаю'} — ${m.zone}`).join('\n'),
        geometry: JSON.stringify({
          version: 1,
          origin: 'top-left',
          units: 'normalized',
          panel_mm: [190, 155],
          marks,
        }),
      };
    },
    reset() {
      marks.length = 0;
      draft = null;
      edited = -1;
      stroke = null;
      cursor = [0.5, 0.5];
      showCursor = false;
      zone.value = '';
      el('mark-label').value = '';
      el('map-status').textContent = '';
      el('map-box').open = false;
      refresh();
    },
  };
}
