'use strict';

let searchQuery = '';
let clientTab = 'sessions';

const TYPE_OPTIONS = ['全身訓練', '上肢訓練', '下肢訓練', '核心訓練', '有氧', 'HIIT', '伸展放鬆', '其他'];

function routeParts() {
  return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
}

function currentRoute() {
  const p = routeParts();
  if (!p.length) return { view: 'home' };
  switch (p[0]) {
    case 'clients': return { view: 'clients' };
    case 'settings': return { view: 'settings' };
    case 'client': return p[1] ? { view: 'client', id: p[1] } : { view: 'clients' };
    case 'client-form':
      if (p[1] === 'new') return { view: 'client-form', id: null };
      if (p[1] && p[2] === 'edit') return { view: 'client-form', id: p[1] };
      return { view: 'clients' };
    case 'session':
      if (p[1] === 'new' && p[2]) return { view: 'session-form', clientId: p[2], id: null };
      if (p[1] && p[2] === 'edit') return { view: 'session-form', clientId: null, id: p[1] };
      return { view: 'clients' };
    case 'measurement':
      if (p[1] === 'new' && p[2]) return { view: 'measurement-form', clientId: p[2], id: null };
      if (p[1] && p[2] === 'edit') return { view: 'measurement-form', clientId: null, id: p[1] };
      return { view: 'clients' };
    default: return { view: 'home' };
  }
}

function navigate(path) {
  location.hash = path;
}

function render() {
  const route = currentRoute();
  const app = document.getElementById('app');
  let html = '';

  switch (route.view) {
    case 'clients': html = viewClients(); break;
    case 'client': html = viewClient(route.id); break;
    case 'client-form': html = viewClientForm(route.id); break;
    case 'session-form': html = viewSessionForm(route.clientId, route.id); break;
    case 'measurement-form': html = viewMeasurementForm(route.clientId, route.id); break;
    case 'settings': html = viewSettings(); break;
    default: html = viewHome();
  }

  app.innerHTML = html;
  updateShell(route);
  afterRender(route);
  window.scrollTo(0, 0);
}

function updateShell(route) {
  const titles = {
    home: 'FitCoach',
    clients: '學員',
    client: '學員資料',
    'client-form': '學員資料',
    'session-form': '訓練紀錄',
    'measurement-form': '進度追蹤',
    settings: '設定'
  };
  document.getElementById('topbar-title').textContent = titles[route.view] || 'FitCoach';
  document.getElementById('back-btn').classList.toggle('hidden', ['home', 'clients', 'settings'].indexOf(route.view) !== -1);

  document.querySelectorAll('.nav-item').forEach((btn) => {
    const isActive =
      (route.view === 'home' && btn.dataset.nav === 'home') ||
      (route.view === 'clients' && btn.dataset.nav === 'clients') ||
      (['client', 'client-form', 'session-form', 'measurement-form'].indexOf(route.view) !== -1 && btn.dataset.nav === 'clients') ||
      (route.view === 'settings' && btn.dataset.nav === 'settings');
    btn.classList.toggle('active', isActive);
  });
}

function afterRender(route) {
  if (route.view === 'client' && clientTab === 'progress') {
    const chart = document.getElementById('weight-chart');
    if (chart) {
      const points = measurementsFor(route.id).map((m) => ({ date: m.date, value: m.weight }));
      renderLineChart(chart, points);
    }
  }
}

function statCard(num, label) {
  return '<div class="card stat"><span class="stat-num">' + num + '</span><span class="stat-label">' + label + '</span></div>';
}

function emptyBlock(title, sub) {
  return '<div class="card empty"><span class="big">💤</span><div>' + title + '</div><div class="small muted">' + sub + '</div></div>';
}

function viewHome() {
  const coach = state.settings.coachName || '教練';
  const weekSessions = state.sessions.filter((s) => s.date >= startOfWeekISO()).length;
  const monthSessions = state.sessions.filter((s) => s.date >= startOfMonthISO()).length;
  const followUp = state.clients.filter((c) => {
    const last = lastSessionDate(c.id);
    return !last || last < daysAgoISO(7);
  }).length;
  const recent = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const recentClients = [...state.clients].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 3);

  let html =
    '<section class="card hero">' +
    '<div class="hero-emoji">🎂</div>' +
    '<h1>生日快樂，' + escapeHtml(coach) + '！</h1>' +
    '<p>呢個 App 係送俾你嘅禮物，祝你繼續帶領每個學員進步 💪</p>' +
    '</section>' +
    '<div class="grid-2">' +
    statCard(state.clients.length, '學員總數') +
    statCard(weekSessions, '本週訓練') +
    statCard(monthSessions, '本月訓練') +
    statCard(followUp, '一週未練') +
    '</div>' +
    '<h2 class="section-title">最近訓練</h2>';

  html += recent.length
    ? recent.map(sessionCard).join('')
    : emptyBlock('仲未有訓練紀錄', '由「學員」揀一位學員開始記錄啦');

  html += '<h2 class="section-title">最近新增學員</h2>';
  html += recentClients.length
    ? recentClients.map(clientCard).join('')
    : emptyBlock('未有學員', '去「學員」頁按「＋ 新增學員」開始');

  return html;
}

function sessionCard(s) {
  const c = getClient(s.clientId);
  const exs = (s.exercises || []).filter((e) => e && e.name);
  const openAttr = c ? 'data-action="open-client" data-id="' + c.id + '"' : '';
  return '<div class="card session-card" ' + openAttr + '>' +
    '<div class="row-between">' +
    '<div><span class="chip">' + escapeHtml(s.type || '訓練') + '</span><span class="date">' + fmtDate(s.date) + '</span></div>' +
    (c ? '<span class="client-name small">' + escapeHtml(c.name) + '</span>' : '<span class="muted small">（已刪除學員）</span>') +
    '</div>' +
    (s.duration ? '<div class="muted small" style="margin-top:6px">⏱ ' + s.duration + ' 分鐘</div>' : '') +
    (exs.length ? '<div class="ex-summary">' + exs.slice(0, 3).map((e) => escapeHtml(e.name) + ' ' + (e.sets || '') + '×' + (e.reps || '')).join('、') + (exs.length > 3 ? ' …' : '') + '</div>' : '') +
    '</div>';
}

function clientCard(c) {
  const last = lastSessionDate(c.id);
  const count = sessionsFor(c.id).length;
  const meas = measurementsFor(c.id).length;
  return '<div class="card client-card" data-action="open-client" data-id="' + c.id + '">' +
    '<div class="avatar">' + (c.photo ? '<img src="' + c.photo + '" alt="">' : escapeHtml(initial(c.name))) + '</div>' +
    '<div class="client-info">' +
    '<div class="client-name">' + escapeHtml(c.name) + '</div>' +
    '<div class="client-sub">🎯 ' + escapeHtml(c.goal || '未設定目標') + '</div>' +
    '<div class="client-sub">訓練 ' + count + ' 次 · 測量 ' + meas + ' 次' + (last ? ' · 最近 ' + fmtDateShort(last) : '') + '</div>' +
    '</div>' +
    '<div class="chevron">›</div>' +
    '</div>';
}

function viewClients() {
  const filtered = state.clients.filter((c) =>
    !searchQuery ||
    (c.name || '').toLowerCase().indexOf(searchQuery.toLowerCase()) !== -1 ||
    (c.phone || '').indexOf(searchQuery) !== -1
  );
  const sorted = [...filtered].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return '<div class="row-between" style="margin-bottom:12px">' +
    '<h1 class="h-card" style="font-size:22px">學員</h1>' +
    '<button class="btn btn-primary small-btn" data-action="client-new">＋ 新增學員</button>' +
    '</div>' +
    '<div class="field" style="margin-bottom:14px">' +
    '<input id="search-input" type="search" placeholder="🔍 搜尋學員名或電話" value="' + escapeHtml(searchQuery) + '">' +
    '</div>' +
    '<div id="client-list">' +
    (sorted.length ? sorted.map(clientCard).join('') : emptyBlock('搵唔到學員', searchQuery ? '試吓另一個關鍵字' : '按「＋ 新增學員」開始')) +
    '</div>';
}

function viewClient(id) {
  const c = getClient(id);
  if (!c) return '<div class="empty">搵唔到呢位學員</div>';

  const sessions = sessionsFor(id);
  const measurements = measurementsFor(id);
  const last = lastSessionDate(id);
  const stale = last && last < daysAgoISO(7);

  return '<section class="card">' +
    '<div class="profile-head">' +
    '<div class="avatar avatar-lg">' + (c.photo ? '<img src="' + c.photo + '" alt="">' : escapeHtml(initial(c.name))) + '</div>' +
    '<div class="profile-info">' +
    '<h2>' + escapeHtml(c.name) + '</h2>' +
    '<div class="profile-meta">' +
    (c.phone ? '📞 ' + escapeHtml(c.phone) + '<br>' : '') +
    '📅 開始：' + fmtDate(c.startDate) + (stale ? ' <span class="badge-warn">一週未練</span>' : '') +
    '</div>' +
    '<span class="chip goal-badge">🎯 ' + escapeHtml(c.goal || '未設定目標') + '</span>' +
    '</div>' +
    '</div>' +
    (c.notes ? '<div class="notes" style="margin-top:12px">' + escapeHtml(c.notes) + '</div>' : '') +
    '<div class="btn-row">' +
    '<button class="btn" data-action="client-edit" data-id="' + c.id + '">✏️ 編輯</button>' +
    '<button class="btn btn-danger" data-action="client-delete" data-id="' + c.id + '">刪除</button>' +
    '</div>' +
    '</section>' +
    '<div class="grid-2">' +
    statCard(sessions.length, '訓練次數') +
    statCard(measurements.length, '測量次數') +
    '</div>' +
    '<div class="tabs">' +
    '<button class="tab ' + (clientTab === 'sessions' ? 'active' : '') + '" data-action="client-tab" data-tab="sessions">訓練紀錄</button>' +
    '<button class="tab ' + (clientTab === 'progress' ? 'active' : '') + '" data-action="client-tab" data-tab="progress">進度追蹤</button>' +
    '</div>' +
    (clientTab === 'sessions' ? clientSessionsTab(id, sessions) : clientProgressTab(id, measurements));
}

function clientSessionsTab(id, sessions) {
  return '<div class="row-between section-title" style="margin-top:2px">' +
    '<span>全部訓練</span>' +
    '<button class="btn btn-primary small-btn" data-action="session-new" data-id="' + id + '">＋ 記錄訓練</button>' +
    '</div>' +
    (sessions.length ? sessions.map(sessionDetailCard).join('') : emptyBlock('未有訓練紀錄', '按「＋ 記錄訓練」開始'));
}

function sessionDetailCard(s) {
  const exs = (s.exercises || []).filter((e) => e && e.name);
  return '<div class="card session-card">' +
    '<div class="row-between">' +
    '<div><span class="chip">' + escapeHtml(s.type || '訓練') + '</span><span class="date">' + fmtDate(s.date) + '</span></div>' +
    '<div class="row-actions">' +
    '<button class="icon-btn" data-action="session-edit" data-id="' + s.id + '" aria-label="編輯">✏️</button>' +
    '<button class="icon-btn" data-action="session-delete" data-id="' + s.id + '" aria-label="刪除">🗑️</button>' +
    '</div>' +
    '</div>' +
    (s.duration ? '<div class="muted small" style="margin-top:6px">⏱ ' + s.duration + ' 分鐘</div>' : '') +
    (exs.length ? '<div class="ex-summary">' + exs.map(exSummaryLine).join('<br>') + '</div>' : '') +
    (s.notes ? '<div class="notes">' + escapeHtml(s.notes) + '</div>' : '') +
    '</div>';
}

function exSummaryLine(e) {
  const parts = [escapeHtml(e.name || '動作')];
  if (e.sets) parts.push(e.sets + ' 組');
  if (e.reps) parts.push(e.reps + ' 次');
  if (e.weight) parts.push(e.weight + ' kg');
  if (e.rpe) parts.push('RPE ' + e.rpe);
  return parts.join(' · ');
}

function clientProgressTab(id, measurements) {
  const hasWeight = measurements.some((m) => m.weight !== '' && m.weight != null);
  return '<div class="row-between section-title" style="margin-top:2px">' +
    '<span>身體數據</span>' +
    '<button class="btn btn-primary small-btn" data-action="measurement-new" data-id="' + id + '">＋ 記錄測量</button>' +
    '</div>' +
    '<div class="card">' +
    '<h3 class="h-card">⚖️ 體重趨勢</h3>' +
    '<div id="weight-chart">' + (hasWeight ? '' : '<div class="empty small">未有體重數據</div>') + '</div>' +
    '</div>' +
    (measurements.length ? measurements.map(measurementCard).join('') : emptyBlock('未有測量紀錄', '按「＋ 記錄測量」開始追蹤進度'));
}

function measurementCard(m) {
  const cells = [];
  if (m.weight !== '' && m.weight != null) cells.push(measureCell('體重', m.weight, 'kg'));
  if (m.bodyFat !== '' && m.bodyFat != null) cells.push(measureCell('體脂', m.bodyFat, '%'));
  if (m.chest !== '' && m.chest != null) cells.push(measureCell('胸圍', m.chest, 'cm'));
  if (m.waist !== '' && m.waist != null) cells.push(measureCell('腰圍', m.waist, 'cm'));
  if (m.hip !== '' && m.hip != null) cells.push(measureCell('臀圍', m.hip, 'cm'));
  if (m.arm !== '' && m.arm != null) cells.push(measureCell('手臂', m.arm, 'cm'));
  if (m.thigh !== '' && m.thigh != null) cells.push(measureCell('大腿', m.thigh, 'cm'));

  return '<div class="card">' +
    '<div class="row-between">' +
    '<span class="date" style="margin-left:0;font-size:14px">📅 ' + fmtDate(m.date) + '</span>' +
    '<div class="row-actions">' +
    '<button class="icon-btn" data-action="measurement-edit" data-id="' + m.id + '" aria-label="編輯">✏️</button>' +
    '<button class="icon-btn" data-action="measurement-delete" data-id="' + m.id + '" aria-label="刪除">🗑️</button>' +
    '</div>' +
    '</div>' +
    (cells.length ? '<div class="measure-grid">' + cells.join('') + '</div>' : '') +
    (m.notes ? '<div class="notes">' + escapeHtml(m.notes) + '</div>' : '') +
    '</div>';
}

function measureCell(label, value, unit) {
  return '<div class="measure-cell"><b>' + value + unit + '</b><span>' + label + '</span></div>';
}

function viewClientForm(id) {
  const c = id ? getClient(id) : null;
  const photo = c && c.photo ? c.photo : '';
  return '<form id="client-form" class="card">' +
    '<input type="hidden" id="client-id" value="' + (c ? c.id : '') + '">' +
    '<input type="hidden" id="client-photo-data" value="' + photo + '">' +
    '<h2 class="h-card">' + (c ? '編輯學員' : '新增學員') + '</h2>' +
    '<div class="field">' +
    '<div class="row-between">' +
    '<div class="avatar avatar-lg" id="photo-preview">' + (photo ? '<img src="' + photo + '" alt="">' : '📷') + '</div>' +
    '<div class="btn-row" style="margin-top:0;flex:1;justify-content:flex-end">' +
    '<button type="button" class="btn small-btn" data-action="photo-upload">📷 相片</button>' +
    '<button type="button" class="btn btn-ghost small-btn" data-action="photo-remove">移除</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<input type="file" id="client-photo-input" accept="image/*" class="hidden">' +
    '<div class="field"><label>姓名 *</label><input id="c-name" type="text" value="' + escapeHtml(c ? c.name : '') + '" placeholder="例如：小明" required></div>' +
    '<div class="field"><label>電話</label><input id="c-phone" type="tel" value="' + escapeHtml(c ? (c.phone || '') : '') + '" placeholder="電話號碼"></div>' +
    '<div class="field"><label>訓練目標</label><input id="c-goal" type="text" value="' + escapeHtml(c ? (c.goal || '') : '') + '" placeholder="例如：減脂 5kg / 增肌 / 跑半馬"></div>' +
    '<div class="field"><label>開始日期</label><input id="c-start" type="date" value="' + (c && c.startDate ? c.startDate : todayISO()) + '"></div>' +
    '<div class="field"><label>備註</label><textarea id="c-notes" placeholder="身體狀況、注意事項…">' + escapeHtml(c ? (c.notes || '') : '') + '</textarea></div>' +
    '<button type="submit" class="btn btn-primary btn-block">💾 儲存學員</button>' +
    '</form>';
}

function exRow(e) {
  e = e || {};
  return '<div class="ex-row">' +
    '<div class="ex-main">' +
    '<input class="ex-name" type="text" placeholder="動作（例：深蹲）" value="' + escapeHtml(e.name || '') + '">' +
    '<button type="button" class="icon-btn" data-action="ex-remove" aria-label="刪除動作">✕</button>' +
    '</div>' +
    '<div class="ex-metrics">' +
    '<label>組數<input class="ex-sets" type="number" min="0" placeholder="3" value="' + (e.sets || '') + '"></label>' +
    '<label>次數<input class="ex-reps" type="number" min="0" placeholder="10" value="' + (e.reps || '') + '"></label>' +
    '<label>重量 kg<input class="ex-weight" type="number" min="0" step="0.5" placeholder="—" value="' + (e.weight || '') + '"></label>' +
    '<label>RPE<input class="ex-rpe" type="number" min="1" max="10" placeholder="—" value="' + (e.rpe || '') + '"></label>' +
    '</div>' +
    '</div>';
}

function viewSessionForm(clientId, sessionId) {
  const editing = sessionId ? getSession(sessionId) : null;
  const cid = editing ? editing.clientId : clientId;
  const client = getClient(cid);
  if (!client) return '<div class="empty">搵唔到學員</div>';

  const s = editing || { date: todayISO(), type: '全身訓練', duration: 60, exercises: [{ name: '', sets: 3, reps: 10, weight: '', rpe: '' }], notes: '' };
  const rows = (s.exercises && s.exercises.length ? s.exercises : [{ name: '', sets: 3, reps: 10, weight: '', rpe: '' }]).map(exRow).join('');

  return '<form id="session-form" class="card">' +
    '<input type="hidden" id="session-id" value="' + (editing ? editing.id : '') + '">' +
    '<input type="hidden" id="session-client-id" value="' + client.id + '">' +
    '<h2 class="h-card">' + (editing ? '編輯訓練' : '記錄訓練') + ' — ' + escapeHtml(client.name) + '</h2>' +
    '<div class="form-row">' +
    '<div class="field"><label>日期</label><input type="date" id="session-date" value="' + (s.date || todayISO()) + '" required></div>' +
    '<div class="field"><label>訓練類型</label><select id="session-type">' + TYPE_OPTIONS.map((t) => '<option' + (t === s.type ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
    '</div>' +
    '<div class="field"><label>時長（分鐘）</label><input type="number" id="session-duration" min="1" value="' + (s.duration || '') + '" placeholder="60"></div>' +
    '<div class="field"><label>動作紀錄</label><div id="exercise-rows">' + rows + '</div>' +
    '<button type="button" class="add-ex" data-action="ex-add">＋ 加動作</button>' +
    '</div>' +
    '<div class="field"><label>備註（例如：狀態、進步位）</label><textarea id="session-notes" placeholder="今日狀態唔錯，深蹲加重咗 5kg…">' + escapeHtml(s.notes || '') + '</textarea></div>' +
    '<button type="submit" class="btn btn-primary btn-block">💾 儲存訓練</button>' +
    '</form>';
}

function viewMeasurementForm(clientId, measurementId) {
  const editing = measurementId ? getMeasurement(measurementId) : null;
  const cid = editing ? editing.clientId : clientId;
  const client = getClient(cid);
  if (!client) return '<div class="empty">搵唔到學員</div>';

  const m = editing || { date: todayISO(), weight: '', bodyFat: '', chest: '', waist: '', hip: '', arm: '', thigh: '', notes: '' };
  const numField = (key, label, placeholder) =>
    '<div class="field"><label>' + label + '</label><input type="number" id="' + key + '" step="0.1" min="0" value="' + (m[key] == null ? '' : m[key]) + '" placeholder="' + placeholder + '"></div>';

  return '<form id="measurement-form" class="card">' +
    '<input type="hidden" id="measurement-id" value="' + (editing ? editing.id : '') + '">' +
    '<input type="hidden" id="measurement-client-id" value="' + client.id + '">' +
    '<h2 class="h-card">' + (editing ? '編輯測量' : '記錄測量') + ' — ' + escapeHtml(client.name) + '</h2>' +
    '<div class="field"><label>日期</label><input type="date" id="measurement-date" value="' + (m.date || todayISO()) + '" required></div>' +
    '<div class="form-row">' + numField('m-weight', '體重 kg', '70') + numField('m-bodyfat', '體脂 %', '18') + '</div>' +
    '<div class="form-row">' + numField('m-chest', '胸圍 cm', '95') + numField('m-waist', '腰圍 cm', '80') + '</div>' +
    '<div class="form-row">' + numField('m-hip', '臀圍 cm', '95') + numField('m-arm', '手臂 cm', '32') + '</div>' +
    '<div class="form-row">' + numField('m-thigh', '大腿 cm', '55') + '<div class="field"></div>' + '</div>' +
    '<div class="field"><label>備註</label><textarea id="m-notes" placeholder="體重、狀態等補充">' + escapeHtml(m.notes || '') + '</textarea></div>' +
    '<button type="submit" class="btn btn-primary btn-block">💾 儲存測量</button>' +
    '</form>';
}

function viewSettings() {
  return '<section class="card">' +
    '<h2 class="h-card">🎂 生日禮物</h2>' +
    '<p class="muted">呢個 App 係送俾你嘅生日禮物，祝你日日都咁有活力，帶住每個學員繼續進步！</p>' +
    '</section>' +
    '<form id="settings-form" class="card">' +
    '<h2 class="h-card">教練稱呼</h2>' +
    '<div class="field"><input id="setting-coach" type="text" value="' + escapeHtml(state.settings.coachName || '教練') + '" placeholder="例如：陳 Sir"></div>' +
    '<button type="submit" class="btn btn-primary btn-block">儲存</button>' +
    '</form>' +
    '<section class="card">' +
    '<h2 class="h-card">資料備份</h2>' +
    '<p class="muted">所有資料只儲存喺呢部電話，唔會上傳去任何伺服器。建議定期匯出備份。</p>' +
    '<div class="btn-row">' +
    '<button class="btn" data-action="export">📤 匯出備份</button>' +
    '<button class="btn" data-action="import">📥 匯入備份</button>' +
    '</div>' +
    '<input type="file" id="import-file" accept="application/json" class="hidden">' +
    '</section>' +
    '<section class="card">' +
    '<h2 class="h-card">安裝喺主畫面</h2>' +
    '<ol class="ol-steps">' +
    '<li>用 iPhone Safari 打開呢個 App 嘅網址</li>' +
    '<li>按底部「分享」按鈕</li>' +
    '<li>揀「加入主畫面」→「新增」</li>' +
    '<li>之後主畫面會出現 FitCoach，可以離線用</li>' +
    '</ol>' +
    '</section>' +
    '<section class="card">' +
    '<h2 class="h-card">危險區</h2>' +
    '<button class="btn btn-danger btn-block" data-action="clear-data">刪除全部資料</button>' +
    '</section>' +
    '<p class="version muted">FitCoach v1.0.0 · 生日禮物 💚</p>';
}

function num(v) {
  const n = parseFloat(v);
  return isNaN(n) ? '' : n;
}

function submitClient() {
  const id = document.getElementById('client-id').value;
  const name = document.getElementById('c-name').value.trim();
  if (!name) {
    toast('請輸入姓名', 'error');
    return;
  }
  const data = {
    name: name,
    phone: document.getElementById('c-phone').value.trim(),
    goal: document.getElementById('c-goal').value.trim(),
    startDate: document.getElementById('c-start').value || todayISO(),
    notes: document.getElementById('c-notes').value.trim(),
    photo: document.getElementById('client-photo-data').value || ''
  };
  let cid = id;
  if (id) {
    updateClient(id, data);
    toast('已儲存 ✅');
  } else {
    cid = addClient(data).id;
    toast('已新增學員 ✅');
  }
  navigate('#/client/' + cid);
}

function submitSession() {
  const id = document.getElementById('session-id').value;
  const clientId = document.getElementById('session-client-id').value;
  const date = document.getElementById('session-date').value;
  if (!date) {
    toast('請揀日期', 'error');
    return;
  }
  const exercises = Array.prototype.map.call(document.querySelectorAll('#exercise-rows .ex-row'), (row) => ({
    name: row.querySelector('.ex-name').value.trim(),
    sets: num(row.querySelector('.ex-sets').value),
    reps: num(row.querySelector('.ex-reps').value),
    weight: num(row.querySelector('.ex-weight').value),
    rpe: num(row.querySelector('.ex-rpe').value)
  })).filter((ex) => ex.name);

  const data = {
    clientId: clientId,
    date: date,
    type: document.getElementById('session-type').value,
    duration: num(document.getElementById('session-duration').value),
    exercises: exercises,
    notes: document.getElementById('session-notes').value.trim()
  };

  if (id) {
    updateSession(id, data);
    toast('已儲存 ✅');
  } else {
    addSession(data);
    toast('已記錄訓練 💪');
  }
  navigate('#/client/' + clientId);
}

function submitMeasurement() {
  const id = document.getElementById('measurement-id').value;
  const clientId = document.getElementById('measurement-client-id').value;
  const date = document.getElementById('measurement-date').value;
  if (!date) {
    toast('請揀日期', 'error');
    return;
  }
  const data = {
    clientId: clientId,
    date: date,
    weight: num(document.getElementById('m-weight').value),
    bodyFat: num(document.getElementById('m-bodyfat').value),
    chest: num(document.getElementById('m-chest').value),
    waist: num(document.getElementById('m-waist').value),
    hip: num(document.getElementById('m-hip').value),
    arm: num(document.getElementById('m-arm').value),
    thigh: num(document.getElementById('m-thigh').value),
    notes: document.getElementById('m-notes').value.trim()
  };

  if (id) {
    updateMeasurement(id, data);
    toast('已儲存 ✅');
  } else {
    addMeasurement(data);
    toast('已記錄測量 📏');
  }
  navigate('#/client/' + clientId);
}

function submitSettings() {
  state.settings.coachName = document.getElementById('setting-coach').value.trim() || '教練';
  saveState();
  toast('已儲存 ✅');
  render();
}

function onSubmit(e) {
  e.preventDefault();
  const id = e.target.id;
  if (id === 'client-form') submitClient();
  else if (id === 'session-form') submitSession();
  else if (id === 'measurement-form') submitMeasurement();
  else if (id === 'settings-form') submitSettings();
}

function onClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;

  switch (action) {
    case 'open-client':
      navigate('#/client/' + id);
      break;
    case 'client-new':
      navigate('#/client-form/new');
      break;
    case 'client-edit':
      navigate('#/client-form/' + id + '/edit');
      break;
    case 'client-delete': {
      const c = getClient(id);
      if (c && confirm('確定刪除「' + c.name + '」？佢所有訓練同測量紀錄都會一併刪除。')) {
        deleteClient(id);
        toast('已刪除學員');
        navigate('#/clients');
      }
      break;
    }
    case 'client-tab':
      clientTab = btn.dataset.tab;
      render();
      break;
    case 'session-new':
      navigate('#/session/new/' + id);
      break;
    case 'session-edit':
      navigate('#/session/' + id + '/edit');
      break;
    case 'session-delete':
      if (confirm('確定刪除呢次訓練？')) {
        deleteSession(id);
        toast('已刪除');
        render();
      }
      break;
    case 'measurement-new':
      navigate('#/measurement/new/' + id);
      break;
    case 'measurement-edit':
      navigate('#/measurement/' + id + '/edit');
      break;
    case 'measurement-delete':
      if (confirm('確定刪除呢次測量？')) {
        deleteMeasurement(id);
        toast('已刪除');
        render();
      }
      break;
    case 'ex-add':
      addExerciseRow();
      break;
    case 'ex-remove':
      removeExerciseRow(btn);
      break;
    case 'photo-upload':
      document.getElementById('client-photo-input').click();
      break;
    case 'photo-remove':
      clearPhoto();
      break;
    case 'export':
      exportData();
      break;
    case 'import':
      document.getElementById('import-file').click();
      break;
    case 'clear-data':
      clearAllData();
      break;
  }
}

function addExerciseRow() {
  const wrap = document.getElementById('exercise-rows');
  if (wrap) wrap.insertAdjacentHTML('beforeend', exRow());
}

function removeExerciseRow(btn) {
  const row = btn.closest('.ex-row');
  if (!row) return;
  const wrap = document.getElementById('exercise-rows');
  if (wrap && wrap.querySelectorAll('.ex-row').length > 1) {
    row.remove();
  } else {
    row.querySelectorAll('input').forEach((i) => { i.value = ''; });
  }
}

function clearPhoto() {
  document.getElementById('client-photo-data').value = '';
  updatePhotoPreview('');
}

function updatePhotoPreview(dataUrl) {
  const p = document.getElementById('photo-preview');
  if (!p) return;
  p.innerHTML = dataUrl ? '<img src="' + dataUrl + '" alt="">' : '📷';
}

function readPhotoFile(file, callback) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const max = 480;
    let w = img.width;
    let h = img.height;
    if (w > max || h > max) {
      const ratio = Math.min(max / w, max / h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    callback(canvas.toDataURL('image/jpeg', 0.75));
    URL.revokeObjectURL(url);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    callback(null);
  };
  img.src = url;
}

function onChange(e) {
  const t = e.target;
  if (t.id === 'client-photo-input' && t.files && t.files[0]) {
    readPhotoFile(t.files[0], (dataUrl) => {
      if (dataUrl) {
        document.getElementById('client-photo-data').value = dataUrl;
        updatePhotoPreview(dataUrl);
      } else {
        toast('讀唔到相片', 'error');
      }
      t.value = '';
    });
  }
  if (t.id === 'import-file' && t.files && t.files[0]) {
    importData(t.files[0]);
    t.value = '';
  }
}

function onInput(e) {
  const t = e.target;
  if (t.id !== 'search-input') return;
  searchQuery = t.value.trim();
  const list = document.getElementById('client-list');
  if (!list) return;
  const filtered = state.clients.filter((c) =>
    !searchQuery ||
    (c.name || '').toLowerCase().indexOf(searchQuery.toLowerCase()) !== -1 ||
    (c.phone || '').indexOf(searchQuery) !== -1
  );
  const sorted = [...filtered].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  list.innerHTML = sorted.length ? sorted.map(clientCard).join('') : emptyBlock('搵唔到學員', '試吓另一個關鍵字');
}

function clearAllData() {
  if (confirm('確定刪除全部資料（所有學員、訓練、測量）？呢個動作無法復原。')) {
    localStorage.removeItem(STORE_KEY);
    state = loadState();
    toast('已刪除全部資料');
    navigate('#/');
  }
}

function toast(message, type) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.className = 'toast' + (type === 'error' ? ' error' : '');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.classList.add('hidden'); }, 2200);
}

function maybeShowInstallBanner() {
  const banner = document.getElementById('install-banner');
  if (!banner) return;
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (standalone || !isIOS) return;
  if (sessionStorage.getItem('fitcoach-install-closed')) return;
  banner.classList.remove('hidden');
}

function showBirthdayOverlay() {
  if (localStorage.getItem('fitcoach-birthday-shown')) return;
  const overlay = document.getElementById('birthday-overlay');
  if (overlay) overlay.classList.remove('hidden');
}

function init() {
  render();
  window.addEventListener('hashchange', render);
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);
  document.addEventListener('submit', onSubmit);

  document.getElementById('back-btn').addEventListener('click', () => {
    if (history.length > 1) history.back();
    else navigate('#/');
  });
  document.getElementById('install-close').addEventListener('click', () => {
    sessionStorage.setItem('fitcoach-install-closed', '1');
    document.getElementById('install-banner').classList.add('hidden');
  });
  document.getElementById('birthday-start').addEventListener('click', () => {
    localStorage.setItem('fitcoach-birthday-shown', '1');
    document.getElementById('birthday-overlay').classList.add('hidden');
  });
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigate('#/' + btn.dataset.nav));
  });

  maybeShowInstallBanner();
  showBirthdayOverlay();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
}

document.addEventListener('DOMContentLoaded', init);
