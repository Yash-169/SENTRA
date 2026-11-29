import { useEffect, useRef } from 'react'
import { stopSpeaking } from '../lib/a11y.js'

// Quick Hide decoy: a plain weather and bus-times screen for shared or watched devices.
// Deliberately unbranded and visually unlike the app. Return with Esc or a double-tap on the temperature.
const BUSES = [
  ['Kothrud Depot', 'Swargate', 12],
  ['Vanaz', 'Deccan Gymkhana', 9],
  ['Karve Nagar', 'Shivajinagar', 15],
  ['Warje', 'Pune Station', 20],
]

export default function DecoyScreen({ onExit }) {
  const lastTap = useRef(0)
  useEffect(() => {
    const prev = document.title
    document.title = 'Weather'
    stopSpeaking()
    return () => { document.title = prev }
  }, [])

  const tap = () => {
    const now = Date.now()
    if (now - lastTap.current < 450) onExit()
    lastTap.current = now
  }

  const now = new Date()
  const mins = now.getHours() * 60 + now.getMinutes()
  const temp = 24 + (now.getDate() % 6)
  const hours = Array.from({ length: 6 }, (_, i) => {
    const h = (now.getHours() + i + 1) % 24
    return { h, t: temp + Math.round(Math.sin(((h - 9) / 24) * Math.PI * 2) * 3) }
  })

  return (
    <div className="fixed inset-0 z-[5000] overflow-y-auto bg-[#f2f4f7] text-[#1d2733]" style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif' }}>
      <div className="max-w-md mx-auto p-5 space-y-4">
        <div className="flex items-center justify-between text-sm text-[#5b6875]">
          <span>Pune</span>
          <span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <button onClick={tap} aria-label="Return" className="text-7xl font-light leading-none">{temp}°</button>
          <div className="mt-2 text-[#5b6875]">Partly cloudy · Feels like {temp + 1}°</div>
          <div className="mt-5 grid grid-cols-6 text-center text-xs text-[#5b6875]">
            {hours.map(({ h, t }) => (
              <div key={h}>
                <div>{String(h).padStart(2, '0')}:00</div>
                <div className="mt-1 text-sm text-[#1d2733]">{t}°</div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="font-semibold">Bus timings</div>
          <div className="text-xs text-[#5b6875]">Indicative · Kothrud area</div>
          <ul className="mt-3 divide-y divide-[#e7eaee]">
            {BUSES.map(([a, b, every]) => (
              <li key={a} className="py-3 flex items-center justify-between text-sm">
                <span>{a} → {b}</span>
                <span className="font-semibold">{every - (mins % every)} min</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
