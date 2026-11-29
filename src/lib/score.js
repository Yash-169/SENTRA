// Condition Score: a 0–100 summary of reported route conditions. Higher = better reported conditions.
// It is information for choosing between routes, never a safety guarantee.
//
// score = Σ weight[f] × sub[f] over five factors f.
// Hazard factors (lighting, active areas, step-free footpath):
//   penalty = Σ severity × timeOfDay × confirmationWeight × decay
//   sub     = 100 × e^(−K × penalty)        each weighted report removes ~30% of what is left
// Positive factors:
//   accessible transport = 30 + 35 per transit stop within 200 m (step-free stops only when filter is on)
//   help points          = 30 + 70 × (1 − e^(−0.7 × bonus)), bonus from approved help-point reports + listed help points
import { FIXED, POLICE_SPOTS, TRANSIT, isPublic } from './constants.js'
import { haversine } from './routing.js'
import { HELP_POINTS } from '../data/helpPoints.js'

export const FACTOR_KEYS = ['lighting', 'active', 'transport', 'stepfree', 'help']
export const FACTOR_COLORS = { lighting: '#d97706', active: '#4f46e5', transport: '#1f9e95', stepfree: '#be123c', help: '#177e77' }

const BASE = {
  night: { lighting: 0.30, active: 0.25, transport: 0.15, stepfree: 0.15, help: 0.15 },
  day:   { lighting: 0.05, active: 0.15, transport: 0.25, stepfree: 0.30, help: 0.25 },
}
const PRIORITY_BOOST = 2.5   // factors the user picks
const STEPFREE_BOOST = 3     // accessibility drawer "Step-free routes"
const HALF_LIFE_DAYS = 14    // hazard reports lose half their weight every two weeks
const HELP_HALF_LIFE_DAYS = 90
const K = 0.35

// Which factor each report category feeds. `day` scales the penalty in daylight.
const CAT = {
  lighting: { factor: 'lighting', severity: 1, day: 0 },
  isolated: { factor: 'active', severity: 1, day: 0.4 },
  footpath: { factor: 'stepfree', severity: 1, day: 1 },
  other:    { factor: 'stepfree', severity: 0.5, day: 1 },
}

// 1 confirmation = 1.0, 2 = 1.3, 3 = 1.6, 4 = 1.9, 5+ = 2.0
export const confWeight = (n = 1) => Math.min(2, 0.7 + 0.3 * n)
export const decay = (createdAt, halfLife = HALF_LIFE_DAYS, now = Date.now()) =>
  0.5 ** (Math.max(0, now - new Date(createdAt).getTime()) / 864e5 / halfLife)

export function weightsFor(night, priorities = [], stepFree = false) {
  const w = { ...BASE[night ? 'night' : 'day'] }
  for (const k of priorities) if (k in w) w[k] *= PRIORITY_BOOST
  if (stepFree) w.stepfree *= STEPFREE_BOOST
  const sum = Object.values(w).reduce((a, b) => a + b, 0)
  for (const k in w) w[k] /= sum
  return w
}

const near = (pts, p, radius) => pts.some((c) => haversine(c, p) <= radius)

export function conditionScore(route, reports, { night, priorities = [], stepFree = false, radius = 100, now = Date.now() } = {}) {
  const pts = route.coords.filter((_, i) => i % 2 === 0)
  const penalty = { lighting: 0, active: 0, stepfree: 0 }
  const counts = {}
  let helpBonus = 0

  for (const r of reports) {
    if (!isPublic(r) || FIXED.has(r.status)) continue
    if (!near(pts, [r.lat_cell, r.lng_cell], radius)) continue
    counts[r.category] = (counts[r.category] || 0) + 1
    if (r.category === 'help_point') {
      helpBonus += confWeight(r.confirmations) * decay(r.created_at, HELP_HALF_LIFE_DAYS, now)
      continue
    }
    const c = CAT[r.category]
    if (!c) continue
    penalty[c.factor] += c.severity * (night ? 1 : c.day) * confWeight(r.confirmations) * decay(r.created_at, HALF_LIFE_DAYS, now)
  }

  const police = POLICE_SPOTS.filter((p) => near(pts, [p.lat, p.lng], radius)).length
  penalty.active += police * (night ? 1 : 0.3)

  const helpListed = HELP_POINTS.filter((h) => h.lat != null && near(pts, [h.lat, h.lng], radius * 1.5)).length
  helpBonus += helpListed

  const transit = TRANSIT.filter((s) => (!stepFree || s.stepFree) && near(pts, [s.lat, s.lng], 200))

  const sub = {
    lighting: 100 * Math.exp(-K * penalty.lighting),
    active: 100 * Math.exp(-K * penalty.active),
    transport: Math.min(100, 30 + 35 * transit.length),
    stepfree: 100 * Math.exp(-K * penalty.stepfree),
    help: 30 + 70 * (1 - Math.exp(-0.7 * helpBonus)),
  }
  for (const k in sub) sub[k] = Math.round(sub[k])

  const weights = weightsFor(night, priorities, stepFree)
  const score = Math.round(FACTOR_KEYS.reduce((s, k) => s + weights[k] * sub[k], 0))
  return { score, sub, weights, counts, police, transit: transit.map((s) => s.name), helpListed }
}
