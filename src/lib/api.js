// REST client for the SENTRA API. Active when VITE_API_URL is set, or when the app is served by
// the API itself (same origin). Every call throws on failure so callers can fall back to localStorage.
const BASE = (import.meta.env.VITE_API_URL || (import.meta.env.PROD && !import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_LOCAL_ONLY !== 'true' ? '' : null))
export const apiEnabled = () => BASE !== null && BASE !== undefined

// Random per-browser token used only to stop one device flagging twice. Not an identity.
export const clientId = () => {
  let id = localStorage.getItem('saferoute.client')
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('saferoute.client', id) }
  return id
}

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`${method} ${path} ${res.status}`)
  return res.status === 204 ? null : res.json()
}
