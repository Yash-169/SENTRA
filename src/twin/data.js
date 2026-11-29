// Simulation Twin data: a stylised MIT-WPU → Vanaz Metro corridor. 1 unit ≈ 10 m.
// Everything here is a SIMULATED DEMO ASSET. Positions are believable, not surveyed.
// x runs west(−) to east(+), z runs north(−) to south(+). Campus is north-east, metro south-west.

export const SCENARIOS = {
  day:  { id: 'day',  label: 'Day',          time: '14:00', night: false, pedestrians: 60, isolationBoost: 1,   hint: 'Lighting reports do not count. Footpath and other reports still do.' },
  night:{ id: 'night',label: 'Night',        time: '21:00', night: true,  pedestrians: 22, isolationBoost: 1,   hint: 'Lighting and isolated-stretch reports count (18:30 to 06:30).' },
  low:  { id: 'low',  label: 'Low activity', time: '23:15', night: true,  pedestrians: 6,  isolationBoost: 1.5, hint: 'Night scoring plus isolated stretches weigh 1.5×. Very few people about.' },
}

export const STATUS = {
  working:      { label: 'Working',                      color: '#22c55e' },
  reported:     { label: 'Reported broken',              color: '#ef4444' },
  acknowledged: { label: 'Acknowledged',                 color: '#f59e0b' },
  awaiting:     { label: 'Awaiting citizen confirmation', color: '#a78bfa' },
  repaired:     { label: 'Repaired (simulated)',         color: '#38bdf8' },
}
export const OPEN = new Set(['reported', 'acknowledged'])

// Roads: [x1,z1,x2,z2,width]
export const ROADS = [
  { id: 'paud', name: 'Paud Road', a: [-95, 55], b: [95, 55], w: 9, main: true },
  { id: 'karve', name: 'Karve Road link', a: [-95, -75], b: [95, -75], w: 6 },
  { id: 'lane-a', name: 'Inner lane (east)', a: [35, -75], b: [35, 55], w: 4 },
  { id: 'lane-b', name: 'Mayur Colony lane', a: [-30, -75], b: [-30, 55], w: 4 },
  { id: 'lane-c', name: 'Depot road (west)', a: [-80, -75], b: [-80, 55], w: 5 },
  { id: 'cross', name: 'Cross lane', a: [-80, -10], b: [35, -10], w: 4 },
]

// Landmarks
export const CAMPUS = { x: 62, z: -48, label: 'MIT-WPU, Kothrud' }
export const METRO = { x: -82, z: 68, label: 'Vanaz Metro' }
export const BUS_STOPS = [
  { id: 'bs1', x: -10, z: 50, label: 'Paud Road bus stop' },
  { id: 'bs2', x: 55, z: 50, label: 'Anand Nagar bus stop' },
]
export const CROSSINGS = [[35, 55], [-30, 55], [-80, 55], [35, -10], [-30, -10]]

// Buildings: procedural blocks between roads. [x, z, w, d, h, kind]
const B = (x, z, w, d, h, kind = 'res') => ({ x, z, w, d, h, kind })
export const BUILDINGS = [
  // campus block (NE)
  B(62, -48, 26, 18, 14, 'campus'), B(78, -30, 10, 10, 8, 'campus'), B(48, -28, 12, 8, 6, 'campus'),
  // NE residential between lane-a and east edge, south of campus
  B(60, 10, 12, 12, 9), B(78, 8, 10, 14, 11), B(62, 32, 14, 10, 7), B(82, 32, 8, 10, 6),
  // between lane-a and lane-b
  B(5, -55, 14, 12, 8), B(20, -40, 10, 10, 6), B(-10, -45, 12, 14, 10), B(2, 10, 14, 12, 7), B(18, 28, 10, 10, 5), B(-12, 25, 12, 12, 8), B(5, -28, 10, 8, 5),
  // between lane-b and lane-c
  B(-55, -55, 16, 12, 7), B(-45, -35, 10, 10, 5), B(-62, -30, 10, 12, 9), B(-55, 12, 14, 12, 6), B(-45, 32, 10, 10, 8), B(-65, 32, 10, 12, 6),
  // west of lane-c: depot
  B(-90, -50, 8, 20, 5, 'depot'), B(-90, 10, 8, 24, 4, 'depot'),
  // south of Paud Road
  B(-40, 75, 18, 10, 7), B(-5, 75, 16, 10, 9), B(30, 75, 14, 10, 6), B(65, 75, 18, 10, 8),
]
export const PARK = { x: -5, z: -20, w: 22, d: 12 }
export const TREES = [
  [-5, -24], [2, -16], [-12, -17], [8, -22], [-70, -60], [-72, 40], [50, 20], [45, 40], [-20, 40], [15, 45], [70, -10], [-50, -10], [-96, 30], [96, 20], [-20, -62], [25, -62], [-60, 65], [20, 65],
]

// Streetlights. Every pole is a clickable simulated asset.
// reports = citizen reports on this pole; reportedDaysAgo drives the time-to-action metric.
const L = (id, x, z, status = 'working', reports = 0, reportedDaysAgo = null) => ({ id, type: 'streetlight', x, z, status, reports, reportedDaysAgo, label: 'Streetlight' })
const poles = []
let n = 1
const run = (x1, z1, x2, z2, step) => {
  const len = Math.hypot(x2 - x1, z2 - z1), k = Math.round(len / step)
  for (let i = 0; i <= k; i++) poles.push([x1 + (x2 - x1) * (i / k), z1 + (z2 - z1) * (i / k)])
}
run(-90, 50, 90, 50, 15)      // Paud Road north side
run(35 + 2.5, -70, 35 + 2.5, 50, 12)   // lane-a
run(-30 + 2.5, -70, -30 + 2.5, 50, 12) // lane-b
run(-80 + 3, -70, -80 + 3, 50, 12)     // lane-c
run(-75, -13, 30, -13, 15)    // cross lane
export const STREETLIGHTS = poles.map(([x, z]) => L(`SL-${String(n++).padStart(3, '0')}`, +x.toFixed(1), +z.toFixed(1)))
// Broken poles concentrate on lane-a (Route A) and one on Paud Road.
const broken = { 'SL-016': [3, 10], 'SL-018': [2, 6], 'SL-019': [4, 12], 'SL-007': [1, 3], 'SL-029': [2, 5], 'SL-041': [2, 8] }
for (const s of STREETLIGHTS) if (broken[s.id]) { s.status = 'reported'; s.reports = broken[s.id][0]; s.reportedDaysAgo = broken[s.id][1] }
STREETLIGHTS.find((s) => s.id === 'SL-029').status = 'acknowledged'

// Footpath segments, hazards and signage. type decides which scoring bucket they feed.
export const ASSETS = [
  { id: 'FP-001', type: 'footpath', x: 38, z: 20, status: 'reported', reports: 3, reportedDaysAgo: 18, label: 'Footpath, inner lane east', note: 'Paver blocks missing for ~40 m' },
  { id: 'FP-002', type: 'footpath', x: 38, z: -40, status: 'reported', reports: 2, reportedDaysAgo: 9, label: 'Footpath near campus gate', note: 'Open utility chamber' },
  { id: 'FP-003', type: 'footpath', x: -27, z: 30, status: 'awaiting', reports: 4, reportedDaysAgo: 22, label: 'Footpath, Mayur Colony lane', note: 'Relaid last week, awaiting citizen OK' },
  { id: 'FP-004', type: 'footpath', x: 10, z: 50, status: 'reported', reports: 2, reportedDaysAgo: 5, label: 'Footpath, Paud Road', note: 'Hawker encroachment, forced onto road' },
  { id: 'IS-001', type: 'isolated', x: 35, z: -62, status: 'reported', reports: 2, reportedDaysAgo: 11, label: 'Isolated stretch, lane east', note: 'Blank compound wall, no shops' },
  { id: 'IS-002', type: 'isolated', x: -80, z: 20, status: 'reported', reports: 3, reportedDaysAgo: 14, label: 'Isolated stretch, depot road', note: 'Depot wall both sides after 9 pm' },
  { id: 'IS-003', type: 'isolated', x: -5, z: -13, status: 'reported', reports: 1, reportedDaysAgo: 3, label: 'Park edge, cross lane', note: 'Unlit park boundary' },
  { id: 'SG-001', type: 'signage', x: 35, z: 55, status: 'reported', reports: 1, reportedDaysAgo: 7, label: 'Crossing signage, lane east', note: 'No crossing sign or marking' },
  { id: 'SG-002', type: 'signage', x: -80, z: 55, status: 'reported', reports: 2, reportedDaysAgo: 30, label: 'Crossing signage, depot road', note: 'Faded zebra, no sign' },
  { id: 'HZ-001', type: 'hazard', x: 60, z: 50, status: 'reported', reports: 2, reportedDaysAgo: 2, label: 'Hazard near Anand Nagar stop', note: 'Debris pile blocking footpath' },
  { id: 'HZ-002', type: 'hazard', x: -30, z: 5, status: 'reported', reports: 3, reportedDaysAgo: 6, label: 'Stray dog pack, Mayur Colony', note: 'Reported chasing pedestrians' },
  { id: 'HZ-003', type: 'hazard', x: -30, z: -30, status: 'repaired', reports: 2, reportedDaysAgo: 20, resolvedDaysAgo: 15, label: 'Garbage pile, lane west', note: 'Cleared' },
  { id: 'HZ-004', type: 'hazard', x: 70, z: 50, status: 'repaired', reports: 1, reportedDaysAgo: 25, resolvedDaysAgo: 19, label: 'Pothole, Paud Road', note: 'Filled', reopened: 1 },
]

export const TYPE_META = {
  streetlight: { label: 'Streetlight', color: '#f59e0b', night: true, weight: 3, action: 'Repair streetlight' },
  footpath:    { label: 'Footpath',    color: '#ef4444', night: false, weight: 2, action: 'Improve footpath' },
  isolated:    { label: 'Isolated stretch', color: '#8b5cf6', night: true, weight: 3, action: 'Improve public lighting' },
  signage:     { label: 'Signage',     color: '#3b82f6', night: false, weight: 1, action: 'Improve signage' },
  hazard:      { label: 'Hazard',      color: '#f97316', night: false, weight: 1, action: 'Clear hazard' },
}

export const ACTIONS = [
  { id: 'repair_light', label: 'Repair streetlight', type: 'streetlight' },
  { id: 'footpath', label: 'Improve footpath', type: 'footpath' },
  { id: 'signage', label: 'Improve signage', type: 'signage' },
  { id: 'hazard', label: 'Clear hazard', type: 'hazard' },
  { id: 'lighting', label: 'Improve public lighting', type: 'isolated' },
]

// Routes as waypoint lists in scene units.
export const ROUTES = [
  { id: 'A', name: 'Route A', color: '#38bdf8', via: 'Inner lane east, Paud Road', points: [[55, -40], [37.5, -40], [37.5, 53], [-80, 53], [-80, 62]] },
  { id: 'B', name: 'Route B', color: '#a78bfa', via: 'Cross lane, Mayur Colony lane', points: [[55, -40], [37.5, -40], [37.5, -12], [-28, -12], [-28, 53], [-80, 53], [-80, 62]] },
  { id: 'C', name: 'Route C', color: '#34d399', via: 'Karve Road link, depot road', points: [[55, -40], [55, -73], [-78, -73], [-78, 62]] },
]
export const routeLength = (r) => r.points.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - r.points[i - 1][0], p[1] - r.points[i - 1][1]) : 0), 0) * 10

// Pune lat/lng of the two ends for the mini map.
export const GEO = { start: [18.5186, 73.8119], end: [18.5074, 73.8073] }
