'use strict';

const STORE_KEY = 'fitcoach-data-v1';

function defaultState() {
  return {
    settings: { coachName: '教練' },
    clients: [],
    sessions: [],
    measurements: []
  };
}

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return normalize(parsed);
  } catch (err) {
    console.warn('載入資料失敗', err);
    return defaultState();
  }
}

function normalize(raw) {
  const base = defaultState();
  return {
    settings: Object.assign({}, base.settings, raw && raw.settings ? raw.settings : {}),
    clients: (Array.isArray(raw && raw.clients) ? raw.clients : []).map((item) => {
      const id = item && item.id ? item.id : uid();
      return Object.assign({}, item, { id });
    }),
    sessions: (Array.isArray(raw && raw.sessions) ? raw.sessions : []).map((item) => {
      const id = item && item.id ? item.id : uid();
      return Object.assign({}, item, { id });
    }),
    measurements: (Array.isArray(raw && raw.measurements) ? raw.measurements : []).map((item) => {
      const id = item && item.id ? item.id : uid();
      return Object.assign({}, item, { id });
    })
  };
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    toast('儲存失敗：可能儲存空間已滿', 'error');
  }
}

function uid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function getClient(id) { return state.clients.find((c) => c.id === id); }
function getSession(id) { return state.sessions.find((s) => s.id === id); }
function getMeasurement(id) { return state.measurements.find((m) => m.id === id); }

function sessionsFor(clientId) {
  return state.sessions.filter((s) => s.clientId === clientId).sort((a, b) => b.date.localeCompare(a.date));
}

function measurementsFor(clientId) {
  return state.measurements.filter((m) => m.clientId === clientId).sort((a, b) => a.date.localeCompare(b.date));
}

function lastSessionDate(clientId) {
  const list = sessionsFor(clientId);
  return list.length ? list[0].date : null;
}

function addClient(data) {
  const client = Object.assign({ id: uid(), createdAt: todayISO() }, data);
  state.clients.push(client);
  saveState();
  return client;
}

function updateClient(id, data) {
  const client = getClient(id);
  if (client) {
    Object.assign(client, data);
    saveState();
  }
  return client;
}

function deleteClient(id) {
  state.clients = state.clients.filter((c) => c.id !== id);
  state.sessions = state.sessions.filter((s) => s.clientId !== id);
  state.measurements = state.measurements.filter((m) => m.clientId !== id);
  saveState();
}

function addSession(data) {
  const session = Object.assign({ id: uid() }, data);
  state.sessions.push(session);
  saveState();
  return session;
}

function updateSession(id, data) {
  const session = getSession(id);
  if (session) {
    Object.assign(session, data);
    saveState();
  }
  return session;
}

function deleteSession(id) {
  state.sessions = state.sessions.filter((s) => s.id !== id);
  saveState();
}

function addMeasurement(data) {
  const measurement = Object.assign({ id: uid() }, data);
  state.measurements.push(measurement);
  saveState();
  return measurement;
}

function updateMeasurement(id, data) {
  const measurement = getMeasurement(id);
  if (measurement) {
    Object.assign(measurement, data);
    saveState();
  }
  return measurement;
}

function deleteMeasurement(id) {
  state.measurements = state.measurements.filter((m) => m.id !== id);
  saveState();
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fitcoach-backup-' + todayISO() + '.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('已匯出備份 📤');
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed || !Array.isArray(parsed.clients)) throw new Error('bad format');
      if (!confirm('匯入會取代目前嘅全部資料，確定繼續？')) return;
      state = normalize(parsed);
      saveState();
      toast('匯入成功 ✅');
      render();
    } catch (err) {
      toast('匯入失敗：檔案格式唔啱', 'error');
    }
  };
  reader.readAsText(file);
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initial(name) {
  const s = String(name || '?').trim();
  return s ? s.charAt(0) : '?';
}

function pad2(n) { return String(n).padStart(2, '0'); }

function isoOf(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function todayISO() { return isoOf(new Date()); }

function startOfWeekISO() {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return isoOf(d);
}

function startOfMonthISO() {
  const d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-01';
}

function daysAgoISO(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoOf(d);
}

function fmtDate(iso) {
  if (!iso) return '';
  const parts = String(iso).split('-').map(Number);
  return parts[0] + '年' + parts[1] + '月' + parts[2] + '日';
}

function fmtDateShort(iso) {
  if (!iso) return '';
  const parts = String(iso).split('-').map(Number);
  return parts[1] + '月' + parts[2] + '日';
}
