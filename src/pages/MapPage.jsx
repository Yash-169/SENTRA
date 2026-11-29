import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Polyline, Marker, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import { PUNE_CENTER, DEFAULT_ZOOM, PLACES, CATEGORIES, isNightAt, nowHHMM } from '../lib/constants.js'
import { getReports, addReport, confirmReport, stillBroken, flagReport, clearReport, isActive } from '../lib/repo.js'
import { getRoutes } from '../lib/routing.js'
import { conditionScore, FACTOR_KEYS } from '../lib/score.js'
import HazardLayer, { ClickCapture, PoliceLayer, HelpDirectoryLayer, FocusHelp, Invalidate } from '../components/HazardLayer.jsx'
import ReportSheet from '../components/ReportSheet.jsx'
import RoutePanel, { RouteCards } from '../components/RoutePanel.jsx'
import JourneyPanel, { checkpointsFor } from '../components/JourneyPanel.jsx'
import { t, useLang, getLang } from '../lib/i18n.js'
import { useA11y, announce, speak, stopSpeaking, canSpeak } from '../lib/a11y.js'

const pin = (color, label) =>
  L.divIcon({
    className: '',
    html: `<div style="display:flex;flex-direction:column;align-items:center"><div style="background:${color};color:#fff;font-weight:700;font-size:11px;padding:2px 8px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,.2)">${label}</div><div style="width:10px;height:10px;border-radius:50%;background:${color};border:2px solid #fff;margin-top:2px"></div></div>`,
    iconSize: [40, 34],
    iconAnchor: [20, 34],
  })

const cpIcon = (n, done) =>
  L.divIcon({
    className: '',
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${done ? '#1f9e95' : '#fff'};color:${done ? '#fff' : '#141414'};border:2px solid #1f9e95;display:grid;place-items:center;font-size:11px;font-weight:700">${n}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  })

const youIcon = L.divIcon({
  className: '',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#141414;border:4px solid #e4ff5c;box-shadow:0 0 0 6px rgba(228,255,92,.35)"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

// Fit only when a new set of routes arrives, not on every score change.
function FitRoutes({ raw, animate, rightPad }) {
  const map = useMap()
  useEffect(() => {
    if (!raw?.length) return
    const desktop = window.innerWidth >= 768
    map.fitBounds(L.latLngBounds(raw.flatMap((r) => r.coords)), {
      paddingTopLeft: [40, 70],
      paddingBottomRight: [desktop ? rightPad : 20, desktop ? 240 : 320],
      animate,
    })
  }, [raw, map, animate, rightPad])
  return null
}

const Toggle = ({ on, onClick, color, children }) => (
  <button onClick={onClick} aria-pressed={on} className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${on ? 'bg-white text-ink soft' : 'bg-white/50 text-muted'}`}>
    <span className="h-2 w-2 rounded-full" style={{ background: on ? color : '#cfd5d0' }} />{children}
  </button>
)

const letter = (i) => String.fromCharCode(65 + i)

function routeSpeech(r, i) {
  const lang = getLang()
  const km = (r.distance / 1000).toFixed(1)
  const min = Math.max(1, Math.round(r.duration / 60))
  const score = lang === 'en' ? `${t('score')} ${r.score} ${t('out_of')}` : `${t('score')} ${t('out_of')} ${r.score}`
  const factors = FACTOR_KEYS.map((k) => `${t('f_' + k)} ${r.sub[k]}`).join(', ')
  return `${t('route')} ${letter(i)}. ${km} ${t('km')}, ${min} ${t('minutes')}. ${score}. ${factors}. ${t('spoken_disclaimer')}`
}

export default function MapPage() {
  useLang()
  const a11y = useA11y()
  const [params] = useSearchParams()
  const focusId = params.get('focus')
  const [reports, setReports] = useState([])
  const [reportMode, setReportMode] = useState(false)
  const [pending, setPending] = useState(null)
  const [toast, setToast] = useState('')
  const [from, setFrom] = useState('mitwpu')
  const [to, setTo] = useState('vanaz')
  const [time, setTime] = useState(nowHHMM())
  const [priorities, setPriorities] = useState([])
  const [show, setShow] = useState({ reports: true, help: true, police: false })
  const [loading, setLoading] = useState(false)
  const [raw, setRaw] = useState(null)
  const [source, setSource] = useState('live')
  const [selected, setSelected] = useState(0)
  const [panelOpen, setPanelOpen] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const [journey, setJourney] = useState(false)
  const [progress, setProgress] = useState(0)
  const autoSelect = useRef(false)

  const reload = async () => setReports((await getReports()).filter(isActive))
  useEffect(() => { reload() }, [])
  useEffect(() => () => stopSpeaking(), [])
  const flash = (m) => { setToast(m); announce(m); setTimeout(() => setToast(''), 2800) }

  const routes = useMemo(() => {
    if (!raw) return null
    const opts = { night: isNightAt(time), priorities, stepFree: a11y.stepFree }
    const scored = raw.map((r) => ({ ...r, ...conditionScore(r, reports, opts) }))
    const max = Math.max(...scored.map((r) => r.score))
    return scored.map((r) => ({ ...r, best: r.score === max, stepOk: r.sub.stepfree >= 60 }))
  }, [raw, reports, priorities, time, a11y.stepFree])

  // Pick the best route once per comparison; announce score changes to screen readers.
  useEffect(() => {
    if (!routes) return
    if (autoSelect.current) { setSelected(Math.max(0, routes.findIndex((r) => r.best))); autoSelect.current = false }
    const best = routes.findIndex((r) => r.best)
    announce(`${routes.map((r, i) => `${t('route')} ${letter(i)}: ${r.score} / 100`).join('. ')}. ${t('best')}: ${t('route')} ${letter(best)}.`)
  }, [routes])

  const find = async () => {
    const a = PLACES.find((p) => p.id === from), b = PLACES.find((p) => p.id === to)
    setLoading(true)
    stopSpeaking(); setSpeaking(false); setJourney(false); setProgress(0)
    const res = await getRoutes(a, b)
    autoSelect.current = true
    setRaw(res.routes); setSource(res.source); setLoading(false); setPanelOpen(false)
  }

  // Demo deep links: ?demo=1 runs the night comparison, &journey=1 also opens the companion with check-ins running.
  useEffect(() => {
    if (!params.get('demo')) return
    setTime('21:00')
    find().then(() => { if (params.get('journey')) { setJourney(true) } })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (data) => { await addReport(data); setPending(null); await reload(); flash(t('submitted')) }
  const confirm = async (id) => { await confirmReport(id); await reload(); flash('Confirmation added.') }
  const broken = async (id) => {
    const { reopened } = await stillBroken(id)
    await reload()
    flash(reopened ? 'Reopened. The institution is notified publicly.' : 'Noted. One more vote reopens this report.')
  }
  const flag = async (id) => {
    const res = await flagReport(id)
    await reload()
    flash(res.already ? 'You already flagged this report.' : res.queued ? 'Sent back to moderation. It no longer affects routes.' : t('flagged'))
  }
  const clear = async (id) => {
    const res = await clearReport(id)
    await reload()
    flash(res.already ? t('clear_already') : res.cleared ? t('clear_done') : t('clear_voted'))
  }

  const listen = () => {
    if (speaking) { stopSpeaking(); setSpeaking(false); return }
    const r = routes?.[selected]
    if (!r) return
    setSpeaking(speak(routeSpeech(r, selected), getLang(), () => setSpeaking(false)))
  }

  const A = PLACES.find((p) => p.id === from), B = PLACES.find((p) => p.id === to)
  const current = routes?.[selected]
  const cps = useMemo(() => (journey && current ? checkpointsFor(current) : []), [journey, current])
  const youAt = journey && current ? (progress === 0 ? [A.lat, A.lng] : [cps[progress - 1].lat, cps[progress - 1].lng]) : null

  return (
    <div className="absolute inset-0">
      <MapContainer center={PUNE_CENTER} zoom={DEFAULT_ZOOM} style={{ position: 'absolute', inset: 0 }} zoomControl={false} zoomAnimation={!a11y.motion} fadeAnimation={!a11y.motion} markerZoomAnimation={!a11y.motion}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ZoomControl position="bottomright" />
        <Invalidate />
        <ClickCapture onClick={(ll) => { if (reportMode) { setPending(ll); setReportMode(false) } }} />
        <HazardLayer reports={reports} onConfirm={confirm} onStillBroken={broken} onFlag={flag} onClear={clear} show={show} />
        <HelpDirectoryLayer show={show.help} exclude={focusId} />
        {focusId && <FocusHelp id={focusId} animate={!a11y.motion} />}
        <PoliceLayer show={show.police} />
        {routes && routes.map((r, i) => (
          <Polyline key={i} positions={r.coords} eventHandlers={{ click: () => setSelected(i) }}
            pathOptions={{ color: i === selected ? '#1f9e95' : '#9c9c98', weight: i === selected ? 7 : 5, opacity: i === selected ? 1 : 0.6, lineCap: 'round' }} />
        ))}
        {raw && <FitRoutes raw={raw} animate={!a11y.motion} rightPad={journey ? 420 : 40} />}
        {routes && A && <Marker position={[A.lat, A.lng]} icon={pin('#141414', 'Start')} zIndexOffset={500} />}
        {routes && B && <Marker position={[B.lat, B.lng]} icon={pin('#1f9e95', 'End')} zIndexOffset={500} />}
        {cps.map((c, k) => <Marker key={`cp${k}`} position={[c.lat, c.lng]} icon={cpIcon(k + 1, k + 1 <= progress)} zIndexOffset={600} />)}
        {youAt && <Marker position={youAt} icon={youIcon} zIndexOffset={800} />}
        {pending && <Marker position={pending} icon={pin('#d97706', 'Here')} />}
      </MapContainer>

      {!journey && (
        <>
          <div className="absolute z-[1000] top-3 right-3 flex gap-1.5 flex-wrap justify-end">
            <Toggle on={show.reports} color="#be123c" onClick={() => setShow({ ...show, reports: !show.reports })}>{t('l_reports')}</Toggle>
            <Toggle on={show.help} color="#1f9e95" onClick={() => setShow({ ...show, help: !show.help })}>{t('l_help')}</Toggle>
            <Toggle on={show.police} color="#dc2626" onClick={() => setShow({ ...show, police: !show.police })}>{t('l_police')}</Toggle>
          </div>

          <div className="hidden md:flex absolute z-[1000] bottom-6 right-16 flex-col gap-1 rounded-[20px] bg-white/85 soft px-3.5 py-2.5 text-[0.6875rem] text-muted">
            {Object.entries(CATEGORIES).filter(([k]) => k !== 'other').map(([k, c]) => (
              <div key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.label}</div>
            ))}
            <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#b3bab5]" />Marked fixed</div>
            <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-muted bg-white" />{t('pending_review')}</div>
            <div className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-[4px] bg-brand-500 text-white text-[0.5625rem] font-bold grid place-items-center">+</span>{t('help_title')}</div>
            <div className="flex items-center gap-1.5"><span className="h-4 w-4 rounded-full bg-ink text-white text-[0.5625rem] grid place-items-center">5</span>Group, click to zoom</div>
          </div>

          <button
            onClick={() => { setReportMode((m) => !m); setPending(null) }}
            className={`absolute z-[1000] right-3 ${routes ? 'bottom-[22rem]' : 'bottom-24'} md:bottom-auto md:top-14 md:right-3 rounded-full px-5 py-3 text-sm font-semibold soft transition ${reportMode ? 'bg-lime-300 text-ink' : 'bg-ink text-white hover:bg-plum-500'}`}
          >
            {reportMode ? t('tap_map') : '+ ' + t('report')}
          </button>
        </>
      )}

      {/* Planner */}
      <div className={`absolute z-[1000] left-0 right-0 bottom-0 md:bottom-auto md:top-3 md:left-3 md:right-auto md:w-[360px] p-3 md:p-0 transition-transform ${panelOpen ? '' : 'translate-y-[calc(100%-52px)] md:translate-y-0'}`}>
        {!panelOpen && (
          <button onClick={() => setPanelOpen(true)} className="hidden md:flex items-center gap-2 rounded-full bg-white soft px-4 py-2.5 text-sm font-semibold text-ink">
            {A?.name.split(',')[0]} → {B?.name.split(',')[0]} <span className="text-muted font-normal">· edit</span>
          </button>
        )}
        <div className={!panelOpen ? 'md:hidden' : ''}>
          <button onClick={() => setPanelOpen((o) => !o)} className="md:hidden mx-auto mb-2 block h-1 w-10 rounded-full bg-plum-300" aria-label="Toggle planner" />
          <RoutePanel from={from} to={to} setFrom={setFrom} setTo={setTo} time={time} setTime={setTime}
            priorities={priorities} setPriorities={setPriorities} stepFree={a11y.stepFree} onFind={find} loading={loading} />
        </div>
      </div>

      {routes && !journey && (
        <div className="absolute z-[1000] left-3 right-3 bottom-16 md:bottom-6 md:left-3 md:right-auto md:max-w-[1000px]">
          <RouteCards
            routes={routes} selected={selected} setSelected={(i) => { setSelected(i); stopSpeaking(); setSpeaking(false) }} source={source}
            stepFree={a11y.stepFree} canListen={canSpeak()} speaking={speaking} onListen={listen}
            onStartJourney={() => { stopSpeaking(); setSpeaking(false); setProgress(0); setJourney(true) }}
            onClose={() => { setRaw(null); setPanelOpen(true); stopSpeaking(); setSpeaking(false) }}
          />
        </div>
      )}

      {journey && current && (
        <JourneyPanel
          route={current} routeLabel={`${t('route')} ${letter(selected)}`} from={A} to={B}
          progress={progress} setProgress={setProgress} autoStartTimer={!!params.get('journey')}
          onClose={() => { setJourney(false); setProgress(0) }}
        />
      )}

      {pending && (
        <div className="absolute inset-0 z-[1100] bg-ink/30 flex items-end md:items-center justify-center p-3">
          <ReportSheet latlng={pending} onSubmit={submit} onCancel={() => setPending(null)} />
        </div>
      )}
      {toast && <div className="absolute z-[1200] top-3 left-1/2 -translate-x-1/2 rounded-full bg-ink text-white text-sm font-medium px-4 py-2 shadow-lg">{toast}</div>}
    </div>
  )
}
