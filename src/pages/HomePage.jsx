import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getReports, isActive } from '../lib/repo.js'
import { CATEGORIES, FIXED, WARDS, wardOf, cellKey, isPublic } from '../lib/constants.js'
import { Button, Card, CategoryDot, Gauge, SectionTitle, Stat, StatusBadge, ago, daysBetween } from '../components/ui.jsx'
import { t, useLang } from '../lib/i18n.js'

export default function HomePage() {
  useLang()
  const [rows, setRows] = useState([])
  useEffect(() => { getReports().then((r) => setRows(r.filter(isPublic))) }, [])

  const m = useMemo(() => {
    const active = rows.filter(isActive).filter((r) => r.category !== 'help_point')
    const open = active.filter((r) => !FIXED.has(r.status))
    const resolved = rows.filter((r) => r.status === 'resolved' && r.status_changed_at)
    const tta = resolved.map((r) => daysBetween(r.created_at, r.status_changed_at)).sort((a, b) => a - b)
    const byDay = Array(7).fill(0)
    for (const r of active) byDay[new Date(r.created_at).getDay()]++
    const cells = {}
    for (const r of open) { const k = cellKey(r.lat_cell, r.lng_cell); cells[k] = (cells[k] || 0) + 1 }
    const repeat = Object.values(cells).filter((n) => n >= 2).length
    const recent = [...active].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5)
    const wards = WARDS.map((w) => {
      const mine = active.filter((r) => wardOf(r.lat_cell, r.lng_cell).id === w.id)
      const o = mine.filter((r) => !FIXED.has(r.status)).length
      return { ...w, open: o, total: mine.length, pct: mine.length ? Math.round(((mine.length - o) / mine.length) * 100) : 0 }
    })
    return { open: open.length, resolved: resolved.length, median: tta.length ? tta[Math.floor(tta.length / 2)] : null, repeat, byDay, recent, wards, awaiting: active.filter((r) => r.status === 'awaiting').length }
  }, [rows])

  const max = Math.max(1, ...m.byDay)
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-ink tracking-tight">{t('hero_t1')} {t('hero_t2')}</h1>
            <p className="text-muted mt-1 max-w-2xl">{t('hero_p')}</p>
          </div>
          <div className="flex gap-2">
            <Link to="/map"><Button>{t('cta_map')}</Button></Link>
            <Link to="/scoreboard"><Button variant="ghost">{t('cta_board')}</Button></Link>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat tone="pink" label="Open reports" value={m.open} hint={`${m.awaiting} awaiting citizen confirmation`} />
          <Stat label="Resolved and confirmed" value={m.resolved} hint="citizens did not reopen" />
          <Stat label="Median time to action" value={m.median == null ? '–' : `${m.median} d`} hint="report to resolved" />
          <Stat label="Repeat hazard cells" value={m.repeat} hint="2+ open reports in one 100 m cell" />
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <SectionTitle right={<span className="text-xs text-muted">Last 30 days · by weekday</span>}>Report activity</SectionTitle>
            <div className="grid grid-cols-7 gap-3 items-end h-40">
              {m.byDay.map((n, i) => (
                <div key={i} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full max-w-[44px] rounded-full bg-brand-500" style={{ height: `${Math.max(8, (n / max) * 100)}%`, opacity: n ? 1 : 0.15 }} />
                  <span className="text-xs text-muted">{days[i]}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <SectionTitle>Ward progress</SectionTitle>
            <div className="space-y-4">
              {m.wards.map((w) => (
                <div key={w.id}>
                  <div className="flex items-center gap-3">
                    <Gauge value={w.pct} size={64} label={<span className="text-sm">{w.pct}%</span>} />
                    <div><div className="text-sm font-medium text-ink">{w.name}</div><div className="text-[11px] text-muted mt-0.5">{w.open} open of {w.total}</div></div>
                  </div>
                </div>
              ))}
            </div>
            <Link to="/scoreboard" className="block mt-4 text-sm font-medium text-brand-600">Full scoreboard →</Link>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <SectionTitle right={<Link to="/map" className="text-sm font-medium text-brand-600">Open map</Link>}>Recent reports</SectionTitle>
            <div className="divide-y divide-line">
              {m.recent.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5 gap-3">
                  <div className="min-w-0">
                    <div className="text-sm text-ink truncate"><CategoryDot category={r.category} />{CATEGORIES[r.category].label}<span className="text-muted"> · {r.note}</span></div>
                    <div className="text-xs text-muted mt-0.5 ml-4">{ago(r.created_at)} · {r.confirmations} confirmations · cell {cellKey(r.lat_cell, r.lng_cell)}</div>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <SectionTitle>How it works for her</SectionTitle>
            <ol className="space-y-3 text-sm">
              {[['Report', 'After a bad stretch on the walk home, tap the map and pick a category. Saved to a 100 m cell with no identity, expires automatically.'],
                ['Compare', 'Before leaving the library at 9 pm, compare routes by lighting, footpaths, active areas and help points.'],
                ['Hold to account', 'The campus or ward marks a fix. It stays grey until women who walk there confirm it. Two objections reopen it publicly.'],
                ['Escalate', 'Repeat cells become structured PMC Care complaints in one tap.']].map(([h, b], i) => (
                <li key={h} className="flex gap-3">
                  <span className="num h-7 w-7 shrink-0 rounded-full bg-lime-300 text-ink text-xs font-semibold grid place-items-center">{i + 1}</span>
                  <div><div className="font-medium text-ink">{h}</div><div className="text-muted text-xs mt-0.5">{b}</div></div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  )
}
