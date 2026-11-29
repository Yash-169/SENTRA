import { useState } from 'react'
import { CATEGORIES, EXPIRY_OPTIONS, snap } from '../lib/constants.js'
import { Button, Card } from './ui.jsx'

export default function ReportSheet({ latlng, onSubmit, onCancel }) {
  const [category, setCategory] = useState('lighting')
  const [note, setNote] = useState('')
  const [expiryDays, setExpiryDays] = useState(30)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    await onSubmit({ category, note, expiryDays, lat: latlng.lat, lng: latlng.lng })
    setBusy(false)
  }

  return (
    <Card className="w-full max-w-md !bg-[#f7f6ef]">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Report a route condition</h2>
          <p className="text-xs text-muted mt-0.5">
            Saved as grid cell {snap(latlng.lat).toFixed(3)}, {snap(latlng.lng).toFixed(3)} (approx. 100 m). No account, no exact location.
          </p>
        </div>
        <button onClick={onCancel} className="h-9 w-9 rounded-full bg-white text-ink text-lg leading-none">×</button>
      </div>

      <div className="grid grid-cols-2 gap-2 mt-4">
        {Object.entries(CATEGORIES).map(([k, c]) => (
          <button
            key={k}
            onClick={() => setCategory(k)}
            className={`rounded-[20px] p-3 text-left text-sm transition ${
              category === k ? 'bg-lime-300 text-ink font-semibold' : 'bg-white/80 text-muted hover:bg-white'
            }`}
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full mr-2" style={{ background: c.color }} />
            {c.label}
          </button>
        ))}
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value.slice(0, 140))}
        placeholder="What did you notice? No names or personal details."
        rows={2}
        className="mt-3 w-full rounded-[20px] bg-white p-3.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <div className="text-right text-[11px] text-muted">{note.length}/140</div>

      <div className="flex items-center gap-2 mt-2 flex-wrap">
        <span className="text-xs text-muted">Auto-expires in</span>
        {EXPIRY_OPTIONS.map((o) => (
          <button
            key={o.days}
            onClick={() => setExpiryDays(o.days)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${expiryDays === o.days ? 'bg-ink text-white' : 'bg-white/80 text-ink'}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2 mt-4">
        <Button variant="ghost" onClick={onCancel} className="flex-1">Cancel</Button>
        <Button onClick={submit} disabled={busy} className="flex-1">{busy ? 'Saving…' : 'Submit report'}</Button>
      </div>
    </Card>
  )
}
