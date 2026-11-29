import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import HomePage from './pages/HomePage.jsx'
import MapPage from './pages/MapPage.jsx'
import HelpPage from './pages/HelpPage.jsx'
import TwinPage from './pages/TwinPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ScoreboardPage from './pages/ScoreboardPage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import SharePage from './pages/SharePage.jsx'
import AccessibilityDrawer from './components/AccessibilityDrawer.jsx'
import DecoyScreen from './components/DecoyScreen.jsx'
import { t, useLang, setLang, LANGS } from './lib/i18n.js'
import { useAnnouncement } from './lib/a11y.js'

const I = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  map: <path d="M9 3 3 5.5v15L9 18l6 2.5 6-2.5v-15L15 5.5 9 3zm0 0v15m6-12.5v15" />,
  help: <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-14v8m-4-4h8" />,
  twin: <path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5m0 0 9-5m-9 5v10" />,
  board: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />,
  dash: <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6" />,
  about: <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-6v-5m0-3h.01" />,
  a11y: <><circle cx="12" cy="4.5" r="1.8" /><path d="M5 8.5 12 10l7-1.5M12 10v4m0 0-3 7m3-7 3 7" /></>,
  hide: <path d="M3 3l18 18M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a12.6 12.6 0 0 1-3.2 4.3M6.6 6.6A12.7 12.7 0 0 0 2 12c1 2.5 5 7 10 7a9.6 9.6 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
}
const Icon = ({ d, className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)

const Item = ({ to, icon, children, end }) => (
  <NavLink to={to} end={end} className={({ isActive }) =>
    `flex items-center gap-3 rounded-full pl-1.5 pr-4 py-1.5 text-sm transition ${isActive ? 'bg-lime-300 text-ink font-semibold' : 'text-muted hover:text-ink'}`}>
    {({ isActive }) => (<>
      <span className={`h-8 w-8 rounded-full grid place-items-center ${isActive ? 'bg-white' : 'bg-white/70 border border-line'}`}><Icon d={icon} /></span>
      {children}
    </>)}
  </NavLink>
)

const Tool = ({ icon, onClick, children }) => (
  <button onClick={onClick} className="w-full flex items-center gap-3 rounded-full pl-1.5 pr-4 py-1.5 text-sm text-muted hover:text-ink">
    <span className="h-8 w-8 rounded-full grid place-items-center bg-white/70 border border-line"><Icon d={icon} /></span>{children}
  </button>
)

const Logo = () => (
  <div className="flex items-center gap-2.5">
    <div className="h-10 w-10 rounded-full bg-brand-500 grid place-items-center">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-11a6 6 0 1 1 12 0c0 5.7-6 11-6 11z" /><circle cx="12" cy="10" r="2" /></svg>
    </div>
    <div className="leading-tight">
      <div className="font-semibold text-ink tracking-wide">SENTRA</div>
      <div className="text-[0.6875rem] text-muted">Safer journeys · Pune</div>
    </div>
  </div>
)

export default function App() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/share/')) {
    return <Routes><Route path="/share/:token" element={<SharePage />} /></Routes>
  }
  return <Shell />
}

function Shell() {
  const lang = useLang()
  const [params] = useSearchParams()
  const [drawer, setDrawer] = useState(params.get('panel') === 'a11y')
  const [hidden, setHidden] = useState(params.get('hide') === '1')
  const message = useAnnouncement()

  // Esc twice within 0.6 s hides; Esc returns from the decoy.
  useEffect(() => {
    let last = 0
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (hidden) { setHidden(false); return }
      const now = Date.now()
      if (now - last < 600) { setHidden(true); last = 0 } else last = now
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hidden])

  const LangSwitch = ({ className = '' }) => (
    <div role="group" aria-label={t('language')} className={`flex rounded-full bg-white/70 border border-line p-0.5 ${className}`}>
      {LANGS.map((l) => (
        <button key={l.id} lang={l.id} title={l.name} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}
          className={`flex-1 rounded-full px-2.5 py-1 text-xs font-semibold ${lang === l.id ? 'bg-ink text-white' : 'text-ink'}`}>
          {l.label}
        </button>
      ))}
    </div>
  )

  const NAV = [
    ['/', I.home, t('nav_home'), true],
    ['/map', I.map, t('nav_map')],
    ['/twin', I.twin, 'Simulation Twin'],
    ['/help', I.help, t('nav_help')],
    ['/scoreboard', I.board, t('nav_board')],
    ['/dashboard', I.dash, t('nav_dash')],
  ]

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[6000] focus:rounded-full focus:bg-ink focus:text-white focus:px-4 focus:py-2 focus:text-sm">{t('skip')}</a>

      <div className="h-dvh flex bg-canvas" inert={hidden || drawer ? true : undefined}>
        <aside className="hidden md:flex w-[248px] shrink-0 flex-col px-5 py-5 overflow-y-auto">
          <Logo />
          <div className="mt-7 text-[0.6875rem] font-semibold tracking-wide text-muted ml-2">MENU</div>
          <nav aria-label="Main" className="mt-2 space-y-1">
            {NAV.map(([to, icon, label, end]) => <Item key={to} to={to} icon={icon} end={end}>{label}</Item>)}
          </nav>
          <div className="mt-5 text-[0.6875rem] font-semibold tracking-wide text-muted ml-2">GENERAL</div>
          <div className="mt-2 space-y-1">
            <Item to="/about" icon={I.about}>{t('nav_about')}</Item>
            <Tool icon={I.a11y} onClick={() => setDrawer(true)}>{t('a11y')}</Tool>
            <Tool icon={I.hide} onClick={() => setHidden(true)}>{t('quick_hide')}</Tool>
          </div>
          <div className="mt-auto pt-4 space-y-3">
            <LangSwitch />
            <div className="rounded-[24px] bg-ink p-4 text-white">
              <div className="text-sm font-semibold">Women’s safety pilot</div>
              <div className="text-xs text-white/70 mt-1">Kothrud · Karve Nagar · Deccan. Built with and for women commuters and students.</div>
              <div className="mt-3 inline-block rounded-full bg-lime-300 text-ink text-[0.6875rem] font-semibold px-2.5 py-1">Sample data</div>
            </div>
          </div>
        </aside>

        <div className="flex-1 min-w-0 flex flex-col md:py-3 md:pr-3">
          <header className="md:hidden flex items-center justify-between gap-2 px-4 py-2.5 z-[1300]">
            <Logo />
            <div className="flex items-center gap-1.5">
              <button onClick={() => setDrawer(true)} aria-label={t('a11y')} className="h-9 w-9 rounded-full bg-white/80 grid place-items-center text-ink"><Icon d={I.a11y} /></button>
              <button onClick={() => setHidden(true)} aria-label={t('quick_hide')} className="h-9 w-9 rounded-full bg-ink grid place-items-center text-white"><Icon d={I.hide} /></button>
            </div>
          </header>
          <main id="main" tabIndex={-1} className="flex-1 min-h-0 relative wash md:rounded-[32px] overflow-hidden focus:outline-none">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/twin" element={<TwinPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/scoreboard" element={<ScoreboardPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <nav aria-label="Main" className="md:hidden grid grid-cols-6 bg-white/80 z-[1300]">
            {NAV.map(([to, icon, label, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[0.625rem] ${isActive ? 'text-ink font-semibold' : 'text-muted'}`}>
                <Icon d={icon} />{label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      <div role="status" aria-live="polite" className="sr-only">{message}</div>
      <AccessibilityDrawer open={drawer} onClose={() => setDrawer(false)} onQuickHide={() => { setDrawer(false); setHidden(true) }} />
      {hidden && <DecoyScreen onExit={() => setHidden(false)} />}
    </>
  )
}
