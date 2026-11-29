import { Link } from 'react-router-dom'
import { HELP_POINTS, HELPLINES, LAST_CHECKED, directionsUrl, fmtDate } from '../data/helpPoints.js'
import { Card, VerificationBadge } from '../components/ui.jsx'
import { t, useLang } from '../lib/i18n.js'

const pillBtn = 'rounded-full px-4 py-2 text-sm font-semibold transition'

export default function HelpPage() {
  useLang()
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-5">
        <div>
          <h1 className="text-3xl font-semibold text-ink tracking-tight">{t('help_title')}</h1>
          <p className="text-muted mt-1 max-w-2xl">{t('help_sub')}</p>
        </div>

        <section aria-label={t('helplines')} className="grid sm:grid-cols-3 gap-3">
          {HELPLINES.map((h, i) => (
            <a key={h.num} href={`tel:${h.num}`} className={`rounded-[28px] p-5 soft flex items-center justify-between gap-3 ${i === 0 ? 'bg-ink text-white' : 'bg-white/80 text-ink'}`}>
              <span>
                <span className="block num text-3xl font-semibold">{h.num}</span>
                <span className={`block text-xs mt-1 ${i === 0 ? 'text-white/75' : 'text-muted'}`}>{h.label}</span>
              </span>
              <span className={`${pillBtn} ${i === 0 ? 'bg-lime-300 text-ink' : 'bg-ink text-white'}`}>{t('call')}</span>
            </a>
          ))}
        </section>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {HELP_POINTS.map((h) => (
            <Card key={h.id} className="flex flex-col">
              <div className="text-[0.6875rem] font-semibold text-muted uppercase tracking-wide">{h.type}</div>
              <h2 className="text-lg font-semibold text-ink mt-1">{h.name}</h2>
              <div className="text-sm text-muted mt-1">{h.area}</div>
              <p className="text-sm text-ink/80 mt-3">{h.notes}</p>
              {h.phone && (
                <div className="text-sm mt-2">
                  <span className="text-muted">{h.phoneLabel}: </span>
                  <a href={`tel:${h.phone.replace(/\s/g, '')}`} className="font-semibold text-ink underline">{h.phone}</a>
                </div>
              )}
              <div className="mt-3"><VerificationBadge v={h.verification} /></div>
              <div className="text-[0.6875rem] text-muted mt-2 leading-relaxed">
                {t('source')}: <a href={h.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">{h.source}</a>
                <br />{t('last_checked')}: {fmtDate(LAST_CHECKED)}{h.lat != null ? ` · ${t('pin_approx')}` : ''}
              </div>
              <div className="mt-auto pt-4 flex flex-wrap gap-2">
                {h.lat != null
                  ? <Link to={`/map?focus=${h.id}`} className={`${pillBtn} bg-white text-ink border border-line`}>{t('preview_map')}</Link>
                  : <span className="text-[0.6875rem] text-muted self-center">{t('no_pin')}</span>}
                {h.query && <a href={directionsUrl(h)} target="_blank" rel="noopener noreferrer" className={`${pillBtn} bg-ink text-white`}>{t('directions')}</a>}
                {h.phone && <a href={`tel:${h.phone.replace(/\s/g, '')}`} className={`${pillBtn} bg-lime-300 text-ink`}>{t('call')}</a>}
              </div>
            </Card>
          ))}
        </div>

        <Card className="text-sm text-muted">
          <b className="text-ink">How entries are verified.</b> "Official source" means the detail came from the organisation's own website. "Directory listing" means it came from a third-party directory and should be confirmed by phone. Entries without a confirmed address get no map pin. This page gives locations and phone lines only, never medical advice. Next step for a pilot: field-check each entry with the ward office and record who checked it.
        </Card>
      </div>
    </div>
  )
}
