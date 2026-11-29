// Simulation rules. Pure functions over the asset list so the UI stays thin.
import { STREETLIGHTS, ASSETS, ROUTES, SCENARIOS, TYPE_META, OPEN, routeLength } from './data.js'

export const initialAssets = () => [...STREETLIGHTS, ...ASSETS].map((a) => ({ ...a }))

const NEAR = 7 // scene units (~70 m) from the route centreline

function distToSeg([px, pz], [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}
export const nearRoute = (asset, route, radius = NEAR) =>
  route.points.some((p, i) => i > 0 && distToSeg([asset.x, asset.z], route.points[i - 1], p) <= radius)

// Which open assets count for a route under a scenario and category filter.
export function routeConcerns(route, assets, scenario, enabled) {
  const sc = SCENARIOS[scenario]
  return assets.filter((a) => {
    if (!OPEN.has(a.status) || !enabled[a.type]) return false
    if (TYPE_META[a.type].night && !sc.night) return false
    return nearRoute(a, route)
  })
}

export function scoreRoute(route, assets, scenario, enabled) {
  const sc = SCENARIOS[scenario]
  const items = routeConcerns(route, assets, scenario, enabled)
  const byType = {}
  let score = 0
  for (const a of items) {
    byType[a.type] = (byType[a.type] || 0) + 1
    const boost = a.type === 'isolated' ? sc.isolationBoost : 1
    score += TYPE_META[a.type].weight * boost * (1 + 0.1 * Math.min(5, a.reports))
  }
  return { id: route.id, count: items.length, score: Math.round(score), byType, lengthM: Math.round(routeLength(route)), ids: items.map((a) => a.id) }
}

export const scoreAll = (assets, scenario, enabled) => {
  const rows = ROUTES.map((r) => scoreRoute(r, assets, scenario, enabled))
  const min = Math.min(...rows.map((r) => r.score))
  return rows.map((r) => ({ ...r, fewest: r.score === min }))
}

// Apply a simulation action to the first matching open asset on the selected route, else anywhere.
export function applyAction(assets, actionType, route) {
  const open = assets.filter((a) => a.type === actionType && OPEN.has(a.status))
  const target = open.find((a) => nearRoute(a, route)) || open[0]
  if (!target) return { assets, target: null }
  return { assets: assets.map((a) => (a.id === target.id ? repairedCopy(a) : a)), target }
}

const repairedCopy = (a) => ({ ...a, status: 'awaiting', simulated: true, resolvedDaysAgo: 0, prevStatus: a.status })

// Status transitions used by the asset panel.
export function transition(assets, id, to) {
  return assets.map((a) => (a.id === id ? { ...a, status: to, simulated: true, resolvedDaysAgo: to === 'repaired' || to === 'awaiting' ? 0 : a.resolvedDaysAgo, reopened: to === 'reported' && (a.status === 'awaiting' || a.status === 'repaired') ? (a.reopened || 0) + 1 : a.reopened } : a))
}

// Dashboard metrics over the whole corridor.
export function metrics(assets, base, scenario, enabled) {
  const withReports = assets.filter((a) => a.reports > 0)
  const open = withReports.filter((a) => OPEN.has(a.status))
  const resolved = withReports.filter((a) => a.status === 'repaired' || a.status === 'awaiting')
  const tta = resolved.filter((a) => a.reportedDaysAgo != null).map((a) => Math.max(0, a.reportedDaysAgo - (a.resolvedDaysAgo ?? 0))).sort((x, y) => x - y)
  const median = tta.length ? tta[Math.floor(tta.length / 2)] : null
  const reopened = assets.reduce((s, a) => s + (a.reopened || 0), 0)
  const cells = {}
  for (const a of open) { const k = `${Math.round(a.x / 10)},${Math.round(a.z / 10)}`; cells[k] = (cells[k] || 0) + 1 }
  const repeatCells = Object.values(cells).filter((v) => v >= 2).length
  const simulatedRepairs = assets.filter((a) => a.simulated && (a.status === 'awaiting' || a.status === 'repaired')).length
  const awaiting = assets.filter((a) => a.status === 'awaiting').length
  const before = scoreAll(base, scenario, enabled)
  const after = scoreAll(assets, scenario, enabled)
  const sumB = before.reduce((s, r) => s + r.count, 0), sumA = after.reduce((s, r) => s + r.count, 0)
  return {
    open: open.length, resolved: resolved.length,
    rate: withReports.length ? Math.round((resolved.length / withReports.length) * 100) : 0,
    median, reopened, repeatCells, simulatedRepairs, awaiting,
    before, after, concernsBefore: sumB, concernsAfter: sumA,
    reduction: sumB ? Math.round(((sumB - sumA) / sumB) * 100) : 0,
    repairsByType: ['streetlight', 'footpath', 'signage', 'hazard', 'isolated'].reduce((o, t) => ({ ...o, [t]: assets.filter((a) => a.type === t && a.simulated && (a.status === 'awaiting' || a.status === 'repaired')).length }), {}),
    hazardCellsBefore: countCells(base), hazardCellsAfter: repeatCells,
  }
}
function countCells(assets) {
  const cells = {}
  for (const a of assets) if (a.reports > 0 && OPEN.has(a.status)) { const k = `${Math.round(a.x / 10)},${Math.round(a.z / 10)}`; cells[k] = (cells[k] || 0) + 1 }
  return Object.values(cells).filter((v) => v >= 2).length
}
