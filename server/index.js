// SENTRA API. Small Express server with a JSON file store so reports and share links persist
// across devices. Same privacy rules as the client: grid cells only, 140-char notes, expiry, no identities.
// On Render's free tier the file lives on ephemeral disk and reseeds on redeploy, which is fine for a pilot.
// Set DATA_DIR to a mounted disk for durable storage.
import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { SEED } from '../src/data/seed.js'

const PORT = process.env.PORT || 8787
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'server', 'data')
const FILE = path.join(DATA_DIR, 'store.json')
const ORIGINS = (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim())

fs.mkdirSync(DATA_DIR, { recursive: true })
const load = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return { reports: SEED, shares: {}, flags: {} } } }
let db = load()
let timer = null
const save = () => { clearTimeout(timer); timer = setTimeout(() => fs.writeFileSync(FILE, JSON.stringify(db)), 50) }

const CATS = new Set(['lighting', 'footpath', 'isolated', 'help_point', 'other'])
const STATUSES = new Set(['open', 'acknowledged', 'awaiting', 'resolved', 'cleared'])
const MOD = new Set(['pending', 'approved', 'dismissed'])
const snap = (v) => +(Math.round(v / 0.001) * 0.001).toFixed(3)
const PATCHABLE = ['status', 'status_changed_at', 'still_broken', 'reopened_count', 'confirmations', 'flags', 'moderation', 'clear_votes']
const CLEAR_THRESHOLD = 3

const app = express()
app.use(cors({ origin: ORIGINS.includes('*') ? true : ORIGINS }))
app.use(express.json({ limit: '32kb' }))

app.get('/api/health', (_, res) => res.json({ ok: true, reports: db.reports.length, time: new Date().toISOString() }))

app.get('/api/reports', (_, res) => res.json(db.reports))

app.post('/api/reports', (req, res) => {
  const { category, lat, lng, note = '', expiryDays = 30 } = req.body || {}
  if (!CATS.has(category) || typeof lat !== 'number' || typeof lng !== 'number') return res.status(400).json({ error: 'bad report' })
  const row = {
    id: `r-${crypto.randomUUID()}`,
    category, lat_cell: snap(lat), lng_cell: snap(lng),
    note: String(note).slice(0, 140),
    status: 'open', moderation: 'pending', flags: 0, confirmations: 1, clear_votes: 0,
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + Math.min(90, Math.max(1, +expiryDays)) * 864e5).toISOString(),
    status_changed_at: null, still_broken: 0, reopened_count: 0,
  }
  db.reports.unshift(row); save()
  res.status(201).json(row)
})

app.patch('/api/reports/:id', (req, res) => {
  const r = db.reports.find((x) => x.id === req.params.id)
  if (!r) return res.status(404).json({ error: 'not found' })
  const p = {}
  for (const k of PATCHABLE) if (k in req.body) p[k] = req.body[k]
  if (p.status && !STATUSES.has(p.status)) return res.status(400).json({ error: 'bad status' })
  if (p.moderation && !MOD.has(p.moderation)) return res.status(400).json({ error: 'bad moderation' })
  Object.assign(r, p); save()
  res.json(r)
})

// Flags are rate-limited per client token (random id the browser keeps), not per identity.
app.post('/api/reports/:id/flag', (req, res) => {
  const r = db.reports.find((x) => x.id === req.params.id)
  if (!r) return res.status(404).json({ error: 'not found' })
  const who = String(req.body?.client || '').slice(0, 64)
  const key = `${r.id}:${who}`
  if (who && db.flags[key]) return res.json({ already: true, flags: r.flags })
  r.flags = (r.flags || 0) + 1
  const queued = r.flags >= 2 && r.moderation === 'approved'
  if (queued) r.moderation = 'pending'
  if (who) db.flags[key] = 1
  save()
  res.json({ flags: r.flags, queued })
})

// Clear request: citizens vote to archive a resolved report once the problem is confirmed fixed.
// Rate-limited per client token, same as flags.
app.post('/api/reports/:id/clear', (req, res) => {
  const r = db.reports.find((x) => x.id === req.params.id)
  if (!r) return res.status(404).json({ error: 'not found' })
  if (r.status !== 'resolved') return res.status(400).json({ error: 'only resolved reports can be cleared' })
  const who = String(req.body?.client || '').slice(0, 64)
  const key = `clear:${r.id}:${who}`
  if (who && db.flags[key]) return res.json({ already: true, clear_votes: r.clear_votes || 0 })
  r.clear_votes = (r.clear_votes || 0) + 1
  const cleared = r.clear_votes >= CLEAR_THRESHOLD
  if (cleared) { r.status = 'cleared'; r.status_changed_at = new Date().toISOString() }
  if (who) db.flags[key] = 1
  save()
  res.json({ clear_votes: r.clear_votes, cleared })
})

app.post('/api/reset', (_, res) => { db = { reports: SEED, shares: {}, flags: {} }; save(); res.json({ ok: true }) })

// Trusted-contact shares: checkpoint index only, expiry, revoke.
const alive = (s) => s && Date.now() < s.expires_at
app.post('/api/share', (req, res) => {
  const { name = '', from, to, route, total, hours = 1 } = req.body || {}
  const now = Date.now()
  const rec = { token: crypto.randomBytes(9).toString('hex'), name: String(name).slice(0, 40), from, to, route, total: +total || 4, idx: 0, status: 'active', checkin_due: false, created_at: now, updated_at: now, expires_at: now + Math.min(6, Math.max(0.25, +hours)) * 3600e3 }
  db.shares[rec.token] = rec; save()
  res.status(201).json(rec)
})
app.get('/api/share/:t', (req, res) => { const s = db.shares[req.params.t]; if (!alive(s)) { delete db.shares[req.params.t]; return res.status(404).json({ error: 'gone' }) } res.json(s) })
app.put('/api/share/:t', (req, res) => {
  const s = db.shares[req.params.t]; if (!alive(s)) return res.status(404).json({ error: 'gone' })
  const { idx, status, checkin_due } = req.body || {}
  Object.assign(s, { ...(idx != null && { idx: +idx }), ...(status && { status }), ...(checkin_due != null && { checkin_due: !!checkin_due }), updated_at: Date.now() }); save()
  res.json(s)
})
app.delete('/api/share/:t', (req, res) => { delete db.shares[req.params.t]; save(); res.json({ ok: true }) })

// Serve the built frontend when present (single-service deploy).
const dist = path.join(process.cwd(), 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get(/^(?!\/api\/).*/, (_, res) => res.sendFile(path.join(dist, 'index.html')))
}

app.listen(PORT, () => console.log(`SENTRA API on :${PORT}, data at ${FILE}`))
