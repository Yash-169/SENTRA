export const PUNE_CENTER = [18.511, 73.816]
export const DEFAULT_ZOOM = 15

export const CATEGORIES = {
  lighting:   { label: 'No / poor lighting', mr: 'अपुरा प्रकाश', color: '#d97706', weight: 3 },
  footpath:   { label: 'Broken footpath',    mr: 'तुटलेला फूटपाथ', color: '#be123c', weight: 2 },
  isolated:   { label: 'Isolated stretch',   mr: 'निर्जन रस्ता', color: '#4f46e5', weight: 3 },
  help_point: { label: 'Help point / active area', mr: 'मदत केंद्र', color: '#1f9e95', weight: -2 },
  other:      { label: 'Other hazard',       mr: 'इतर', color: '#6b746e', weight: 1 },
}

export const STATUS = {
  open:         { label: 'Open',               color: 'bg-peach-100 text-amber-800' },
  acknowledged: { label: 'Acknowledged',       color: 'bg-brand-50 text-brand-600' },
  awaiting:     { label: 'Awaiting citizen OK', color: 'bg-plum-100 text-ink' },
  resolved:     { label: 'Resolved',           color: 'bg-lime-300 text-ink' },
  cleared:      { label: 'Cleared',            color: 'bg-gray-200 text-gray-500' },
}

// Reports in these statuses are treated as fixed for routing (shown grey on the map).
export const FIXED = new Set(['awaiting', 'resolved', 'cleared'])
// Categories that only matter after dark.
export const NIGHT_ONLY = new Set(['lighting', 'isolated'])
// Pune sunset ranges roughly 18:00 to 19:15 across the year. Assumption: night = 18:30 to 06:30.
export const isNightAt = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  const t = h + m / 60
  return t >= 18.5 || t < 6.5
}
export const nowHHMM = () => new Date().toTimeString().slice(0, 5)
// Votes needed from citizens to reopen a report an institution marked fixed.
export const REOPEN_VOTES = 2
// Flags from different devices that send a live report back to the moderation queue.
export const FLAG_LIMIT = 2
// Votes from different citizens needed to clear (archive) a resolved report from the map.
export const CLEAR_VOTES = 3
// Moderation: 'pending' (new or re-flagged), 'approved', 'dismissed'. Seed rows without the field count as approved.
export const isPublic = (r) => (r.moderation || 'approved') === 'approved'

// Transit stops used by the accessible-transport factor. Step-free status from the metro's published
// accessibility (lifts at all Pune Metro stations) and an assumption that PMPML kerbside stops are not.
export const TRANSIT = [
  { id: 'm-vanaz',   name: 'Vanaz Metro',            lat: 18.5074, lng: 73.8073, stepFree: true },
  { id: 'm-anand',   name: 'Anand Nagar Metro',      lat: 18.5080, lng: 73.8130, stepFree: true },
  { id: 'm-ideal',   name: 'Ideal Colony Metro',     lat: 18.5082, lng: 73.8195, stepFree: true },
  { id: 'm-nalstop', name: 'Nal Stop Metro',         lat: 18.5068, lng: 73.8172, stepFree: true },
  { id: 'm-garware', name: 'Garware College Metro',  lat: 18.5112, lng: 73.8318, stepFree: true },
  { id: 'm-deccan',  name: 'Deccan Gymkhana Metro',  lat: 18.5160, lng: 73.8400, stepFree: true },
  { id: 'b-kothrud', name: 'Kothrud Depot bus stop', lat: 18.5075, lng: 73.8060, stepFree: false },
  { id: 'b-karve',   name: 'Karve Nagar bus stop',   lat: 18.4950, lng: 73.8185, stepFree: false },
  { id: 'b-sndt',    name: 'SNDT bus stop',          lat: 18.5082, lng: 73.8262, stepFree: false },
  { id: 'b-deccan',  name: 'Deccan bus stand',       lat: 18.5158, lng: 73.8408, stepFree: false },
]

// Preset demo pairs in the Kothrud–Karve Nagar–Deccan corridor.
export const PLACES = [
  { id: 'cummins',  name: 'Cummins College, Karve Nagar', lat: 18.4917, lng: 73.8187 },
  { id: 'nalstop',  name: 'Nal Stop Metro',               lat: 18.5068, lng: 73.8172 },
  { id: 'mitwpu',   name: 'MIT-WPU, Kothrud',             lat: 18.5186, lng: 73.8119 },
  { id: 'vanaz',    name: 'Vanaz Metro',                  lat: 18.5074, lng: 73.8073 },
  { id: 'fergusson',name: 'Fergusson College Gate',       lat: 18.5246, lng: 73.8408 },
  { id: 'deccan',   name: 'Deccan Gymkhana Bus Stand',    lat: 18.5158, lng: 73.8408 },
  { id: 'garware',  name: 'Garware College Metro',        lat: 18.5112, lng: 73.8318 },
  { id: 'sndt',     name: 'SNDT College, Karve Road',     lat: 18.5078, lng: 73.8262 },
]

export const EXPIRY_OPTIONS = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
]

// Privacy: snap to ~100 m grid before storing. Never store raw coordinates.
export const GRID = 0.001
export const snap = (v) => Math.round(v / GRID) * GRID
export const cellKey = (lat, lng) => `${snap(lat).toFixed(3)},${snap(lng).toFixed(3)}`

// Illustrative positions for the category of "isolated spots" Pune Police asked PMC to light after
// October 2025 (274 citywide). SAMPLE placements near the demo corridor, not the official list.
export const POLICE_SPOTS = [
  { id: 'p1', lat: 18.4965, lng: 73.8215, label: 'Nala-side approach, Hingne' },
  { id: 'p2', lat: 18.5095, lng: 73.8085, label: 'Vanaz back lane' },
  { id: 'p3', lat: 18.5175, lng: 73.8375, label: 'Riverside stretch, Deccan' },
  { id: 'p4', lat: 18.5035, lng: 73.8245, label: 'Karve Road service lane' },
  { id: 'p5', lat: 18.5215, lng: 73.8105, label: 'Paud Road junction underpass' },
  { id: 'p6', lat: 18.4925, lng: 73.8145, label: 'Hingne Khurd open plot' },
]

// Which institution owns a cell. Simple boxes for the demo; real data would use PMC ward polygons.
export const WARDS = [
  { id: 'karvenagar', name: 'Karve Nagar ward office',  test: (la, ln) => la < 18.505 },
  { id: 'kothrud',    name: 'Kothrud ward office',      test: (la, ln) => la >= 18.505 && ln < 73.822 },
  { id: 'deccan',     name: 'Deccan / Shivajinagar ward', test: () => true },
]
export const wardOf = (la, ln) => WARDS.find((w) => w.test(la, ln))
