import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Polyline, CircleMarker } from 'react-leaflet'
import Scene from '../twin/Scene.jsx'
import { SCENARIOS, ACTIONS, TYPE_META, STATUS, ROUTES, GEO, OPEN } from '../twin/data.js'
import { initialAssets, scoreAll, applyAction, transition, metrics } from '../twin/sim.js'
import { STORIES } from '../twin/stories.js'
import { useA11y } from '../lib/a11y.js'
import { useLang } from '../lib/i18n.js'

// Simulation Twin. Purple/blue accents and translucent panels are intentional here: the 3D view is
// the focus, so UI sits over it in a few compact panels rather than on the app's lime/teal canvas.
const Dark = ({ children, className = '' }) => <div className={`rounded-2xl bg-[#111827]/82 text-white backdrop-blur-md shadow-xl shadow-black/25 ${className}`}>{children}</div>
const Light = ({ children, className = '' }) => <div className={`rounded-2xl bg-white/94 text-[#1a1530] backdrop-blur shadow-xl shadow-black/10 ${className}`}>{children}</div>
const H = ({ children }) => <div className="text-[0.625rem] font-semibold uppercase tracking-wider text-[#8b86a3] mb-1.5">{children}</div>
const Sw = ({ on, onClick, children }) => (
  <button role="switch" aria-checked={on} onClick={onClick} className="w-full flex items-center justify-between py-1 text-[0.8125rem]">
    <span>{children}</span>
    <span className={`relative h-4.5 w-8 rounded-full transition ${on ? 'bg-[#7c3aed]' : 'bg-[#d6d2e6]'}`} style={{ height: 18 }}><span className="absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-all" style={{ left: on ? 16 : 2 }} /></span>
  </button>
)
const Sun = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
const Moon = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
const People = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20a6 6 0 0 1 12 0M14 20a4.5 4.5 0 0 1 7 0" /></svg>
const ICONS = { day: <Sun />, night: <Moon />, low: <People /> }

export default function TwinPage() {
  useLang()
  const a11y = useA11y()
  const [params] = useSearchParams()
  const [scenario, setScenario] = useState(() => (SCENARIOS[params.get('scenario')] ? params.get('scenario') : 'night'))
  const [base] = useState(() => initialAssets())
  const [assets, setAssets] = useState(() => initialAssets())
  const [enabled, setEnabled] = useState({ streetlight: true, footpath: true, isolated: true, signage: true, hazard: true })
  const [layers, setLayers] = useState({ streetlights: true, reports: true, isolated: true, routes: true, pedestrians: true })
  const [selectedRoute, setSelectedRoute] = useState('A')
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [log, setLog] = useState([])
  const [tab, setTab] = useState(null) // layers | infra | analytics | stories
  const [story, setStory] = useState(null) // { id, step }
  const [auto, setAuto] = useState(false)
  const [compact, setCompact] = useState(false)

  const scores = useMemo(() => scoreAll(assets, scenario, enabled), [assets, scenario, enabled])
  const m = useMemo(() => metrics(assets, base, scenario, enabled), [assets, base, scenario, enabled])
  const route = ROUTES.find((r) => r.id === selectedRoute)
  const sel = scores.find((s) => s.id === selectedRoute)
  const selBefore = m.before.find((s) => s.id === selectedRoute)
  const liveAsset = selectedAsset ? assets.find((a) => a.id === selectedAsset.id) : null
  const sc = SCENARIOS[scenario]
  const delta = selBefore && sel ? selBefore.score - sel.score : 0
  const pct = selBefore?.score ? Math.round((delta / selBefore.score) * 100) : 0

  const note = (t) => setLog((l) => [t, ...l].slice(0, 4))
  const act = (type) => {
    setAssets((cur) => {
      const { assets: next, target } = applyAction(cur, type, route)
      if (!target) { note(`No open ${TYPE_META[type].label.toLowerCase()} left.`); return cur }
      setSelectedAsset(target)
      note(`${TYPE_META[type].action}: ${target.id} → awaiting citizen confirmation.`)
      return next
    })
  }
  const move = (id, to) => { setAssets((a) => transition(a, id, to)); note(`${id} → ${STATUS[to].label}.`) }
  const reset = () => { setAssets(initialAssets()); setSelectedAsset(null); setLog([]) }

  // API handed to story steps.
  const api = useRef(null)
  api.current = {
    setScenario, selectRoute: setSelectedRoute, act, move, reset,
    focus: (id) => setSelectedAsset(id ? assets.find((a) => a.id === id) || base.find((a) => a.id === id) : null),
    layers: (p) => setLayers((l) => ({ ...l, ...p })), enable: (p) => setEnabled((e) => ({ ...e, ...p })),
  }
  const S = story ? STORIES.find((s) => s.id === story.id) : null
  const runStep = (id, step) => { const st = STORIES.find((s) => s.id === id); st.steps[step].do(api.current); setStory({ id, step }) }
  const startStory = (id) => { setAuto(false); setTab(null); setCompact(true); runStep(id, 0) }
  const next = () => { if (!S) return; if (story.step + 1 < S.steps.length) runStep(S.id, story.step + 1); else { setAuto(false) } }
  const back = () => { if (S && story.step > 0) { reset(); for (let i = 0; i <= story.step - 1; i++) S.steps[i].do(api.current); setStory({ id: S.id, step: story.step - 1 }) } }
  useEffect(() => { if (!auto || !S) return; if (story.step + 1 >= S.steps.length) { setAuto(false); return }; const t = setTimeout(next, 6000); return () => clearTimeout(t) }, [auto, story]) // eslint-disable-line
  const endStory = () => { setStory(null); setAuto(false); setCompact(false) }
  // ?story=fix&step=3 opens a story at a step (demo deep link).
  useEffect(() => {
    const id = params.get('story'); const st = STORIES.find((x) => x.id === id); if (!st) return
    const step = Math.min(st.steps.length - 1, Math.max(0, +(params.get('step') || 1) - 1))
    setTab(null); setCompact(true)
    for (let i = 0; i <= step; i++) st.steps[i].do(api.current)
    setStory({ id, step })
  }, []) // eslint-disable-line

  return (
    <div className="absolute inset-0 bg-[#0b0f1a]">
      <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-white/70 text-sm">Loading 3D corridor…</div>}>
        <Scene scenario={scenario} assets={assets} layers={layers} selectedRoute={selectedRoute} setSelectedRoute={setSelectedRoute} selectedAsset={selectedAsset} setSelectedAsset={setSelectedAsset} reducedMotion={a11y.motion} />
      </Suspense>

      {/* Top bar: corridor, scenario segmented control, tabs */}
      <div className="absolute z-10 top-3 left-3 right-3 flex items-start gap-2 pointer-events-none">
        <Dark className="px-4 py-2 pointer-events-auto">
          <div className="text-sm font-semibold leading-tight">MIT-WPU → Vanaz Metro</div>
          <div className="text-[0.625rem] text-white/60">Women’s safety twin · simulated demo data</div>
        </Dark>
        <Dark className="px-1.5 py-1.5 flex items-center gap-1 pointer-events-auto">
          {Object.values(SCENARIOS).map((s) => (
            <button key={s.id} aria-pressed={scenario === s.id} onClick={() => setScenario(s.id)} title={s.hint} className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${scenario === s.id ? 'bg-[#7c3aed] text-white' : 'text-white/75 hover:text-white'}`}>{ICONS[s.id]}{s.label} <span className="font-normal opacity-70">{s.time}</span></button>
          ))}
        </Dark>
        <div className="flex-1" />
        <Dark className="px-1.5 py-1.5 flex items-center gap-1 pointer-events-auto">
          {[['stories', 'Demo stories'], ['layers', 'Layers'], ['infra', 'Assets'], ['analytics', 'Analytics']].map(([k, l]) => (
            <button key={k} aria-pressed={tab === k} onClick={() => setTab(tab === k ? null : k)} className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${tab === k ? 'bg-white text-[#1a1530]' : k === 'stories' ? 'bg-[#7c3aed] text-white' : 'text-white/75 hover:text-white'}`}>{l}</button>
          ))}
          <button onClick={() => setCompact((c) => !c)} title="Hide panels" className="rounded-xl px-2.5 py-1.5 text-xs text-white/75 hover:text-white">{compact ? '▣' : '▢'}</button>
        </Dark>
      </div>
      <Dark className="absolute z-10 top-[3.6rem] left-3 px-3 py-1.5 text-[0.6875rem] text-white/70 max-w-sm">{sc.hint}</Dark>

      {/* Tab drawer (right, under top bar) */}
      {tab && (
        <Light className="absolute z-20 right-3 top-[3.6rem] w-80 p-4 max-h-[calc(100%-14rem)] overflow-y-auto">
          {tab === 'stories' && (<>
            <div className="font-semibold">Demo stories</div>
            <div className="text-xs text-[#8b86a3] mb-3">Scripted walkthroughs. Each step sets the twin and shows a caption. Use Next, or Auto to advance every 6 s.</div>
            <div className="space-y-2">
              {STORIES.map((s, i) => (
                <button key={s.id} onClick={() => startStory(s.id)} className="w-full text-left rounded-xl bg-[#f3f1fa] hover:bg-[#ebe7f7] p-3">
                  <div className="text-sm font-semibold"><span className="inline-grid place-items-center h-5 w-5 rounded-full bg-[#7c3aed] text-white text-[0.625rem] mr-2">{i + 1}</span>{s.title}</div>
                  <div className="text-xs text-[#5e5878] mt-1 ml-7">{s.blurb} · {s.steps.length} steps</div>
                </button>
              ))}
            </div>
          </>)}
          {tab === 'layers' && (<>
            <H>Show in scene</H>
            {[['routes', 'Routes'], ['streetlights', 'Streetlights'], ['reports', 'Reported hazards'], ['isolated', 'Isolated stretches'], ['pedestrians', 'Pedestrians']].map(([k, l]) => <Sw key={k} on={layers[k]} onClick={() => setLayers({ ...layers, [k]: !layers[k] })}>{l}</Sw>)}
            <H>Count in route score</H>
            {Object.entries(TYPE_META).map(([k, v]) => <Sw key={k} on={enabled[k]} onClick={() => setEnabled({ ...enabled, [k]: !enabled[k] })}><span className="inline-block h-2 w-2 rounded-full mr-2" style={{ background: v.color }} />{v.label}{v.night ? ' · night only' : ''}</Sw>)}
          </>)}
          {tab === 'infra' && (<>
            <H>Asset status</H>
            {Object.entries(STATUS).map(([k, v]) => <div key={k} className="flex items-center justify-between py-1 text-[0.8125rem]"><span><span className="inline-block h-2.5 w-2.5 rounded-full mr-2" style={{ background: v.color }} />{v.label}</span><span className="num font-semibold">{assets.filter((a) => a.status === k).length}</span></div>)}
            <H>Open on {route.name}</H>
            {sel.ids.length === 0 && <div className="text-xs text-[#8b86a3]">None under current scenario and filters.</div>}
            {sel.ids.map((id) => { const a = assets.find((x) => x.id === id); return <button key={id} onClick={() => setSelectedAsset(a)} className="w-full text-left py-1 text-[0.8125rem] hover:text-[#7c3aed]"><span className="inline-block h-2 w-2 rounded-full mr-2" style={{ background: TYPE_META[a.type].color }} />{a.id} · {a.label}</button> })}
            <div className="text-[0.625rem] text-[#8b86a3] mt-2">Hover any pole or marker in the scene for its ID, click to open it.</div>
          </>)}
          {tab === 'analytics' && (<>
            <H>Corridor analytics · simulated</H>
            {[['Open reports', m.open], ['Resolved', m.resolved], ['Resolution rate', `${m.rate}%`], ['Median time to action', m.median == null ? '–' : `${m.median} d`], ['Reopened by citizens', m.reopened], ['Repeat hazard cells', m.repeatCells], ['Awaiting citizen OK', m.awaiting], ['Simulated repairs', m.simulatedRepairs]].map(([l, v]) => <div key={l} className="flex justify-between py-1 text-[0.8125rem]"><span className="text-[#5e5878]">{l}</span><span className="num font-semibold">{v}</span></div>)}
          </>)}
        </Light>
      )}

      {/* Right: controls (hidden in compact/story mode) */}
      {!compact && !tab && (
        <Light className="absolute z-10 right-3 top-[3.6rem] w-64 p-4 space-y-3">
          <div>
            <H>Simulate on {route.name}</H>
            <div className="space-y-1">
              {ACTIONS.map((a) => { const left = assets.filter((x) => x.type === a.type && OPEN.has(x.status)).length; return (
                <button key={a.id} onClick={() => act(a.type)} disabled={!left} className="w-full flex items-center justify-between rounded-xl bg-[#7c3aed] disabled:bg-[#ece9f5] disabled:text-[#8b86a3] text-white px-3 py-1.5 text-[0.8125rem] font-semibold"><span>{a.label}</span><span className="num text-[0.6875rem] opacity-80">{left}</span></button>) })}
            </div>
            <button onClick={reset} className="mt-1.5 text-[0.6875rem] font-semibold text-[#7c3aed]">Reset simulation</button>
          </div>
          <div>
            <H>Route concern score · {route.name}</H>
            <div className="flex items-end gap-3"><div className="num text-4xl font-semibold leading-none">{sel.score}</div>{delta !== 0 && <div className={`num text-base font-semibold ${delta > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{delta > 0 ? '↓' : '↑'} {Math.abs(pct)}%</div>}</div>
            <div className="text-[0.6875rem] text-[#8b86a3] mt-1">{selBefore.score} before → {sel.score} after · {sel.count} relevant open reports</div>
            <div className="mt-1.5 h-1.5 rounded-full bg-[#eceaf3] overflow-hidden"><div className="h-full bg-[#7c3aed] rounded-full transition-all" style={{ width: `${selBefore.score ? Math.min(100, (sel.score / selBefore.score) * 100) : 0}%` }} /></div>
          </div>
          {log.length > 0 && <div className="text-[0.625rem] text-[#5e5878] space-y-0.5 border-t border-[#eceaf3] pt-2">{log.map((l, i) => <div key={i}>• {l}</div>)}</div>}
        </Light>
      )}

      {/* Asset card */}
      {liveAsset && (
        <Light className="absolute z-20 left-1/2 -translate-x-1/2 top-[6.5rem] w-80 p-4">
          <div className="flex items-start justify-between gap-2">
            <div><div className="text-[0.625rem] font-semibold uppercase tracking-wider text-[#8b86a3]">{TYPE_META[liveAsset.type].label} · {liveAsset.id}</div><div className="font-semibold">{liveAsset.label}</div></div>
            <button onClick={() => setSelectedAsset(null)} aria-label="Close" className="h-7 w-7 rounded-full bg-[#f1effa] text-sm">×</button>
          </div>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[0.8125rem]">
            <dt className="text-[#8b86a3]">Condition</dt><dd><span className="inline-block h-2.5 w-2.5 rounded-full mr-1.5" style={{ background: STATUS[liveAsset.status].color }} />{STATUS[liveAsset.status].label}</dd>
            <dt className="text-[#8b86a3]">Reports</dt><dd className="num">{liveAsset.reports}{liveAsset.reportedDaysAgo != null ? ` · first ${liveAsset.reportedDaysAgo} d ago` : ''}</dd>
            {liveAsset.note && <><dt className="text-[#8b86a3]">Note</dt><dd>{liveAsset.note}</dd></>}
            {liveAsset.reopened > 0 && <><dt className="text-[#8b86a3]">Reopened</dt><dd className="text-rose-600">{liveAsset.reopened}× by citizens</dd></>}
            <dt className="text-[#8b86a3]">Data</dt><dd>Simulated demo asset</dd>
          </dl>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {liveAsset.status === 'reported' && <button onClick={() => move(liveAsset.id, 'acknowledged')} className="rounded-full bg-[#f1effa] px-3 py-1.5 text-xs font-semibold">Acknowledge</button>}
            {OPEN.has(liveAsset.status) && <button onClick={() => move(liveAsset.id, 'awaiting')} className="rounded-full bg-[#7c3aed] text-white px-3 py-1.5 text-xs font-semibold">{TYPE_META[liveAsset.type].action}</button>}
            {liveAsset.status === 'awaiting' && <><button onClick={() => move(liveAsset.id, 'repaired')} className="rounded-full bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold">Citizen confirms fix</button><button onClick={() => move(liveAsset.id, 'reported')} className="rounded-full bg-rose-600 text-white px-3 py-1.5 text-xs font-semibold">Still broken</button></>}
            {liveAsset.status === 'repaired' && <button onClick={() => move(liveAsset.id, 'reported')} className="rounded-full bg-[#f1effa] px-3 py-1.5 text-xs font-semibold">Report again</button>}
          </div>
        </Light>
      )}

      {/* Bottom-left: routes, one line each */}
      <Light className="absolute z-10 left-3 bottom-3 w-[21rem] p-3">
        <div className="flex items-center justify-between px-1"><div className="text-sm font-semibold">Routes</div><span className="text-[0.625rem] text-[#8b86a3]">{sc.label} · {sc.time}</span></div>
        <div className="mt-1.5 space-y-1">
          {scores.map((s) => { const r = ROUTES.find((x) => x.id === s.id); const active = s.id === selectedRoute; return (
            <button key={s.id} onClick={() => setSelectedRoute(s.id)} aria-pressed={active} className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left ${active ? 'bg-[#f1effa] ring-1 ring-[#7c3aed]/30' : 'hover:bg-[#f7f6fb]'}`}>
              <span className="h-1.5 w-5 rounded-full shrink-0" style={{ background: r.color }} />
              <span className="num text-xl font-semibold w-8 text-center">{s.score}</span>
              <span className="flex-1 min-w-0">
                <span className="text-[0.8125rem] font-semibold">{r.name}</span><span className="text-[0.6875rem] text-[#8b86a3]"> · {(s.lengthM / 1000).toFixed(1)} km</span>
                <span className="block text-[0.6875rem] text-[#5e5878] truncate">{s.count} concern{s.count === 1 ? '' : 's'}{Object.keys(s.byType).length ? ' · ' + Object.entries(s.byType).map(([k, n]) => `${n} ${TYPE_META[k].label.toLowerCase()}`).join(', ') : ''}</span>
              </span>
              {s.fewest && <span className="rounded-full bg-emerald-100 text-emerald-700 text-[0.5625rem] font-semibold px-2 py-0.5 whitespace-nowrap">Fewer reported issues</span>}
            </button>) })}
        </div>
        <div className="text-[0.5625rem] text-[#8b86a3] mt-1.5 px-1">Information only, never a safety guarantee.</div>
      </Light>

      {/* Bottom-centre: story player or impact strip */}
      {story && S ? (
        <Dark className="absolute z-30 left-1/2 -translate-x-1/2 bottom-3 w-[min(44rem,calc(100%-46rem))] max-lg:w-[min(44rem,calc(100%-23rem))] px-5 py-3.5">
          <div className="flex items-center justify-between text-[0.6875rem] text-white/60"><span>Story {STORIES.indexOf(S) + 1} · {S.title}</span><span>Step {story.step + 1} of {S.steps.length}</span></div>
          <p className="mt-1 text-[0.9375rem] leading-snug">{S.steps[story.step].caption}</p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <button onClick={back} disabled={story.step === 0} className="rounded-full bg-white/10 disabled:opacity-30 px-3 py-1.5 text-xs font-semibold">Back</button>
            <button onClick={next} disabled={story.step + 1 >= S.steps.length} className="rounded-full bg-[#7c3aed] disabled:opacity-40 px-4 py-1.5 text-xs font-semibold">Next</button>
            <button onClick={() => setAuto((a) => !a)} aria-pressed={auto} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${auto ? 'bg-[#e4ff5c] text-[#1a1530]' : 'bg-white/10'}`}>{auto ? 'Auto · on' : 'Auto'}</button>
            <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden mx-2"><div className="h-full bg-[#a78bfa] transition-all" style={{ width: `${((story.step + 1) / S.steps.length) * 100}%` }} /></div>
            <span className="num text-xs text-white/70">{route.name} {sel.score}{delta ? <span className={delta > 0 ? 'text-emerald-300' : 'text-rose-300'}> {delta > 0 ? '↓' : '↑'}{Math.abs(pct)}%</span> : null}</span>
            <button onClick={endStory} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">Exit</button>
          </div>
        </Dark>
      ) : (
        <Dark className="absolute z-10 left-1/2 -translate-x-1/2 bottom-3 hidden lg:flex items-center gap-5 px-5 py-2.5 w-[min(40rem,calc(100%-46rem))]">
          <div className="min-w-0"><div className="text-xs font-semibold">Impact · simulated</div><div className="text-[0.625rem] text-white/60 whitespace-nowrap">{m.concernsBefore} → {m.concernsAfter} concerns</div></div>
          {[['Lights', m.repairsByType.streetlight], ['Footpaths', m.repairsByType.footpath], ['Signs', m.repairsByType.signage], ['Hazards', m.repairsByType.hazard], ['Awaiting OK', m.awaiting]].map(([l, v]) => <div key={l} className="text-center"><div className="num text-lg font-semibold leading-none">{v}</div><div className="text-[0.5625rem] text-white/60">{l}</div></div>)}
          <div className="ml-auto text-right"><div className="num text-lg font-semibold text-[#c4b5fd] leading-none">{m.reduction}%</div><div className="text-[0.5625rem] text-white/60">reduction</div></div>
        </Dark>
      )}

      {/* Bottom-right: mini map (hidden when panels compact) */}
      {!compact && (
        <div className="absolute z-10 right-3 bottom-3 w-52 h-36 rounded-2xl overflow-hidden shadow-xl shadow-black/20 border-2 border-white/80">
          <MapContainer center={[18.513, 73.8096]} zoom={14} zoomControl={false} dragging={false} scrollWheelZoom={false} doubleClickZoom={false} attributionControl={false} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Polyline positions={[GEO.start, [18.5125, 73.8125], [18.508, 73.8085], GEO.end]} pathOptions={{ color: '#7c3aed', weight: 4, dashArray: '6 6' }} />
            <CircleMarker center={GEO.start} radius={5} pathOptions={{ color: '#fff', fillColor: '#111827', fillOpacity: 1, weight: 2 }} />
            <CircleMarker center={GEO.end} radius={5} pathOptions={{ color: '#fff', fillColor: '#7c3aed', fillOpacity: 1, weight: 2 }} />
          </MapContainer>
          <div className="absolute top-1.5 left-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[0.625rem] font-semibold text-[#1a1530] z-[500]">Pune</div>
          <Link to="/map" className="absolute bottom-1.5 right-1.5 rounded-full bg-[#111827]/85 text-white px-2 py-0.5 text-[0.625rem] font-semibold z-[500]">2D map →</Link>
        </div>
      )}
    </div>
  )
}
