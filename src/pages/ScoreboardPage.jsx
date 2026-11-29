import { useEffect, useMemo, useState } from 'react'
import { WARDS, wardOf, FIXED, isPublic } from '../lib/constants.js'
import { getReports, isActive } from '../lib/repo.js'
import { Card, Gauge, daysBetween } from '../components/ui.jsx'
import { useLang } from '../lib/i18n.js'

// Public accountability view: one row per institution. This is the product's public face and
// the reason institutions subscribe: they see it before everyone else does.
export default function ScoreboardPage() {
  useLang()
  const [reports, setReports] = useState([])
  useEffect(() => { getReports().then((r) => setReports(r.filter(isPublic))) }, [])

  const rows = useMemo(() => WARDS.map((w) => {
    const mine = reports.filter((r) => r.category !== 'help_point' && wardOf(r.lat_cell, r.lng_cell).id === w.id)
    const active = mine.filter(isActive)
    const open = active.filter((r) => !FIXED.has(r.status))
    const resolved = mine.filter((r) => (r.status === 'resolved' || r.status === 'cleared') && r.status_changed_at)
    const tta = resolved.map((r) => daysBetween(r.created_at, r.status_changed_at)).sort((a, b) => a - b)
    const median = tta.length ? tta[Math.floor(tta.length / 2)] : null
    const oldest = open.length ? Math.max(...open.map((r) => daysBetween(r.created_at, new Date()))) : 0
    const reopened = mine.reduce((s, r) => s + (r.reopened_count || 0), 0)
    const total = open.length + resolved.length
    const rate = total ? Math.round((resolved.length / total) * 100) : 0
    return { ...w, open: open.length, resolved: resolved.length, median, oldest, reopened, rate }
  }).sort((a, b) => b.rate - a.rate || a.oldest - b.oldest), [reports])

  const Bar = ({ v, tone }) => (
    <div className="h-2 rounded-full bg-plum-100 overflow-hidden"><div className={`h-full rounded-full ${tone}`} style={{ width: `${v}%` }} /></div>
  )

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-5">
        <div>
          <h1 className="text-3xl font-semibold text-ink tracking-tight">Who is fixing what</h1>
          <p className="text-muted mt-1">Which ward office is fixing the hazards women reported on their routes, and how fast. Updated live from approved reports. Ward boundaries are approximate for the demo.</p>
        </div>

        <div className="space-y-3">
          {rows.map((w, i) => (
            <Card key={w.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`num h-10 w-10 rounded-full grid place-items-center font-semibold ${i === 0 ? 'bg-lime-300 text-ink' : 'bg-white text-ink'}`}>{i + 1}</div>
                  <div>
                    <div className="font-semibold text-ink">{w.name}</div>
                    <div className="text-xs text-muted">{w.resolved} resolved of {w.open + w.resolved} · {w.reopened} reopened by citizens</div>
                  </div>
                </div>
                <Gauge value={w.rate} size={96} sub="resolved" />
              </div>
              <div className="grid grid-cols-3 gap-3 mt-4 text-center">
                <div className="rounded-[20px] bg-white/80 py-3"><div className="num text-xl font-semibold text-ink">{w.open}</div><div className="text-[11px] text-muted">open</div></div>
                <div className="rounded-[20px] bg-white/80 py-3"><div className="num text-xl font-semibold text-ink">{w.median == null ? '–' : `${w.median} d`}</div><div className="text-[11px] text-muted">median time to action</div></div>
                <div className={`rounded-[20px] py-3 ${w.oldest > 20 ? 'bg-peach-300/50' : 'bg-white/80'}`}><div className={`num text-xl font-semibold ${w.oldest > 20 ? 'text-rose-700' : 'text-ink'}`}>{w.oldest} d</div><div className="text-[11px] text-muted">oldest unresolved</div></div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="text-sm text-muted">
          <b className="text-ink">How to read this.</b> Resolution rate counts only fixes that citizens did not reopen. "Reopened by citizens" is the number of times an institution marked something fixed and two or more people said it was not. Nothing here measures downloads or screen time.
        </Card>
      </div>
    </div>
  )
}
