// Supabase project: ASB (udddpsckpilvkgqurvkw)
// This is the public "anon" key — safe to expose client-side. It is restricted
// by row-level security to: SELECT on incidents & contacts, INSERT on
// incidents. There is no UPDATE or DELETE policy for this key, so the app
// (and anyone who inspects it) can never edit or remove a logged incident.
const SUPABASE_URL = 'https://udddpsckpilvkgqurvkw.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVkZGRwc2NrcGlsdmtncXVydmt3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NjI0NTgsImV4cCI6MjA5MTEzODQ1OH0.4m_fihdoFmML9leayl7QHvzeWbMm9zYQfWJmCjJsGZ4';

const Supa = {
  async select(table, query = '*') {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=${query}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!res.ok) throw new Error(`Failed to load ${table} (${res.status}): ${await res.text()}`);
    return res.json();
  },

  async insert(table, row) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      body: JSON.stringify(row)
    });
    if (!res.ok) throw new Error(`Failed to save (${res.status}): ${await res.text()}`);
    const data = await res.json();
    return data[0];
  }
};
