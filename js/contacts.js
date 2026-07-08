// ============================================================
// Contacts tab — read-only list from Supabase
// ============================================================

let contactsLoadedOnce = false;

document.addEventListener('view:shown', (e) => {
  if (e.detail.id === 'view-contacts' && !contactsLoadedOnce) {
    contactsLoadedOnce = true;
    loadContacts();
  }
});

async function loadContacts() {
  const loading = document.getElementById('contacts-loading');
  const empty = document.getElementById('contacts-empty');
  const grid = document.getElementById('contacts-grid');

  try {
    const rows = await Supa.select('contacts', '*&order=name.asc');
    loading.style.display = 'none';

    if (!rows.length) {
      empty.style.display = 'block';
      return;
    }

    grid.style.display = 'grid';
    grid.innerHTML = rows.map(renderContactCard).join('');
  } catch (err) {
    loading.style.display = 'none';
    empty.style.display = 'block';
    empty.innerHTML = `<div class="empty-icon">⚠️</div><p>Could not load contacts: ${escHtml(err.message)}</p>`;
    contactsLoadedOnce = false;
  }
}

function renderContactCard(c) {
  const initials = (c.name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return `
    <div class="contact-card">
      <div class="cc-top">
        <h4>${escHtml(c.name || 'Unnamed contact')}</h4>
        ${c.type ? `<span class="contact-type-badge">${escHtml(c.type)}</span>` : ''}
      </div>
      <div class="cc-role">${escHtml([c.role, c.organisation].filter(Boolean).join(' · ') || '—')}</div>
      <div class="cc-links">
        ${c.phone ? `<a href="tel:${escHtml(c.phone.replace(/\s+/g, ''))}">📞 ${escHtml(c.phone)}</a>` : ''}
        ${c.email ? `<a href="mailto:${escHtml(c.email)}">✉️ ${escHtml(c.email)}</a>` : ''}
      </div>
      ${c.notes ? `<div class="cc-notes">${escHtml(c.notes)}</div>` : ''}
    </div>
  `;
}
