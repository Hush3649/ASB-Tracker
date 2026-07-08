// ============================================================
// Timeline tab: stats, filters, table view, vertical timeline view, export
// ============================================================

const Timeline = {
  filtered: [],
  sortCol: 'datetime',
  sortDir: 'desc',
  page: 1,
  pageSize: 50,
  mode: 'timeline' // 'timeline' | 'table'
};

App.onIncidentsLoaded((rows) => {
  document.getElementById('loading').style.display = 'none';
  document.getElementById('timeline-view').style.display = Timeline.mode === 'timeline' ? 'block' : 'none';
  document.getElementById('table-view').style.display = Timeline.mode === 'table' ? 'block' : 'none';

  populateCategoryFilter(rows);
  buildStats(rows);
  applyFilters();
});

function populateCategoryFilter(rows) {
  const sel = document.getElementById('f-category');
  const current = sel.value;
  const cats = [...new Set(rows.map((r) => r.category).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">All categories</option>' + cats.map((c) => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
  sel.value = current;
}

function buildStats(data) {
  const sev = (s) => data.filter((r) => sevKey(r.severity) === s).length;
  const vid = data.filter((r) => (r.evidence || '').toLowerCase().match(/\.(mp4|mov)\b/)).length;
  const photo = data.filter((r) => (r.evidence || '').toLowerCase().match(/\.(jpg|jpeg|png|heic)\b/)).length;
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const last30 = data.filter((r) => {
    const t = Date.parse((r.datetime || '').replace(' ', 'T'));
    return !isNaN(t) && t >= cutoff;
  }).length;

  document.getElementById('s-total').textContent = data.length;
  document.getElementById('s-critical').textContent = sev('critical');
  document.getElementById('s-high').textContent = sev('high');
  document.getElementById('s-medium').textContent = sev('medium');
  document.getElementById('s-low').textContent = sev('low');
  document.getElementById('s-video').textContent = vid;
  document.getElementById('s-photo').textContent = photo;
  document.getElementById('s-30d').textContent = last30;
}

function applyFilters() {
  const search = document.getElementById('f-search').value.toLowerCase();
  const severity = document.getElementById('f-severity').value.toLowerCase();
  const category = document.getElementById('f-category').value.toLowerCase();
  const from = document.getElementById('f-from').value;
  const to = document.getElementById('f-to').value;
  const evidence = document.getElementById('f-evidence').value.toLowerCase();

  Timeline.filtered = App.incidents.filter((r) => {
    if (severity && sevKey(r.severity) !== severity) return false;
    if (category && (r.category || '').toLowerCase() !== category) return false;
    if (from && (r.datetime || '') < from) return false;
    if (to && (r.datetime || '').slice(0, 10) > to) return false;
    if (evidence) {
      const ev = (r.evidence || '').toLowerCase();
      if (evidence === 'video' && !ev.match(/\.(mp4|mov)\b|video/)) return false;
      if (evidence === 'photo' && !ev.match(/\.(jpg|jpeg|png|heic)\b|photo/)) return false;
      if (evidence === 'email' && !ev.includes('email') && !ev.includes('gmail')) return false;
    }
    if (search) {
      const haystack = [r.description, r.category, r.reference, r.evidence, r.flags, r.location, r.reporter, r.reported]
        .join(' ').toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  sortData();
  Timeline.page = 1;
  render();
}

function sortData() {
  Timeline.filtered.sort((a, b) => {
    let av = (a[Timeline.sortCol] || '').toString().toLowerCase();
    let bv = (b[Timeline.sortCol] || '').toString().toLowerCase();
    const cmp = av < bv ? -1 : av > bv ? 1 : 0;
    return Timeline.sortDir === 'asc' ? cmp : -cmp;
  });
}

function render() {
  const total = Timeline.filtered.length;
  const start = (Timeline.page - 1) * Timeline.pageSize;
  document.getElementById('result-count').textContent =
    total === 0 ? 'No incidents match these filters' : `Showing ${start + 1}–${Math.min(start + Timeline.pageSize, total)} of ${total} incidents`;

  if (Timeline.mode === 'timeline') renderTimelineList(); else renderTable();
}

// ---------- Vertical timeline ----------
function renderTimelineList() {
  const wrap = document.getElementById('timeline-list');
  wrap.innerHTML = '';
  const start = (Timeline.page - 1) * Timeline.pageSize;
  const slice = Timeline.filtered.slice(start, start + Timeline.pageSize);

  if (slice.length === 0) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><p>No incidents match these filters.</p></div>`;
    renderPagination('timeline-pagination', () => { renderTimelineList(); });
    return;
  }

  let lastGroup = null;
  slice.forEach((r) => {
    const sev = sevKey(r.severity);
    const groupLabel = fmtDateOnly((r.datetime || '').slice(0, 10));
    if (groupLabel !== lastGroup) {
      const g = document.createElement('div');
      g.className = 'tl-group-label';
      g.textContent = groupLabel;
      wrap.appendChild(g);
      lastGroup = groupLabel;
    }

    const item = document.createElement('div');
    item.className = 'tl-item';
    const evidence = r.evidence || '';
    const hasVideo = /\.(mp4|mov)\b/i.test(evidence);
    const hasPhoto = /\.(jpg|jpeg|png|heic)\b/i.test(evidence);

    item.innerHTML = `
      <div class="tl-dot sev-${sev}-dot"></div>
      <div class="tl-card">
        <div class="tl-card-head">
          <span class="sev-badge sev-${sev}">${sev}</span>
          <span class="tl-time">${(r.datetime || '').includes(':') ? (r.datetime.slice(11, 16) || '') : ''} · ${escHtml(r.reference || r.id || '')}</span>
        </div>
        <div class="tl-desc">${escHtml(r.description || '—')}</div>
        <div class="tl-meta">
          ${r.category ? `<span>🏷 ${escHtml(r.category)}</span>` : ''}
          ${r.location ? `<span>📍 ${escHtml(r.location)}</span>` : ''}
          ${r.reporter ? `<span>👤 ${escHtml(r.reporter)}</span>` : ''}
          ${r.reported ? `<span>➡ ${escHtml(r.reported)}</span>` : ''}
          ${hasVideo ? `<span class="has-video">🎥 ${escHtml(evidence)}</span>` : ''}
          ${hasPhoto ? `<span class="has-photo">🖼 ${escHtml(evidence)}</span>` : ''}
          ${evidence && !hasVideo && !hasPhoto ? `<span>📎 ${escHtml(evidence)}</span>` : ''}
        </div>
        ${r.flags ? `<div class="tl-flag">⚑ ${escHtml(r.flags)}</div>` : ''}
      </div>
    `;
    wrap.appendChild(item);
  });

  renderPagination('timeline-pagination', () => { renderTimelineList(); });
}

// ---------- Table ----------
function renderTable() {
  const tbody = document.getElementById('table-body');
  tbody.innerHTML = '';
  const start = (Timeline.page - 1) * Timeline.pageSize;
  const slice = Timeline.filtered.slice(start, start + Timeline.pageSize);

  slice.forEach((r) => {
    const sev = sevKey(r.severity);
    const tr = document.createElement('tr');
    tr.className = `row-${sev}`;
    const evidence = r.evidence || '';
    const evidenceHtml = evidence
      ? escHtml(evidence).replace(/([^\s,]+\.(mp4|mov))/gi, '<span class="has-video">$1</span>')
                          .replace(/([^\s,]+\.(jpg|jpeg|png|heic))/gi, '<span class="has-photo">$1</span>')
      : '—';

    tr.innerHTML = `
      <td style="white-space:nowrap">${fmtDateTime(r.datetime)}</td>
      <td><span class="sev-badge sev-${sev}">${sev}</span></td>
      <td><span class="cat-tag">${escHtml(r.category || '—')}</span></td>
      <td class="desc-cell">
        <div class="desc-short">${escHtml(r.description || '—')}</div>
        ${(r.description || '').length > 120 ? '<button type="button" class="expand-btn" onclick="toggleDesc(this)">show more</button>' : ''}
      </td>
      <td class="hide-mobile">${escHtml(r.reporter || '—')}</td>
      <td class="hide-mobile">${escHtml(r.reported || '—')}</td>
      <td class="hide-mobile">${evidenceHtml}</td>
      <td class="flags-cell hide-mobile">${escHtml(r.flags || '')}</td>
    `;
    tbody.appendChild(tr);
  });

  renderPagination('table-pagination', () => { renderTable(); });
  updateSortArrows();
}

function toggleDesc(btn) {
  const cell = btn.previousElementSibling.parentElement;
  cell.classList.toggle('expanded');
  btn.textContent = cell.classList.contains('expanded') ? 'show less' : 'show more';
}

function renderPagination(elId, rerender) {
  const totalPages = Math.max(1, Math.ceil(Timeline.filtered.length / Timeline.pageSize));
  const pag = document.getElementById(elId);
  pag.innerHTML = '';
  if (totalPages <= 1) return;

  const prev = document.createElement('button');
  prev.className = 'page-btn'; prev.textContent = '← Prev';
  prev.disabled = Timeline.page === 1;
  prev.onclick = () => { Timeline.page--; rerender(); };
  pag.appendChild(prev);

  const info = document.createElement('span');
  info.id = 'page-info';
  info.textContent = `Page ${Timeline.page} of ${totalPages}`;
  pag.appendChild(info);

  const next = document.createElement('button');
  next.className = 'page-btn'; next.textContent = 'Next →';
  next.disabled = Timeline.page === totalPages;
  next.onclick = () => { Timeline.page++; rerender(); };
  pag.appendChild(next);
}

function updateSortArrows() {
  document.querySelectorAll('thead th[data-col]').forEach((th) => {
    th.classList.remove('sorted');
    th.querySelector('.sort-arrow').textContent = '↕';
    if (th.dataset.col === Timeline.sortCol) {
      th.classList.add('sorted');
      th.querySelector('.sort-arrow').textContent = Timeline.sortDir === 'asc' ? '↑' : '↓';
    }
  });
}

// ---------- Export ----------
const EXPORT_COLUMNS = ['id', 'datetime', 'severity', 'category', 'description', 'reporter', 'location', 'witnesses', 'reported', 'reference', 'evidence', 'flags', 'source'];
const EXPORT_HEADERS = ['ID', 'Date/Time', 'Severity', 'Category', 'Description', 'Reported By', 'Location', 'Witnesses', 'Reported To', 'Reference', 'Evidence', 'Flags', 'Source'];

function currentExportRows() {
  return Timeline.filtered.length ? Timeline.filtered : App.incidents;
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function downloadCsv() {
  const rows = currentExportRows();
  const lines = [EXPORT_HEADERS.join(',')];
  rows.forEach((r) => lines.push(EXPORT_COLUMNS.map((c) => csvEscape(r[c])).join(',')));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `ASB-incidents-${todayStamp()}.csv`);
  toast(`Exported ${rows.length} incidents to CSV`);
}

function downloadXlsx() {
  const rows = currentExportRows();
  if (typeof XLSX === 'undefined') {
    toast('Excel export library failed to load — check your connection and try again.', 'error');
    return;
  }
  const data = rows.map((r) => {
    const obj = {};
    EXPORT_COLUMNS.forEach((c, i) => { obj[EXPORT_HEADERS[i]] = r[c] || ''; });
    return obj;
  });
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = EXPORT_HEADERS.map((h) => ({ wch: h === 'Description' ? 45 : h === 'Flags' ? 30 : 16 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Incidents');
  XLSX.writeFile(wb, `ASB-incidents-${todayStamp()}.xlsx`);
  toast(`Exported ${rows.length} incidents to Excel`);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

// ---------- events ----------
document.addEventListener('DOMContentLoaded', () => {
  ['f-search', 'f-severity', 'f-category', 'f-from', 'f-to', 'f-evidence'].forEach((id) => {
    document.getElementById(id).addEventListener('input', applyFilters);
    document.getElementById(id).addEventListener('change', applyFilters);
  });

  document.getElementById('clear-btn').addEventListener('click', () => {
    document.getElementById('f-search').value = '';
    document.getElementById('f-severity').value = '';
    document.getElementById('f-category').value = '';
    document.getElementById('f-from').value = '';
    document.getElementById('f-to').value = '';
    document.getElementById('f-evidence').value = '';
    applyFilters();
  });

  document.querySelectorAll('thead th[data-col]').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.dataset.col;
      if (Timeline.sortCol === col) Timeline.sortDir = Timeline.sortDir === 'asc' ? 'desc' : 'asc';
      else { Timeline.sortCol = col; Timeline.sortDir = col === 'datetime' ? 'desc' : 'asc'; }
      sortData();
      Timeline.page = 1;
      renderTable();
    });
  });

  document.getElementById('toggle-timeline').addEventListener('click', () => setMode('timeline'));
  document.getElementById('toggle-table').addEventListener('click', () => setMode('table'));

  document.getElementById('export-csv-btn').addEventListener('click', downloadCsv);
  document.getElementById('export-xlsx-btn').addEventListener('click', downloadXlsx);
});

function setMode(mode) {
  Timeline.mode = mode;
  document.getElementById('toggle-timeline').classList.toggle('active', mode === 'timeline');
  document.getElementById('toggle-table').classList.toggle('active', mode === 'table');
  document.getElementById('timeline-view').style.display = mode === 'timeline' ? 'block' : 'none';
  document.getElementById('table-view').style.display = mode === 'table' ? 'block' : 'none';
  render();
}
