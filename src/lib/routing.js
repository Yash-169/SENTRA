// OSRM public demo server with cached fallback so the demo never dies.
import { CATEGORIES, FIXED, NIGHT_ONLY, POLICE_SPOTS } from './constants.js'

const OSRM = 'https://router.project-osrm.org/route/v1/foot'
const cacheKey = (a, b) => `saferoute.route.${a.lat},${a.lng}-${b.lat},${b.lng}`

export async function getRoutes(from, to) {
  const key = cacheKey(from, to)
  try {
    const url = `${OSRM}/${from.lng},${from.lat};${to.lng},${to.lat}?alternatives=3&overview=full&geometries=geojson`
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    const json = await res.json()
    if (json.code !== 'Ok') throw new Error(json.code)
    const routes = json.routes.map(r => ({
      coords: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distance: r.distance,
      duration: r.distance / 1.3, // public OSRM demo returns car timings; assume 1.3 m/s walking
    }))
    localStorage.setItem(key, JSON.stringify(routes))
    return { routes, source: 'live' }
  } catch {
    const cached = localStorage.getItem(key)
    if (cached) return { routes: JSON.parse(cached), source: 'cached' }
    // Last resort: straight line plus a detour so the UI still works offline.
    const mid = [(from.lat + to.lat) / 2 + 0.004, (from.lng + to.lng) / 2]
    const dist = haversine([from.lat, from.lng], [to.lat, to.lng])
    return {
      routes: [
        { coords: [[from.lat, from.lng], [to.lat, to.lng]], distance: dist, duration: dist / 1.3 },
        { coords: [[from.lat, from.lng], mid, [to.lat, to.lng]], distance: dist * 1.2, duration: (dist * 1.2) / 1.3 },
      ],
      source: 'fallback',
    }
  }
}

export function haversine([lat1, lon1], [lat2, lon2]) {
  const R = 6371000
  const toRad = (x) => (x * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// Count unresolved reports within `radius` m of the route, filtered by user preferences.
// Lower score = fewer reported issues. This is information, never a safety guarantee.
// `night` false drops lighting/isolation reports: they do not affect a daytime walk.
export function scoreRoute(route, reports, prefs, night = true, radius = 100) {
  const counts = {}
  const seen = new Set()
  const pts = route.coords.filter((_, i) => i % 2 === 0)
  for (const r of reports) {
    if (FIXED.has(r.status) || !prefs[r.category] || seen.has(r.id)) continue
    if (!night && NIGHT_ONLY.has(r.category)) continue
    const p = [r.lat_cell, r.lng_cell]
    if (pts.some(c => haversine(c, p) <= radius)) {
      seen.add(r.id)
      counts[r.category] = (counts[r.category] || 0) + 1
    }
  }
  const score = Object.entries(counts).reduce((s, [c, n]) => s + n * CATEGORIES[c].weight, 0)
  const police = night ? POLICE_SPOTS.filter((p) => pts.some((c) => haversine(c, [p.lat, p.lng]) <= radius)).length : 0
  return { counts, score: score + police * 2, police }
}
