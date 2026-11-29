import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getShare } from '../lib/journey.js'

// Read-only view a trusted contact opens. Shows checkpoint progress only, never a location.
export default function SharePage() {
  const { token } = useParams()
  const [rec, setRec] = useState(undefined)

  useEffect(() => {
    let live = true
    const refresh = async () => { const r = await getShare(token); if (live) setRec(r) }
    refresh()
    window.addEventListener('storage', refresh)
    const id = setInterval(refresh, 3000)
    return () => { live = false; window.removeEventListener('storage', refresh); clearInterval(id) }
  }, [token])

  const ago = rec ? Math.max(0, Math.round((Date.now() - rec.updated_at) / 60000)) : 0

  return (
    <div className="min-h-dvh wash grid place-items-center p-4">
      <div className="w-full max-w-md rounded-[28px] bg-white/85 soft p-6">
        <div className="text-[0.6875rem] font-semibold uppercase tracking-wide text-muted">SENTRA · shared journey</div>
        {rec === undefined ? (
          <div className="text-sm text-muted mt-3">Loading…</div>
        ) : !rec ? (
          <>
            <h1 className="text-2xl font-semibold text-ink mt-2">This link has expired or was revoked.</h1>
            <p className="text-sm text-muted mt-2">The person who shared it ended the journey or the time limit passed. Nothing else is stored.</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold text-ink mt-2">{rec.name ? `Hi ${rec.name}.` : 'Shared journey progress'}</h1>
            <p className="text-sm text-muted mt-1">Walk from {rec.from} to {rec.to} · {rec.route}</p>

            <div className="mt-5 flex items-center gap-2" aria-label={`Checkpoint ${rec.idx} of ${rec.total}`}>
              {Array.from({ length: rec.total }, (_, i) => (
                <div key={i} className={`h-3 flex-1 rounded-full ${i < rec.idx ? 'bg-brand-500' : 'bg-plum-100'}`} />
              ))}
            </div>
            <div className="mt-2 text-sm text-ink">
              {rec.status === 'arrived' ? 'Arrived at destination.' : rec.idx === 0 ? 'Just started.' : `Reached checkpoint ${rec.idx} of ${rec.total}.`}
              <span className="text-muted"> Updated {ago === 0 ? 'just now' : `${ago} min ago`}.</span>
            </div>

            {rec.checkin_due && rec.status !== 'arrived' && (
              <div className="mt-4 rounded-2xl bg-rose-50 border-2 border-dashed border-rose-300 p-3 text-sm text-ink" role="alert">
                A check-in was missed. Try calling them first. If you are worried, call 112.
              </div>
            )}

            <div className="mt-5 text-[0.6875rem] text-muted leading-relaxed">
              You see checkpoint progress only, never a live location. The link stops working at {new Date(rec.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} or when the walker revokes it.
              {rec.local && <><br />Offline mode: this link opens on the same browser only.</>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
