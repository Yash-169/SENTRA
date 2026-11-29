import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useA11y, setA11y } from '../lib/a11y.js'
import { t, useLang, setLang, LANGS } from '../lib/i18n.js'

const Switch = ({ checked, onChange, label, hint }) => (
  <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="w-full flex items-center justify-between gap-3 rounded-[20px] bg-white px-4 py-3 text-left">
    <span>
      <span className="block text-sm font-semibold text-ink">{label}</span>
      {hint && <span className="block text-xs text-muted mt-0.5">{hint}</span>}
    </span>
    <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-brand-500' : 'bg-plum-300'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </span>
  </button>
)

const Label = ({ children }) => <div className="text-[0.6875rem] font-semibold tracking-wide text-muted uppercase ml-1 mb-1.5">{children}</div>

export default function AccessibilityDrawer({ open, onClose, onQuickHide }) {
  const a = useA11y()
  const lang = useLang()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    // Capture phase + preventDefault so the global "Esc twice = quick hide" listener ignores this press.
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[4000]" role="dialog" aria-modal="true" aria-labelledby="a11y-title">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-[#f7f6ef] p-5 overflow-y-auto space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="a11y-title" className="text-xl font-semibold text-ink">{t('a11y')}</h2>
          <button ref={closeRef} onClick={onClose} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink">{t('close')}</button>
        </div>

        <div>
          <Label>{t('text_size')}</Label>
          <div role="group" aria-label={t('text_size')} className="grid grid-cols-3 gap-1.5">
            {[['sm', 'A−', 'Smaller text'], ['md', 'A', 'Default text size'], ['lg', 'A+', 'Larger text']].map(([k, label, aria]) => (
              <button key={k} aria-pressed={a.text === k} aria-label={aria} onClick={() => setA11y({ text: k })}
                className={`rounded-full py-2.5 font-semibold ${a.text === k ? 'bg-ink text-white' : 'bg-white text-ink'} ${k === 'sm' ? 'text-sm' : k === 'lg' ? 'text-lg' : 'text-base'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Display</Label>
          <Switch checked={a.contrast} onChange={(v) => setA11y({ contrast: v })} label={t('contrast')} hint={t('contrast_hint')} />
          <Switch checked={a.motion} onChange={(v) => setA11y({ motion: v })} label={t('motion')} hint={t('motion_hint')} />
        </div>

        <div className="space-y-2">
          <Label>Routes</Label>
          <Switch checked={a.stepFree} onChange={(v) => setA11y({ stepFree: v })} label={t('stepfree_filter')} hint={t('stepfree_hint')} />
          <p className="text-xs text-muted px-1">"{t('listen')}" appears beside the route cards on the map once routes are compared.</p>
        </div>

        <div>
          <Label>{t('language')}</Label>
          <div role="group" aria-label={t('language')} className="grid grid-cols-3 gap-1.5">
            {LANGS.map((l) => (
              <button key={l.id} lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}
                className={`rounded-full py-2.5 text-sm font-semibold ${lang === l.id ? 'bg-ink text-white' : 'bg-white text-ink'}`}>
                {l.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Privacy</Label>
          <div className="rounded-[20px] bg-white p-4">
            <div className="text-sm font-semibold text-ink">{t('quick_hide')}</div>
            <p className="text-xs text-muted mt-1">{t('quick_hide_hint')}</p>
            <button onClick={onQuickHide} className="mt-3 rounded-full bg-ink text-white px-4 py-2 text-sm font-semibold">{t('quick_hide')}</button>
          </div>
        </div>

        <Link to="/about" onClick={onClose} className="block text-sm font-semibold text-brand-600 px-1">{t('nav_about')} →</Link>
      </div>
    </div>
  )
}
