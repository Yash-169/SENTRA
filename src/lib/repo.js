// Data layer: Supabase if configured, otherwise localStorage. Seeds on first run.
// Moderation: new reports start as 'pending'. Only 'approved' reports affect routes and metrics.
import { createClient } from '@supabase/supabase-js'
import { SEED } from '../data/seed.js'
import { snap, REOPEN_VOTES, FLAG_LIMIT, CLEAR_VOTES } from './constants.js'
import { api, apiEnabled, clientId } from './api.js'

const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const sb = URL && KEY ? createClient(URL, KEY) : null
const LS_KEY = 'saferoute.reports.v4'
const FLAGGED_KEY = 'saferoute.flagged' // ids this device already flagged, so one person cannot flag twice
const CLEARED_KEY = 'saferoute.cleared' // ids this device already voted to clear

export const backendName = () => (sb ? 'Supabase' : apiEnabled() ? 'SENTRA API' : 'Local (offline)')

const readLS = () => {
  const raw = localStorage.getItem(LS_KEY)
  if (raw) return JSON.parse(raw)
  localStorage.setItem(LS_KEY, JSON.stringify(SEED))
  return SEED
}
const writeLS = (rows) => localStorage.setItem(LS_KEY, JSON.stringify(rows))

async function patch(id, p) {
  if (sb) {
    try { await sb.from('reports').update(p).eq('id', id); return } catch { /* fall through to local */ }
  }
  if (apiEnabled()) {
    try { await api(`/reports/${id}`, { method: 'PATCH', body: p }); return } catch { /* fall through to local */ }
  }
  writeLS(readLS().map((r) => (r.id === id ? { ...r, ...p } : r)))
}

export async function getReports() {
  if (sb) {
    try {
      const { data, error } = await sb.from('reports').select('*').order('created_at', { ascending: false })
      if (!error && data) return data.length ? data : SEED
    } catch { /* fall through to local */ }
  }
  if (apiEnabled()) {
    try { return await api('/reports') } catch { /* fall through to local */ }
  }
  return readLS()
}

export async function addReport({ category, lat, lng, note, expiryDays }) {
  const row = {
    id: `r-${Date.now()}`,
    category,
    lat_cell: +snap(lat).toFixed(3), // privacy: ~100 m grid only, never raw
    lng_cell: +snap(lng).toFixed(3),
    note: (note || '').slice(0, 140),
    status: 'open',
    moderation: 'pending',
    flags: 0,
    confirmations: 1,
    clear_votes: 0,
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + expiryDays * 864e5).toISOString(),
    status_changed_at: null,
    still_broken: 0,
    reopened_count: 0,
  }
  if (sb) {
    try {
      const { id: _id, ...insert } = row
      const { data, error } = await sb.from('reports').insert(insert).select().single()
      if (!error && data) return data
    } catch { /* fall through to local */ }
  }
  if (apiEnabled()) {
    try { return await api('/reports', { method: 'POST', body: { category, lat, lng, note, expiryDays } }) } catch { /* fall through to local */ }
  }
  const rows = readLS()
  rows.unshift(row)
  writeLS(rows)
  return row
}

export const setStatus = (id, status) => patch(id, { status, status_changed_at: new Date().toISOString(), still_broken: 0 })

// Citizen says a report marked fixed is still broken. REOPEN_VOTES votes reopen it publicly.
export async function stillBroken(id) {
  const r = (await getReports()).find((x) => x.id === id)
  if (!r) return { reopened: false }
  const votes = (r.still_broken || 0) + 1
  const reopened = votes >= REOPEN_VOTES
  await patch(id, reopened
    ? { still_broken: 0, status: 'open', status_changed_at: null, reopened_count: (r.reopened_count || 0) + 1 }
    : { still_broken: votes })
  return { reopened }
}

export async function confirmReport(id) {
  const r = (await getReports()).find((x) => x.id === id)
  if (r) await patch(id, { confirmations: (r.confirmations || 0) + 1 })
}

// Flag as wrong or abusive. FLAG_LIMIT flags from different devices send a live report back to review.
export async function flagReport(id) {
  if (!sb && apiEnabled()) {
    try { return await api(`/reports/${id}/flag`, { method: 'POST', body: { client: clientId() } }) } catch { /* fall through to local */ }
  }
  const mine = new Set(JSON.parse(localStorage.getItem(FLAGGED_KEY) || '[]'))
  if (mine.has(id)) return { already: true, queued: false }
  const r = (await getReports()).find((x) => x.id === id)
  if (!r) return { queued: false }
  const flags = (r.flags || 0) + 1
  const queued = flags >= FLAG_LIMIT
  await patch(id, queued ? { flags, moderation: 'pending' } : { flags })
  mine.add(id)
  localStorage.setItem(FLAGGED_KEY, JSON.stringify([...mine]))
  return { queued, flags }
}

// Institution moderator decision. Dismissed reports are kept for audit but hidden everywhere.
export const moderate = (id, decision) =>
  patch(id, decision === 'approve' ? { moderation: 'approved', flags: 0 } : { moderation: 'dismissed' })

// Citizen clear request: once a report is resolved, citizens can vote to archive it from the map.
// CLEAR_VOTES votes from different devices mark the report as 'cleared'.
export async function clearReport(id) {
  if (!sb && apiEnabled()) {
    try { return await api(`/reports/${id}/clear`, { method: 'POST', body: { client: clientId() } }) } catch { /* fall through to local */ }
  }
  const mine = new Set(JSON.parse(localStorage.getItem(CLEARED_KEY) || '[]'))
  if (mine.has(id)) return { already: true, cleared: false }
  const r = (await getReports()).find((x) => x.id === id)
  if (!r || r.status !== 'resolved') return { cleared: false }
  const votes = (r.clear_votes || 0) + 1
  const cleared = votes >= CLEAR_VOTES
  await patch(id, cleared
    ? { clear_votes: votes, status: 'cleared', status_changed_at: new Date().toISOString() }
    : { clear_votes: votes })
  mine.add(id)
  localStorage.setItem(CLEARED_KEY, JSON.stringify([...mine]))
  return { cleared, clear_votes: votes }
}

export async function resetLocal() {
  localStorage.removeItem(LS_KEY)
  localStorage.removeItem(FLAGGED_KEY)
  localStorage.removeItem(CLEARED_KEY)
  if (!sb && apiEnabled()) { try { await api('/reset', { method: 'POST' }) } catch { /* ignore */ } }
}

export const isActive = (r) => new Date(r.expires_at) > new Date()
