import { CATEGORIES, STATUS } from '../lib/constants.js'

export const Card = ({ children, className = '' }) => (
  <div className={`rounded-[28px] bg-white/75 soft p-5 ${className}`}>{children}</div>
)

export const Button = ({ children, variant = 'primary', className = '', ...p }) => {
  const v = {
    primary: 'bg-ink hover:bg-plum-500 text-white font-semibold',
    teal: 'bg-brand-500 hover:bg-brand-600 text-white font-semibold',
    lime: 'bg-lime-300 hover:bg-lime-200 text-ink font-semibold',
    ghost: 'bg-white/80 hover:bg-white text-ink font-medium',
    soft: 'bg-brand-50 hover:bg-brand-100 text-brand-600 font-medium',
    outline: 'bg-white/60 border border-line hover:bg-white text-ink font-medium',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white font-semibold',
  }[variant]
  return (
    <button className={`rounded-full px-5 py-2.5 text-sm transition disabled:opacity-40 disabled:cursor-not-allowed ${v} ${className}`} {...p}>
      {children}
    </button>
  )
}

export const Pill = ({ active, children, ...p }) => (
  <button {...p} className={`rounded-full px-4 py-2 text-sm font-medium transition ${active ? 'bg-ink text-white' : 'bg-white/70 text-muted hover:text-ink'}`}>
    {children}
  </button>
)

export const Chip = ({ active, color, children, ...p }) => (
  <button
    {...p}
    className={`rounded-full px-3 py-1.5 text-xs font-medium transition flex items-center gap-1.5 ${active ? 'bg-ink text-white' : 'bg-white/70 text-muted'}`}
  >
    <span className="h-2 w-2 rounded-full" style={{ background: color }} />{children}
  </button>
)

export const StatusBadge = ({ status }) => (
  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${STATUS[status]?.color}`}>{STATUS[status]?.label}</span>
)

export const CategoryDot = ({ category }) => (
  <span className="inline-block h-2 w-2 rounded-full mr-2 align-middle" style={{ background: CATEGORIES[category]?.color }} />
)

export const Stat = ({ label, value, hint, tone = 'white' }) => {
  const dark = tone === 'pink'
  const bg = { white: 'bg-white/75', pink: 'bg-brand-500 text-white', lavender: 'bg-lime-300', peach: 'bg-white/75' }[tone]
  return (
    <div className={`rounded-[28px] soft p-5 ${bg}`}>
      <div className={`text-sm font-medium ${dark ? 'text-white/85' : 'text-ink'}`}>{label}</div>
      <div className={`num text-4xl font-semibold mt-3 ${dark ? 'text-white' : 'text-ink'}`}>{value}</div>
      {hint && <div className={`text-xs mt-2 ${dark ? 'text-white/70' : 'text-muted'}`}>{hint}</div>}
    </div>
  )
}

// Dashed ring gauge, like a lead score dial. value 0..100.
export const Gauge = ({ value, size = 120, label, sub }) => {
  const r = (size - 14) / 2, c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#d9d9d5" strokeWidth="7" strokeDasharray="3 4" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1f9e95" strokeWidth="7" strokeDasharray={`${(value / 100) * c} ${c}`} strokeLinecap="butt" />
      </svg>
      <div className="absolute text-center">
        <div className="num text-3xl font-semibold text-ink leading-none">{label ?? `${value}%`}</div>
        {sub && <div className="text-[10px] text-muted mt-1">{sub}</div>}
      </div>
    </div>
  )
}

export const VerificationBadge = ({ v }) => {
  const m = {
    official:  ['Official source', 'bg-lime-300 text-ink'],
    directory: ['Directory listing · confirm by phone', 'bg-peach-100 text-amber-800'],
    pending:   ['Address pending verification', 'bg-plum-100 text-ink'],
  }[v] || ['Unverified', 'bg-plum-100 text-ink']
  return <span className={`inline-block rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold ${m[1]}`}>{m[0]}</span>
}

export const SectionTitle = ({ children, right }) => (
  <div className="flex items-center justify-between mb-4">
    <h2 className="text-lg font-semibold text-ink">{children}</h2>
    {right}
  </div>
)

export const daysBetween = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 864e5))
export const ago = (iso) => {
  const d = daysBetween(iso, new Date())
  return d === 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago`
}
