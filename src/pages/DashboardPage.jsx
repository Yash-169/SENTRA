import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES, FIXED, FLAG_LIMIT, CLEAR_VOTES, cellKey, wardOf, isPublic } from '../lib/constants.js'
import { getReports, setStatus, moderate, isActive, backendName, resetLocal } from '../lib/repo.js'
import { Button, Card, CategoryDot, Pill, Stat, StatusBadge, ago, daysBetween } from '../components/ui.jsx'

// Pre-fills a structured complaint for Pune's existing civic channels. We feed evidence into
// the system that already exists instead of replacing it.
function escalationText(cell) {
  const cats = Object.entries(cell.cats).map(([k, n]) => `${n}× ${CATEGORIES[k].label.toLowerCase()}`).join(', ')
  return `@PMCPune Repeat hazard reported by ${cell.confirms} residents near ${cell.key} (Kothrud–Karve Nagar–Deccan): ${cats}. Open for ${cell.oldestDays} days, ${cell.open} unresolved. Please assign and share ETA. #SentraPune #PMCCare`
}

function queueReason(r) {
  if (r.moderation === 'pending' && (r.flags || 0) >= FLAG_LIMIT) return { label: `Flagged ${r.flags}× · hidden from routes`, tone: 'bg-rose-50 text-rose-700' }
  if (r.moderation === 'pending') return { label: 'New report', tone: 'bg-plum-100 text-ink' }
  return { label: `Flagged ${r.flags}× · still live`, tone: 'bg-peach-100 text-amber-800' }
}

export default function DashboardPage() {
  const [reports, setReports] = useState([])
  const [filter, setFilter] = useState('all')
  const [copied, setCopied] = useState('')
  const reload = async () => setReports(await getReports())
  useEffect(() => { reload() }, [])

  // Only approved reports count toward metrics, repeat cells and the public table.
  const pub = useMemo(() => reports.filter(isPublic), [reports])
  const queue = useMemo(
    () => reports
      .filter(isActive)
      .filter((r) => r.moderation === 'pending' || (isPublic(r) && (r.flags || 0) > 0 && !FIXED.has(r.status)))
      .sort((a, b) => (b.flags || 0) - (a.flags || 0) || new Date(b.created_at) - new Date(a.created_at)),
    [reports],
  )

  const m = useMemo(() => {
    const active = pub.filter(isActive)
    const open = active.filter((r) => !FIXED.has(r.status))
    const resolved = pub.filter((r) => (r.status === 'resolved' || r.status === 'cleared') && r.status_changed_at)
    const tta = resolved.map((r) => daysBetween(r.created_at, r.status_changed_at)).sort((a, b) => a - b)
    const median = tta.length ? tta[Math.floor(tta.length / 2)] : null
    const verified = resolved.filter((r) => r.confirmations >= 2).length
    const awaiting = active.filter((r) => r.status === 'awaiting').length
    const reopened = pub.reduce((s, r) => s + (r.reopened_count || 0), 0)
    const cells = {}
    for (const r of active) {
      if (r.category === 'help_point') continue
      const k = cellKey(r.lat_cell, r.lng_cell)
      cells[k] = cells[k] || { key: k, ward: wardOf(r.lat_cell, r.lng_cell).name, total: 0, open: 0, confirms: 0, oldestDays: 0, cats: {} }
      const c = cells[k]
      c.total++
      c.confirms += r.confirmations || 0
      if (!FIXED.has(r.status)) { c.open++; c.oldestDays = Math.max(c.oldestDays, daysBetween(r.created_at, new Date())) }
      c.cats[r.category] = (c.cats[r.category] || 0) + 1
    }
    const repeat = Object.values(cells).filter((c) => c.total >= 2).sort((a, b) => b.open - a.open || b.total - a.total)
    return { open: open.length, resolved: resolved.length, verified, median, repeat, awaiting, reopened }
  }, [pub])

  const rows = pub
    .filter((r) => r.category !== 'help_point')
    .filter((r) => (filter === 'all' ? true : r.status === filter))
    .sort((a, b) => FIXED.has(a.status) - FIXED.has(b.status) || b.confirmations - a.confirmations)

  const change = async (id, status) => { await setStatus(id, status); await reload() }
  const decide = async (id, d) => { await moderate(id, d); await reload() }

  const escalate = async (cell) => {
    const text = escalationText(cell)
    try { await navigator.clipboard.writeText(text) } catch { /* clipboard may be blocked */ }
    setCopied(cell.key); setTimeout(() => setCopied(''), 2000)
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold text-ink tracking-tight">Institution dashboard</h1>
            <p className="text-sm text-muted mt-1">Women’s safety reports, Kothrud – Karve Nagar – Deccan corridor · anonymised, grid-level (~100 m), no identities · data: {backendName()} · sample data</p>
          </div>
          <Button variant="outline" onClick={async () => { await resetLocal(); reload() }}>Reset sample data</Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Stat tone="pink" label="Open reports" value={m.open} hint="approved, unexpired, not fixed" />
          <Stat label="Resolved" value={m.resolved} hint={`${m.verified} verified by 2+ people`} />
          <Stat tone="lavender" label="Median time to action" value={m.median == null ? '–' : `${m.median} d`} hint="report → resolved" />
          <Stat tone="peach" label="Awaiting citizen OK" value={m.awaiting} hint="marked fixed, not yet confirmed" />
          <Stat label="Reopened by citizens" value={m.reopened} hint="closed without action" />
        </div>

        <Card>
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="text-lg font-semibold text-ink flex items-center gap-2">
              Moderation queue <span className="num rounded-full bg-ink text-white text-xs px-2.5 py-0.5">{queue.length}</span>
            </h2>
            <span className="text-xs text-muted">Only approved reports affect routes and the metrics above. {FLAG_LIMIT} flags from different devices send a live report back here.</span>
          </div>
          {queue.length === 0 ? (
            <div className="text-sm text-muted">Nothing to review.</div>
          ) : (
            <div className="space-y-2">
              {queue.map((r) => {
                const reason = queueReason(r)
                const live = r.moderation !== 'pending'
                return (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-white/80 px-4 py-3">
                    <div className="min-w-0">
                      <div className="text-sm text-ink"><CategoryDot category={r.category} />{CATEGORIES[r.category].label}<span className="text-muted"> · {r.note || 'no note'}</span></div>
                      <div className="text-[0.6875rem] text-muted mt-0.5 ml-4">
                        {ago(r.created_at)} · cell {cellKey(r.lat_cell, r.lng_cell)} · {wardOf(r.lat_cell, r.lng_cell).name}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${reason.tone}`}>{reason.label}</span>
                      <Button variant="teal" className="!px-3.5 !py-1.5 !text-xs" onClick={() => decide(r.id, 'approve')}>{live ? 'Keep' : 'Approve'}</Button>
                      <Button variant="outline" className="!px-3.5 !py-1.5 !text-xs !text-rose-700" onClick={() => decide(r.id, 'dismiss')}>{live ? 'Remove' : 'Dismiss'}</Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[0.9375rem] font-semibold text-ink">Repeat locations, fix these first</h2>
            <span className="text-xs text-muted">Escalate copies a complaint and opens X for PMC Care</span>
          </div>
          {m.repeat.length === 0 && <div className="text-sm text-muted">No repeat cells.</div>}
          <div className="grid md:grid-cols-2 gap-2">
            {m.repeat.map((c) => (
              <div key={c.key} className="flex items-center justify-between rounded-[20px] bg-white/80 px-4 py-3 text-sm gap-2">
                <div className="min-w-0">
                  <div className="text-ink text-xs font-semibold">{c.ward} <span className="font-mono text-muted font-normal">· {c.key}</span></div>
                  <div className="text-xs text-muted mt-0.5 truncate">
                    {Object.entries(c.cats).map(([k, n]) => <span key={k} className="mr-2"><CategoryDot category={k} />{n} {CATEGORIES[k].label.toLowerCase()}</span>)}
                  </div>
                  <div className="text-[0.6875rem] text-muted">{c.confirms} confirmations · oldest open {c.oldestDays} d</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="num text-ink font-semibold">{c.open} open</div>
                  <Button variant="lime" className="!px-3 !py-1 !text-[0.6875rem] mt-1" onClick={() => escalate(c)}>
                    {copied === c.key ? 'Copied ✓' : 'Escalate to PMC'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="text-[0.9375rem] font-semibold text-ink">All approved reports</h2>
            <div className="flex gap-1 flex-wrap">
              {['all', 'open', 'acknowledged', 'awaiting', 'resolved', 'cleared'].map((f) => (
                <Pill key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</Pill>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted text-left">
                <tr><th className="py-2 pr-3">Category</th><th className="pr-3">Note</th><th className="pr-3">Cell</th><th className="pr-3">Confirms</th><th className="pr-3">Reported</th><th className="pr-3">Status</th><th className="pr-3">Time to action</th><th>Action</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id} className={!isActive(r) ? 'opacity-40' : ''}>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-ink"><CategoryDot category={r.category} />{CATEGORIES[r.category].label}</td>
                    <td className="pr-3 text-muted max-w-[240px] truncate">
                      {r.note}
                      {r.reopened_count > 0 && <span className="ml-1 text-[0.625rem] text-rose-600">reopened {r.reopened_count}×</span>}
                      {r.status === 'resolved' && (r.clear_votes || 0) > 0 && (
                        <span className="ml-1 text-[0.625rem] text-brand-600">clear {r.clear_votes}/{CLEAR_VOTES}</span>
                      )}
                    </td>
                    <td className="pr-3 font-mono text-xs text-muted">{cellKey(r.lat_cell, r.lng_cell)}</td>
                    <td className="pr-3 text-ink">{r.confirmations}</td>
                    <td className="pr-3 text-muted whitespace-nowrap">{ago(r.created_at)}</td>
                    <td className="pr-3"><StatusBadge status={r.status} /></td>
                    <td className="pr-3 text-ink">{(r.status === 'resolved' || r.status === 'cleared') && r.status_changed_at ? `${daysBetween(r.created_at, r.status_changed_at)} d` : '–'}</td>
                    <td className="whitespace-nowrap">
                      {r.status === 'open' && <Button variant="outline" className="!px-3 !py-1 !text-xs mr-1" onClick={() => change(r.id, 'acknowledged')}>Acknowledge</Button>}
                      {(r.status === 'open' || r.status === 'acknowledged') && <Button variant="teal" className="!px-3 !py-1 !text-xs" onClick={() => change(r.id, 'awaiting')}>Mark fixed</Button>}
                      {r.status === 'awaiting' && <span className="text-[0.6875rem] text-muted">waiting for citizens · <button className="underline" onClick={() => change(r.id, 'resolved')}>confirm</button></span>}
                      {r.status === 'resolved' && (
                        <>
                          <Button variant="outline" className="!px-3 !py-1 !text-xs mr-1" onClick={() => change(r.id, 'cleared')}>Clear</Button>
                          <Button variant="outline" className="!px-3 !py-1 !text-xs" onClick={() => change(r.id, 'open')}>Reopen</Button>
                        </>
                      )}
                      {r.status === 'cleared' && <Button variant="outline" className="!px-3 !py-1 !text-xs" onClick={() => change(r.id, 'open')}>Reopen</Button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
