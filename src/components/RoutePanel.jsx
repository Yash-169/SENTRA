import { useState } from 'react'
import { CATEGORIES, PLACES, isNightAt } from '../lib/constants.js'
import { FACTOR_KEYS, FACTOR_COLORS } from '../lib/score.js'
import { Button, Card, Chip } from './ui.jsx'
import { t } from '../lib/i18n.js'

const fmtDist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`)
const fmtTime = (s) => `${Math.max(1, Math.round(s / 60))} min`

const Field = ({ label, children }) => (
  <label className="block">
    <span className="text-[0.6875rem] font-semibold text-muted ml-1">{label}</span>
    {children}
  </label>
)

export default function RoutePanel({ from, to, setFrom, setTo, time, setTime, priorities, setPriorities, stepFree, onFind, loading }) {
  const [showPrefs, setShowPrefs] = useState(false)
  const night = isNightAt(time)
  const toggle = (k) => setPriorities(priorities.includes(k) ? priorities.filter((x) => x !== k) : [...priorities, k])
  const sel = (v, set, label) => (
    <select aria-label={label} value={v} onChange={(e) => set(e.target.value)} className="mt-0.5 w-full rounded-full bg-white px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-400">
      <option value="">{t('select')}</option>
      {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  )

  return (
    <Card className="w-full !p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-[0.9375rem] font-semibold text-ink">{t('plan')}</h2>
        <button onClick={() => { setFrom(to); setTo(from) }} className="text-xs font-medium text-brand-600">Swap</button>
      </div>
      <div className="space-y-2">
        <Field label={t('from')}>{sel(from, setFrom, t('from'))}</Field>
        <Field label={t('to')}>{sel(to, setTo, t('to'))}</Field>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <label className="flex items-center gap-2">
          <span className="text-[0.6875rem] font-semibold text-muted">{t('leaving')}</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-full bg-white px-3 py-1 text-sm text-ink focus:outline-none" />
        </label>
        <span className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${night ? 'bg-ink text-white' : 'bg-lime-300 text-ink'}`}>
          {night ? t('night') : t('day')}
        </span>
      </div>

      <button onClick={() => setShowPrefs((s) => !s)} aria-expanded={showPrefs} className="mt-3 w-full flex items-center justify-between text-xs text-muted">
        <span className="font-semibold">{t('prefs')} <span className="font-normal">· {priorities.length}/5</span></span>
        <span className="text-brand-600 font-medium">{showPrefs ? 'Hide' : 'Edit'}</span>
      </button>
      {showPrefs && (
        <>
          <div className="text-[0.6875rem] text-muted mt-1">{t('prefs_hint')}</div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {FACTOR_KEYS.map((k) => (
              <Chip key={k} active={priorities.includes(k)} aria-pressed={priorities.includes(k)} color={FACTOR_COLORS[k]} onClick={() => toggle(k)}>{t('f_' + k)}</Chip>
            ))}
          </div>
        </>
      )}
      {stepFree && <div className="mt-2 text-[0.6875rem] font-semibold text-brand-600">{t('stepfree_on')}</div>}

      <Button onClick={onFind} disabled={!from || !to || from === to || loading} className="w-full mt-3 !py-3">
        {loading ? t('finding') : t('compare')}
      </Button>
    </Card>
  )
}

const ringColor = (v) => (v >= 75 ? '#1f9e95' : v >= 50 ? '#d97706' : '#be123c')
const pillTone = (v, dark) =>
  dark ? 'bg-white/15 text-white' : v >= 75 ? 'bg-brand-50 text-brand-600' : v >= 50 ? 'bg-peach-100 text-amber-800' : 'bg-rose-50 text-rose-700'

export function ScoreRing({ value, dark, size = 56 }) {
  const r = (size - 8) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? 'rgba(255,255,255,.22)' : 'rgba(20,20,20,.12)'} strokeWidth="5" strokeDasharray="2 3" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={ringColor(value)} strokeWidth="5" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center num text-base font-semibold">{value}</div>
    </div>
  )
}

const Speaker = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
  </svg>
)

export function RouteCards({ routes, selected, setSelected, source, onClose, stepFree, onListen, speaking, canListen, onStartJourney }) {
  return (
    <div className="w-full">
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        {source !== 'live' && <span className="text-[0.6875rem] text-amber-800 bg-white/80 rounded-full px-3 py-1">Routing service unreachable, showing {source} routes.</span>}
        <span className="text-[0.6875rem] text-ink/75 bg-white/80 rounded-full px-3 py-1">{t('score_note')}</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
        {routes.map((r, i) => {
          const active = selected === i
          const letter = String.fromCharCode(65 + i)
          const hazards = Object.entries(r.counts).filter(([k]) => k !== 'help_point')
          return (
            <button
              key={i}
              onClick={() => setSelected(i)}
              aria-pressed={active}
              aria-label={`${t('route')} ${letter}. ${t('score')} ${r.score} / 100. ${fmtDist(r.distance)}, ${fmtTime(r.duration)}.`}
              className={`snap-start shrink-0 w-[292px] text-left rounded-[24px] p-4 transition soft ${active ? 'bg-ink text-white' : r.best ? 'bg-lime-300 text-ink' : 'bg-white/90 text-ink'} ${stepFree && !r.stepOk && !active ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center gap-3">
                <ScoreRing value={r.score} dark={active} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{t('route')} {letter}</span>
                    <span className={`text-xs ${active ? 'text-white/75' : 'text-muted'}`}>{fmtDist(r.distance)} · {fmtTime(r.duration)}</span>
                  </div>
                  <div className={`text-[0.6875rem] ${active ? 'text-white/70' : 'text-ink/60'}`}>{t('score')}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {r.best && <span className={`text-[0.625rem] font-semibold rounded-full px-2 py-0.5 ${active ? 'bg-lime-300 text-ink' : 'bg-white/80 text-ink'}`}>{t('best')}</span>}
                    {stepFree && !r.stepOk && <span className="text-[0.625rem] font-semibold rounded-full px-2 py-0.5 bg-rose-600 text-white">{t('not_stepfree')}</span>}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {FACTOR_KEYS.map((k) => (
                  <span key={k} className={`text-[0.625rem] font-medium rounded-full px-2 py-0.5 ${pillTone(r.sub[k], active)}`}>{t('f_' + k)} {r.sub[k]}</span>
                ))}
              </div>
              <div className={`mt-2 text-[0.6875rem] leading-snug ${active ? 'text-white/75' : 'text-ink/65'}`}>
                {hazards.length === 0 && r.police === 0
                  ? t('no_reports')
                  : [
                      ...hazards.map(([k, n]) => `${n} ${CATEGORIES[k].label.toLowerCase()}`),
                      ...(r.police ? [`${r.police} ${t('police_hits')}${r.police > 1 ? 's' : ''}`] : []),
                    ].join(' · ')}
              </div>
            </button>
          )
        })}
        <div className="shrink-0 flex flex-col gap-2 self-start">
          <button onClick={onStartJourney} className="rounded-full bg-ink text-white px-4 py-2.5 text-sm font-semibold soft whitespace-nowrap">{t('start_journey')}</button>
          {canListen && (
            <button onClick={onListen} aria-pressed={speaking} className="flex items-center gap-2 rounded-full bg-white text-ink px-4 py-2.5 text-sm font-semibold soft whitespace-nowrap">
              <Speaker />{speaking ? t('stop') : t('listen')}
            </button>
          )}
          <button onClick={onClose} aria-label={t('close')} className="h-9 w-9 rounded-full bg-white text-muted soft">×</button>
        </div>
      </div>
    </div>
  )
}
