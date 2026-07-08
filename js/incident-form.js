// ============================================================
// Log Incident form
// ============================================================

App.onIncidentsLoaded((rows) => {
  const catList = document.getElementById('category-list');
  const locList = document.getElementById('location-list');
  const repList = document.getElementById('reported-list');

  const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort();

  catList.innerHTML = uniq(rows.map((r) => r.category)).map((v) => `<option value="${escHtml(v)}">`).join('');
  locList.innerHTML = uniq(rows.map((r) => r.location)).map((v) => `<option value="${escHtml(v)}">`).join('');
  repList.innerHTML = uniq(rows.map((r) => r.reported)).map((v) => `<option value="${escHtml(v)}">`).join('');
});

function setDefaultDatetime() {
  const el = document.getElementById('f-datetime');
  if (!el.value) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    el.value = now.toISOString().slice(0, 16);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setDefaultDatetime();

  document.getElementById('incident-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submit-incident-btn');
    const status = document.getElementById('form-status');
    const severity = document.querySelector('input[name="severity"]:checked')?.value;

    const row = {
      datetime: document.getElementById('f-datetime').value.replace('T', ' '),
      severity,
      category: document.getElementById('f-in-category').value.trim(),
      reporter: document.getElementById('f-in-reporter').value.trim(),
      location: document.getElementById('f-in-location').value.trim(),
      description: document.getElementById('f-in-description').value.trim(),
      witnesses: document.getElementById('f-in-witnesses').value.trim(),
      reported: document.getElementById('f-in-reported').value.trim(),
      source: document.getElementById('f-in-source').value,
      evidence: document.getElementById('f-in-evidence').value.trim(),
      flags: document.getElementById('f-in-flags').value.trim()
    };

    btn.disabled = true;
    status.textContent = 'Saving…';

    try {
      const saved = await Supa.insert('incidents', row);
      status.textContent = '';
      toast(`Incident ${saved.reference || saved.id} saved.`, 'success');
      document.getElementById('incident-form').reset();
      document.querySelector('input[name="severity"][value="Medium"]').checked = true;
      setDefaultDatetime();
      await App.loadIncidents({ silent: true });
      showView('view-timeline');
    } catch (err) {
      console.error(err);
      status.textContent = '';
      toast(`Could not save incident: ${err.message}`, 'error');
    } finally {
      btn.disabled = false;
    }
  });
});
