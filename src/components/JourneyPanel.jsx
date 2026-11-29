import { useEffect, useMemo, useState } from 'react'
import { HELPLINES } from '../data/helpPoints.js'
import { createShare, updateShare, revokeShare } from '../lib/journey.js'
import { announce } from '../lib/a11y.js'
import { t } from '../lib/i18n.js'

// Four checkpoints at 25 / 50 / 75 / 100% of the route geometry.
export const checkpointsFor = (route) =>
  [0.25, 0.5, 0.75, 1].map((f) => {
    const i = Math.round(f * (route.coords.length - 1))
    return { lat: route.coords[i][0], lng: route.coords[i][1], dist: Math.round(route.distance * f) }
  })

// Google Maps Directions URL (official "dir" API). The first three checkpoints become waypoints
// so Google follows the route the user picked rather than its own fastest path.
export function gmapsUrl(a, b, cps) {
  const wp = cps.slice(0, 3).map((c) => `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`).join('|')
  return `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&travelmode=walking&waypoints=${encodeURIComponent(wp)}`
}

const fmtDist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`)
const fmtClock = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

const Sec = ({ title, right, children }) => (
  <section className="rounded-[22px] bg-white/90 p-4">
    <div className="flex items-center justify-between gap-2 mb-2">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {right}
    </div>
    {children}
  </section>
)

const Small = ({ children, ...p }) => (
  <button {...p} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${p.className || 'bg-plum-100 text-ink'}`}>{children}</button>
)

export default function JourneyPanel({ route, routeLabel, from, to, progress, setProgress, onClose, autoStartTimer }) {
  const cps = useMemo(() => checkpointsFor(route), [route])
  const total = cps.length
  const arrived = progress >= total

  // Simulated movement between checkpoints.
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    if (progress >= total) { setPlaying(false); return }
    const id = setTimeout(() => setProgress((p) => Math.min(total, p + 1)), 2500)
    return () => clearTimeout(id)
  }, [playing, progress, total, setProgress])

  // Check-in timer. Demo mode uses 15 seconds so the escalation preview can be shown live.
  const [demo, setDemo] = useState(true)
  const interval = demo ? 15 : 600
  const [timerOn, setTimerOn] = useState(!!autoStartTimer)
  const [left, setLeft] = useState(interval)
  useEffect(() => { setLeft(interval) }, [interval])
  useEffect(() => { setLeft(interval) }, [progress]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!timerOn || arrived || left <= 0) return
    const id = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(id)
  }, [timerOn, left, arrived])
  const due = timerOn && !arrived && left <= 0

  useEffect(() => { if (progress > 0) announce(progress >= total ? t('arrived') : `${t('checkpoint')} ${progress}/${total}`) }, [progress, total])
  useEffect(() => { if (due) announce(t('checkin_due')) }, [due])

  // Trusted-contact share link: consent first, expiry, revoke. Ending the journey deletes it.
  const [consent, setConsent] = useState(false)
  const [name, setName] = useState('')
  const [hours, setHours] = useState(1)
  const [share, setShare] = useState(null)
  const [copied, setCopied] = useState('')
  useEffect(() => {
    if (share) updateShare(share, { idx: progress, status: progress >= total ? 'arrived' : 'active', checkin_due: due })
  }, [share, progress, due, total])
  useEffect(() => () => { if (share) revokeShare(share) }, [share])
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
  const link = share ? `${window.location.origin}${base}share/${share.token}` : ''
  const copy = async (text, key) => {
    try { await navigator.clipboard.writeText(text) } catch { /* clipboard may be blocked */ }
    setCopied(key)
    setTimeout(() => setCopied(''), 1800)
  }

  const where = progress === 0 ? t('at_start') : `${t('checkpoint')} ${progress}/${total} · ${fmtDist(cps[progress - 1].dist)}`
  const pocketText = [
    'SENTRA POCKET CARD',
    ...HELPLINES.map((h) => `${h.num.padEnd(5)} ${h.label}`),
    `Walk: ${from.name} to ${to.name}`,
    `${routeLabel}, ${fmtDist(Math.round(route.distance))}`,
  ].join('\n')

  return (
    <aside aria-label={t('journey_title')} className="absolute z-[1050] right-3 top-3 bottom-3 w-[384px] max-md:left-3 max-md:w-auto max-md:top-auto max-md:max-h-[78%] overflow-y-auto rounded-[28px] bg-[#f7f6ef]/95 soft p-3 space-y-3">
      <div className="flex items-start justify-between gap-2 px-1 pt-1">
        <div>
          <h2 className="text-lg font-semibold text-ink">{t('journey_title')}</h2>
          <div className="text-xs text-muted">{from.name} → {to.name} · {routeLabel}</div>
        </div>
        <button onClick={onClose} className="rounded-full bg-ink text-white px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">{t('end_journey')}</button>
      </div>

      <Sec
        title={`${t('checkpoint')}s`}
        right={<span className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${arrived ? 'bg-lime-300 text-ink' : 'bg-plum-100 text-ink'}`}>{arrived ? t('arrived').split('.')[0] : where}</span>}
      >
        <ol className="space-y-1.5">
          {cps.map((c, k) => {
            const n = k + 1
            const done = n <= progress
            const next = n === progress + 1
            return (
              <li key={n} className="flex items-center gap-3 text-sm">
                <span className={`num h-7 w-7 shrink-0 rounded-full grid place-items-center text-xs font-semibold ${done ? 'bg-brand-500 text-white' : next ? 'bg-lime-300 text-ink' : 'bg-plum-100 text-muted'}`}>{n}</span>
                <span className={done ? 'text-ink' : 'text-muted'}>{t('checkpoint')} {n} · {fmtDist(c.dist)}{n === total ? ` · ${to.name}` : ''}</span>
              </li>
            )
          })}
        </ol>
        <div className="mt-3 flex gap-1.5">
          <Small onClick={() => setPlaying((p) => !p)} disabled={arrived} className="bg-ink text-white">{playing ? t('pause') : t('play')}</Small>
          <Small onClick={() => setProgress((p) => Math.min(total, p + 1))} disabled={arrived}>{t('next')}</Small>
          <Small onClick={() => { setPlaying(false); setProgress(0) }}>{t('reset')}</Small>
        </div>
        <div className="mt-2 text-[0.6875rem] text-muted">{t('simulated')}</div>
      </Sec>

      <Sec
        title={t('checkin')}
        right={
          <div role="group" aria-label="Timer mode" className="flex rounded-full bg-plum-100 p-0.5">
            <button aria-pressed={demo} onClick={() => setDemo(true)} className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${demo ? 'bg-ink text-white' : 'text-ink'}`}>{t('demo_mode')}</button>
            <button aria-pressed={!demo} onClick={() => setDemo(false)} className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${!demo ? 'bg-ink text-white' : 'text-ink'}`}>{t('real_mode')}</button>
          </div>
        }
      >
        {!timerOn ? (
          <Small onClick={() => { setLeft(interval); setTimerOn(true) }} disabled={arrived} className="bg-brand-500 text-white">{t('start_timer')}</Small>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className={`num text-3xl font-semibold ${due ? 'text-rose-600' : 'text-ink'}`} aria-live="off">{arrived ? '—' : fmtClock(left)}</div>
            <Small onClick={() => setLeft(interval)} disabled={arrived} className="bg-lime-300 text-ink !px-5 !py-2.5 !text-sm">{t('im_ok')}</Small>
          </div>
        )}
        <div className="mt-2 text-[0.6875rem] text-muted">{t('checkin_note')}</div>
        {due && (
          <div className="mt-3 rounded-2xl border-2 border-dashed border-rose-300 bg-rose-50 p-3" role="alert">
            <div className="text-xs font-semibold text-rose-700">{t('checkin_due')} · {t('escalation_preview')}</div>
            <p className="mt-1.5 text-xs text-ink">
              If there is still no response within 2 minutes, {share ? (share.name || 'your contact') : 'a trusted contact (if you shared a link)'} would receive:
            </p>
            <blockquote className="mt-1.5 rounded-xl bg-white p-2.5 text-xs text-ink">
              The person who shared this link has not checked in. Last progress: {where} on the walk from {from.name} to {to.name}. This is approximate progress, not live location. Try calling them first. If you are worried, call 112.
            </blockquote>
          </div>
        )}
      </Sec>

      <Sec title={t('share')}>
        {!share ? (
          <div className="space-y-2">
            <label className="block">
              <span className="text-[0.6875rem] font-semibold text-muted ml-1">{t('contact_name')}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="mt-0.5 w-full rounded-full bg-plum-100/60 px-4 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-400" />
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[0.6875rem] font-semibold text-muted ml-1">{t('expires_in')}</span>
              {[1, 3].map((h) => (
                <button key={h} aria-pressed={hours === h} onClick={() => setHours(h)} className={`rounded-full px-3 py-1 text-xs font-semibold ${hours === h ? 'bg-ink text-white' : 'bg-plum-100 text-ink'}`}>{h} h</button>
              ))}
            </div>
            <label className="flex items-start gap-2 text-xs text-ink">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#1f9e95]" />
              <span>{t('share_consent')}</span>
            </label>
            <Small
              disabled={!consent}
              onClick={async () => setShare(await createShare({ name: name.trim(), from: from.name, to: to.name, route: routeLabel, total, hours }))}
              className="bg-brand-500 text-white"
            >
              {t('create_link')}
            </Small>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="rounded-2xl bg-plum-100 px-3 py-2 text-xs font-mono text-ink break-all">{link}</div>
            <div className="text-[0.6875rem] text-muted">
              Expires {new Date(share.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · checkpoint progress only{share.local ? ' · offline mode: opens on this device only' : ' · opens on any device'}
            </div>
            <div className="flex gap-1.5">
              <Small onClick={() => copy(link, 'link')} className="bg-ink text-white">{copied === 'link' ? t('copied') : t('copy')}</Small>
              <a href={link} target="_blank" rel="noopener noreferrer" className="rounded-full px-3.5 py-1.5 text-xs font-semibold bg-plum-100 text-ink">Open</a>
              <Small onClick={async () => { await revokeShare(share); setShare(null); setConsent(false); announce(t('revoked')) }} className="bg-rose-600 text-white">{t('revoke')}</Small>
            </div>
          </div>
        )}
      </Sec>

      <Sec title={t('pocket')} right={<button onClick={() => copy(pocketText, 'pocket')} className="text-xs font-semibold text-brand-600">{copied === 'pocket' ? t('copied') : t('copy')}</button>}>
        <pre className="whitespace-pre-wrap font-mono text-[0.6875rem] leading-relaxed text-ink bg-plum-100 rounded-2xl p-3">{pocketText}</pre>
        <div className="mt-2 flex gap-1.5">
          {HELPLINES.map((h) => (
            <a key={h.num} href={`tel:${h.num}`} aria-label={`${t('call')} ${h.num}, ${h.label}`} className="flex-1 text-center rounded-full bg-ink text-white text-sm py-2 font-semibold">{h.num}</a>
          ))}
        </div>
      </Sec>

      <a href={gmapsUrl(from, to, cps)} target="_blank" rel="noopener noreferrer" className="block text-center rounded-full bg-brand-500 text-white py-3 text-sm font-semibold">
        {t('navigate')}
      </a>
      <div className="text-[0.6875rem] text-muted text-center px-2 pb-1">{t('navigate_note')}</div>
    </aside>
  )
}
