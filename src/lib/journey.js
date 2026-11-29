// Trusted-contact share links. Stores checkpoint progress only (never GPS), with an expiry and revoke.
// With the API configured, links work on any device. Without it, they fall back to this browser's
// localStorage and open on this device only.
import { api, apiEnabled } from './api.js'

const P = 'saferoute.share.'
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(16).padStart(2, '0')).join('')

export async function createShare({ name, from, to, route, total, hours }) {
  if (apiEnabled()) {
    try { return await api('/share', { method: 'POST', body: { name, from, to, route, total, hours } }) } catch { /* fall back */ }
  }
  const now = Date.now()
  const rec = { token: token(), name, from, to, route, total, idx: 0, status: 'active', checkin_due: false, created_at: now, updated_at: now, expires_at: now + hours * 3600e3, local: true }
  localStorage.setItem(P + rec.token, JSON.stringify(rec))
  return rec
}

export async function getShare(t) {
  if (apiEnabled()) {
    try { return await api(`/share/${t}`) } catch { /* fall back */ }
  }
  const raw = localStorage.getItem(P + t)
  if (!raw) return null
  const rec = JSON.parse(raw)
  if (Date.now() > rec.expires_at) { localStorage.removeItem(P + t); return null }
  return rec
}

export async function updateShare(rec, patch) {
  if (!rec.local && apiEnabled()) {
    try { await api(`/share/${rec.token}`, { method: 'PUT', body: patch }); return } catch { /* fall back */ }
  }
  const raw = localStorage.getItem(P + rec.token)
  if (raw) localStorage.setItem(P + rec.token, JSON.stringify({ ...JSON.parse(raw), ...patch, updated_at: Date.now() }))
}

export async function revokeShare(rec) {
  if (!rec.local && apiEnabled()) { try { await api(`/share/${rec.token}`, { method: 'DELETE' }) } catch { /* ignore */ } }
  localStorage.removeItem(P + rec.token)
}
