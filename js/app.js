// ============================================================
// Core app shell: navigation, shared state, data loading, toasts
// ============================================================

const TABS = [
  { id: 'view-timeline', label: 'Timeline', icon: '🗓️' },
  { id: 'view-log', label: 'Log incident', icon: '➕' },
  { id: 'view-contacts', label: 'Contacts', icon: '📇' },
  { id: 'view-report', label: 'Reports', icon: '📊' }
];

const App = {
  incidents: [],
  loaded: false,
  listeners: [],

  onIncidentsLoaded(fn) { this.listeners.push(fn); },

  async loadIncidents({ silent } = {}) {
    try {
      const rows = await Supa.select('incidents', '*&order=datetime.desc&limit=2000');
      this.incidents = rows;
      this.loaded = true;
      document.getElementById('last-updated').textContent =
        `${rows.length} incidents logged · refreshed ${new Date().toLocaleString('en-GB')}`;
      this.listeners.forEach((fn) => fn(rows));
    } catch (err) {
      if (!silent) {
        document.getElementById('loading').style.display = 'none';
        const errEl = document.getElementById('error-msg');
        errEl.style.display = 'block';
        errEl.textContent = `Failed to load incidents: ${err.message}`;
      }
      console.error(err);
    }
  }
};

// ---------- helpers used across modules ----------
function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function sevKey(s) {
  const v = (s || 'low').toString().trim().toLowerCase();
  return ['critical', 'high', 'medium', 'low'].includes(v) ? v : 'low';
}

function fmtDateTime(dt) {
  if (!dt) return '—';
  const cleaned = dt.length === 10 ? dt + 'T00:00' : dt.replace(' ', 'T');
  const d = new Date(cleaned);
  if (isNaN(d)) return dt;
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function fmtDateOnly(dt) {
  if (!dt) return '—';
  const cleaned = dt.length === 10 ? dt + 'T00:00' : dt.replace(' ', 'T');
  const d = new Date(cleaned);
  if (isNaN(d)) return dt;
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}

function toast(message, type = 'success') {
  const wrap = document.getElementById('toast-wrap');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

// ---------- navigation ----------
function renderNav() {
  const desktop = document.getElementById('tabs-desktop-inner');
  const mobile = document.getElementById('tabs-mobile');
  desktop.innerHTML = '';
  mobile.innerHTML = '';

  TABS.forEach((tab) => {
    const d = document.createElement('button');
    d.className = 'tab-btn';
    d.dataset.tab = tab.id;
    d.innerHTML = `<span class="tab-icon">${tab.icon}</span> ${tab.label}`;
    d.addEventListener('click', () => showView(tab.id));
    desktop.appendChild(d);

    const m = document.createElement('button');
    m.className = 'tab-btn';
    m.dataset.tab = tab.id;
    m.innerHTML = `<span class="tab-icon">${tab.icon}</span><span>${tab.label}</span>`;
    m.addEventListener('click', () => showView(tab.id));
    mobile.appendChild(m);
  });
}

function showView(id) {
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === id));
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === id));
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  document.dispatchEvent(new CustomEvent('view:shown', { detail: { id } }));
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-goto]');
  if (btn) showView(btn.dataset.goto);
});

// ---------- init ----------
document.addEventListener('DOMContentLoaded', () => {
  renderNav();
  showView('view-timeline');
  App.loadIncidents();
});
