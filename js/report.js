// ============================================================
// Reports tab — printable summary with charts
// Chart colors follow the validated status/sequential palette:
// status (severity): good/warning/serious/critical — fixed, never themed
// sequential (single-measure bars): one blue hue, light -> dark by rank
// ============================================================

const SEVERITY_COLOR = {
  critical: '#d03b3b',
  high: '#ec835a',
  medium: '#fab219',
  low: '#0ca30c'
};

const SEQUENTIAL_BLUE = ['#184f95', '#1c5cab', '#256abf', '#2a78d6', '#3987e5', '#5598e7', '#6da7ec', '#86b6ef', '#9ec5f4'];

let reportBuiltOnce = false;

document.addEventListener('view:shown', (e) => {
  if (e.detail.id === 'view-report') buildReport();
});

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('report-refresh-btn').addEventListener('click', buildReport);
  document.getElementById('report-print-btn').addEventListener('click', () => window.print());
});

function reportRows() {
  const from = document.getElementById('r-from').value;
  const to = document.getElementById('r-to').value;
  return App.incidents.filter((r) => {
    if (from && (r.datetime || '') < from) return false;
    if (to && (r.datetime || '').slice(0, 10) > to) return false;
    return true;
  }).sort((a, b) => (a.datetime || '').localeCompare(b.datetime || ''));
}

function buildReport() {
  if (!App.loaded) { App.onIncidentsLoaded(() => buildReport()); return; }

  document.getElementById('report-loading').style.display = 'none';
  const content = document.getElementById('report-content');
  content.style.display = 'block';

  const rows = reportRows();
  const from = document.getElementById('r-from').value;
  const to = document.getElementById('r-to').value;
  const periodLabel = (from || to)
    ? `${from ? fmtDateOnly(from) : 'earliest record'} — ${to ? fmtDateOnly(to) : 'today'}`
    : 'Full case history';

  content.innerHTML = `
    <div class="report-head">
      <div>
        <div class="rh-org">Antisocial Behaviour Incident Report</div>
        <h2>6 Lyne Street, Edinburgh — Flat 15</h2>
        <div class="rh-meta">Case Ref: CM20135 · Landlord: Link Housing Association</div>
      </div>
      <div class="rh-generated">
        Generated ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}<br>
        Period: ${periodLabel}
      </div>
    </div>

    <div class="report-section">
      <h3>Executive summary</h3>
      <div class="report-summary">${buildSummaryText(rows, periodLabel)}</div>
    </div>

    <div class="report-section">
      <h3>Key figures</h3>
      <div class="stats" id="report-stats"></div>
    </div>

    <div class="report-section">
      <h3>Breakdown</h3>
      <div class="report-charts">
        <div>
          <h4 style="font-size:0.82rem;font-weight:700;margin-bottom:10px;color:var(--ink-700)">By severity</h4>
          <div class="viz-root">${buildSeverityChart(rows)}</div>
        </div>
        <div>
          <h4 style="font-size:0.82rem;font-weight:700;margin-bottom:10px;color:var(--ink-700)">By category</h4>
          <div class="viz-root">${buildCategoryChart(rows)}</div>
        </div>
      </div>
      <div class="viz-root section-gap">
        <h4 style="font-size:0.82rem;font-weight:700;margin-bottom:10px;color:var(--ink-700)">Incidents per month</h4>
        ${buildMonthlyChart(rows)}
      </div>
    </div>

    <div class="report-section">
      <h3>Full incident record (${rows.length})</h3>
      <div class="report-table-wrap">
        ${buildReportTable(rows)}
      </div>
    </div>

    <div class="report-footer">
      <span>6 Lyne Street ASB Tracker · records held in Supabase, evidence in the linked Google Drive folder.</span>
      <span>Report generated ${new Date().toLocaleString('en-GB')}</span>
    </div>
  `;

  fillReportStats(rows);
}

function buildSummaryText(rows, periodLabel) {
  if (!rows.length) return `No incidents recorded for the selected period (${periodLabel}).`;

  const sevCount = (s) => rows.filter((r) => sevKey(r.severity) === s).length;
  const critical = sevCount('critical');
  const high = sevCount('high');
  const first = fmtDateOnly((rows[0].datetime || '').slice(0, 10));
  const last = fmtDateOnly((rows[rows.length - 1].datetime || '').slice(0, 10));
  const topCat = topEntries(rows.map((r) => r.category))[0];
  const withEvidence = rows.filter((r) => r.evidence && r.evidence.trim()).length;

  return `Between <strong>${first}</strong> and <strong>${last}</strong>, <strong>${rows.length} incident${rows.length === 1 ? '' : 's'}</strong>
    ${rows.length === 1 ? 'was' : 'were'} logged against this case. Of these, <strong>${critical} critical</strong> and
    <strong>${high} high-severity</strong> incident${(critical + high) === 1 ? '' : 's'} were recorded.
    ${topCat ? `The most frequent category was <strong>${escHtml(topCat[0])}</strong> (${topCat[1]} incident${topCat[1] === 1 ? '' : 's'}).` : ''}
    <strong>${withEvidence}</strong> of ${rows.length} entries reference supporting evidence (photo, video, email or message) held in the
    evidence folder.`;
}

function fillReportStats(rows) {
  const sev = (s) => rows.filter((r) => sevKey(r.severity) === s).length;
  const el = document.getElementById('report-stats');
  el.innerHTML = `
    <div class="stat-card accent"><div class="val">${rows.length}</div><div class="lbl">Total incidents</div></div>
    <div class="stat-card crit"><div class="val">${sev('critical')}</div><div class="lbl">Critical</div></div>
    <div class="stat-card high"><div class="val">${sev('high')}</div><div class="lbl">High</div></div>
    <div class="stat-card med"><div class="val">${sev('medium')}</div><div class="lbl">Medium</div></div>
    <div class="stat-card low"><div class="val">${sev('low')}</div><div class="lbl">Low</div></div>
  `;
}

function topEntries(values) {
  const counts = {};
  values.filter(Boolean).forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function barChartHtml(items, colorOf) {
  if (!items.length) return `<div class="empty-state" style="padding:24px"><p>No data for this period.</p></div>`;
  const max = Math.max(...items.map((i) => i.value));
  return `<div class="bar-chart">${items.map((i) => `
    <div class="bar-row" title="${escHtml(i.label)}: ${i.value}">
      <div class="bar-label">${escHtml(i.label)}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${max ? (i.value / max * 100) : 0}%; background:${i.color}"></div></div>
      <div class="bar-value">${i.value}</div>
    </div>
  `).join('')}</div>`;
}

function buildSeverityChart(rows) {
  const order = ['critical', 'high', 'medium', 'low'];
  const items = order.map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: rows.filter((r) => sevKey(r.severity) === s).length,
    color: SEVERITY_COLOR[s]
  }));
  return barChartHtml(items);
}

function buildCategoryChart(rows) {
  const entries = topEntries(rows.map((r) => r.category));
  const top = entries.slice(0, 7);
  const rest = entries.slice(7).reduce((sum, [, c]) => sum + c, 0);
  const items = top.map(([label, value], i) => ({ label, value, color: SEQUENTIAL_BLUE[Math.min(i, SEQUENTIAL_BLUE.length - 1)] }));
  if (rest > 0) items.push({ label: 'Other', value: rest, color: '#c3c2b7' });
  return barChartHtml(items);
}

function buildMonthlyChart(rows) {
  const counts = {};
  rows.forEach((r) => {
    const key = (r.datetime || '').slice(0, 7);
    if (!key) return;
    counts[key] = (counts[key] || 0) + 1;
  });
  const months = Object.keys(counts).sort();
  const items = months.map((m) => ({
    label: new Date(m + '-01').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    value: counts[m],
    color: SEQUENTIAL_BLUE[3]
  }));
  return `<div class="viz-root">${barChartHtml(items)}</div>`;
}

function buildReportTable(rows) {
  if (!rows.length) return `<div class="empty-state" style="padding:24px"><p>No incidents in this period.</p></div>`;
  return `
    <table class="report-table">
      <thead><tr><th>Date</th><th>Severity</th><th>Category</th><th>Description</th><th>Reported to</th><th>Ref</th></tr></thead>
      <tbody>
        ${rows.map((r) => `
          <tr>
            <td style="white-space:nowrap">${fmtDateTime(r.datetime)}</td>
            <td><span class="sev-badge sev-${sevKey(r.severity)}">${sevKey(r.severity)}</span></td>
            <td>${escHtml(r.category || '—')}</td>
            <td style="max-width:340px">${escHtml(r.description || '—')}</td>
            <td>${escHtml(r.reported || '—')}</td>
            <td>${escHtml(r.reference || r.id || '')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}
