const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation'
}

export const supabaseRest = {
  async selectAll() {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/patients?select=*&order=created_at.desc`,
      { headers }
    )
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },

  async insert(patient) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/patients`, {
      method: 'POST',
      headers,
      body: JSON.stringify(patient)
    })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },

  async update(id, updates) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/patients?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify(updates)
      }
    )
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },

  async remove(id) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/patients?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers
      }
    )
    if (!res.ok) throw new Error(await res.text())
  }
}