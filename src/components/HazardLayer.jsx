import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleMarker, Marker, Popup, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { CATEGORIES, FIXED, REOPEN_VOTES, POLICE_SPOTS, CLEAR_VOTES, isPublic } from '../lib/constants.js'
import { HELP_POINTS, LAST_CHECKED, directionsUrl, fmtDate } from '../data/helpPoints.js'
import { StatusBadge, VerificationBadge, ago } from './ui.jsx'
import { t } from '../lib/i18n.js'

export function ClickCapture({ onClick }) {
  useMapEvents({ click: (e) => onClick(e.latlng) })
  return null
}

function useZoom() {
  const map = useMap()
  const [z, setZ] = useState(map.getZoom())
  useMapEvents({ zoomend: () => setZ(map.getZoom()) })
  return z
}

const clusterIcon = (n, color) =>
  L.divIcon({
    className: '',
    html: `<div style="width:40px;height:40px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 4px 12px rgba(20,30,24,.2);display:grid;place-items:center;color:#fff;font-weight:700;font-size:14px">${n}</div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  })

const hazardIcon = (color, fixed) =>
  L.divIcon({
    className: '',
    html: `<div style="width:${fixed ? 14 : 22}px;height:${fixed ? 14 : 22}px;border-radius:50%;background:${fixed ? '#b3bab5' : color};border:3px solid #fff;box-shadow:0 2px 6px rgba(20,30,24,.2);opacity:${fixed ? 0.7 : 1}"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  })

// Pending review: hollow dashed ring so it reads as "not counted yet".
const pendingIcon = (color) =>
  L.divIcon({
    className: '',
    html: `<div style="width:20px;height:20px;border-radius:50%;background:#fff;border:3px dashed ${color};box-shadow:0 2px 6px rgba(20,30,24,.15)"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })

export const helpIcon = L.divIcon({
  className: '',
  html: '<div style="width:24px;height:24px;border-radius:8px;background:#1f9e95;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.25);display:grid;place-items:center;color:#fff;font-weight:700;font-size:16px;line-height:1">+</div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

function ReportPopup({ r, onConfirm, onStillBroken, onFlag, onClear }) {
  const c = CATEGORIES[r.category]
  const fixed = FIXED.has(r.status)
  const pending = r.moderation === 'pending'
  return (
    <Popup>
      <div className="text-ink text-sm min-w-[220px]">
        <div className="font-semibold flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.label}
        </div>
        {r.note && <div className="text-muted mt-1">{r.note}</div>}
        <div className="flex items-center justify-between mt-2 text-xs text-muted">
          <span>{ago(r.created_at)} · {r.confirmations} ✓</span>
          {pending
            ? <span className="rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold bg-plum-100 text-ink">{t('pending_review')}</span>
            : <StatusBadge status={r.status} />}
        </div>
        {pending && <div className="mt-2 text-[0.6875rem] text-muted">{t('pending_note')}</div>}
        {!pending && r.reopened_count > 0 && <div className="mt-1 text-[0.6875rem] text-rose-600">Reopened {r.reopened_count}× after being marked fixed</div>}
        {!pending && !fixed && onConfirm && (
          <button onClick={() => onConfirm(r.id)} className="mt-2 w-full rounded-full bg-ink text-white text-xs py-2 font-semibold">{t('saw')}</button>
        )}
        {!pending && r.status === 'awaiting' && onStillBroken && (
          <>
            <div className="mt-2 text-[0.6875rem] text-muted">The institution says this is fixed. Is it?</div>
            <button onClick={() => onStillBroken(r.id)} className="mt-1 w-full rounded-full bg-rose-600 text-white text-xs py-2 font-semibold">
              {t('still_broken')} ({r.still_broken || 0}/{REOPEN_VOTES})
            </button>
          </>
        )}
        {!pending && r.status === 'resolved' && onClear && (
          <>
            <div className="mt-2 text-[0.6875rem] text-muted">{t('clear_note')}</div>
            <button onClick={() => onClear(r.id)} className="mt-1 w-full rounded-full bg-brand-600 text-white text-xs py-2 font-semibold">
              {t('clear_report')} ({r.clear_votes || 0}/{CLEAR_VOTES})
            </button>
          </>
        )}
        {!pending && onFlag && (
          <button onClick={() => onFlag(r.id)} className="mt-2 w-full text-[0.6875rem] text-muted underline">
            {t('flag')}{r.flags > 0 ? ` · ${r.flags}` : ''}
          </button>
        )}
      </div>
    </Popup>
  )
}

// Clusters approved reports when zoomed out. Pending reports always show individually as dashed rings.
export default function HazardLayer({ reports, onConfirm, onStillBroken, onFlag, onClear, show }) {
  const map = useMap()
  const zoom = useZoom()
  const visible = reports
    .filter((r) => r.moderation !== 'dismissed' && r.status !== 'cleared')
    .filter((r) => (r.category === 'help_point' ? show.help : show.reports))
  const approved = visible.filter(isPublic)
  const pending = visible.filter((r) => r.moderation === 'pending')

  const clusters = useMemo(() => {
    if (zoom >= 16) return null
    const size = zoom >= 15 ? 0.004 : 0.01
    const g = {}
    for (const r of approved) {
      const k = `${Math.round(r.lat_cell / size)}_${Math.round(r.lng_cell / size)}`
      ;(g[k] = g[k] || []).push(r)
    }
    return Object.values(g)
  }, [approved, zoom])

  const single = (r) => (
    <Marker key={r.id} position={[r.lat_cell, r.lng_cell]} icon={hazardIcon(CATEGORIES[r.category].color, FIXED.has(r.status))}>
      <ReportPopup r={r} onConfirm={onConfirm} onStillBroken={onStillBroken} onFlag={onFlag} onClear={onClear} />
    </Marker>
  )

  const pendingMarkers = pending.map((r) => (
    <Marker key={r.id} position={[r.lat_cell, r.lng_cell]} icon={pendingIcon(CATEGORIES[r.category].color)}>
      <ReportPopup r={r} />
    </Marker>
  ))

  if (!clusters) return [...approved.map(single), ...pendingMarkers]

  const clustered = clusters.map((group) => {
    if (group.length === 1) return single(group[0])
    const lat = group.reduce((s, r) => s + r.lat_cell, 0) / group.length
    const lng = group.reduce((s, r) => s + r.lng_cell, 0) / group.length
    const open = group.filter((r) => !FIXED.has(r.status) && r.category !== 'help_point').length
    const color = open >= 3 ? '#141414' : open > 0 ? '#1f9e95' : '#9c9c98'
    return (
      <Marker
        key={`c-${lat}-${lng}`}
        position={[lat, lng]}
        icon={clusterIcon(group.length, color)}
        eventHandlers={{ click: () => map.setView([lat, lng], Math.min(zoom + 2, 17)) }}
      >
        <Tooltip direction="top" offset={[0, -18]}>{open} open · {group.length} total · click to zoom</Tooltip>
      </Marker>
    )
  })
  return [...clustered, ...pendingMarkers]
}

function HelpPopup({ h }) {
  return (
    <Popup>
      <div className="text-sm min-w-[230px]">
        <div className="text-[0.6875rem] text-muted">{h.type}</div>
        <div className="font-semibold text-ink">{h.name}</div>
        <div className="text-xs text-muted mt-0.5">{h.area}</div>
        <div className="mt-2"><VerificationBadge v={h.verification} /></div>
        <div className="text-[0.6875rem] text-muted mt-1">{t('pin_approx')} · {t('last_checked')} {fmtDate(LAST_CHECKED)}</div>
        <div className="mt-2 flex gap-1.5">
          <a href={directionsUrl(h)} target="_blank" rel="noopener noreferrer" className="flex-1 text-center rounded-full bg-ink !text-white text-xs py-2 font-semibold">{t('directions')}</a>
          <Link to="/help" className="flex-1 text-center rounded-full bg-plum-100 !text-ink text-xs py-2 font-semibold">{t('nav_help')}</Link>
        </div>
      </div>
    </Popup>
  )
}

// Listed help points from the verified directory (only those with a confirmed enough location).
export function HelpDirectoryLayer({ show, exclude }) {
  if (!show) return null
  return HELP_POINTS.filter((h) => h.lat != null && h.id !== exclude).map((h) => (
    <Marker key={h.id} position={[h.lat, h.lng]} icon={helpIcon} zIndexOffset={300}>
      <HelpPopup h={h} />
    </Marker>
  ))
}

// Opened from the Help points page: centre on one entry and open its popup.
export function FocusHelp({ id, animate }) {
  const map = useMap()
  const ref = useRef(null)
  const h = HELP_POINTS.find((x) => x.id === id && x.lat != null)
  useEffect(() => {
    if (!h) return
    map.setView([h.lat, h.lng], 17, { animate })
    const tm = setTimeout(() => ref.current?.openPopup(), 450)
    return () => clearTimeout(tm)
  }, [h, map, animate])
  if (!h) return null
  return (
    <Marker ref={ref} position={[h.lat, h.lng]} icon={helpIcon} zIndexOffset={900}>
      <HelpPopup h={h} />
    </Marker>
  )
}

export function PoliceLayer({ show }) {
  if (!show) return null
  return POLICE_SPOTS.map((p) => (
    <CircleMarker key={p.id} center={[p.lat, p.lng]} radius={14} pathOptions={{ color: '#dc2626', weight: 1.5, dashArray: '4 4', fillColor: '#dc2626', fillOpacity: 0.06 }}>
      <Tooltip direction="top" offset={[0, -10]}>Police-listed isolated spot · {p.label} · sample position</Tooltip>
    </CircleMarker>
  ))
}

// Keeps the map sized correctly when the panel animates.
export function Invalidate() {
  const map = useMap()
  useEffect(() => { const id = setTimeout(() => map.invalidateSize(), 300); return () => clearTimeout(id) }, [map])
  return null
}
