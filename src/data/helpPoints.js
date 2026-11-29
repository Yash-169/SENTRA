// Help points directory. Every entry says where its details were checked and when.
// Map pins are approximate. Directions links search by name so Google resolves the real place.
// No medical advice is given anywhere: these are locations and phone lines only.
export const LAST_CHECKED = '2026-11-29'

export const HELP_POINTS = [
  {
    id: 'dmh',
    type: 'Hospital · 24×7 emergency',
    name: 'Deenanath Mangeshkar Hospital',
    area: 'Near Mhatre Bridge, Erandwane, Pune 411004',
    lat: 18.5029, lng: 73.8326,
    phone: '020 4015 1540', phoneLabel: 'Ambulance line on the hospital website',
    notes: 'Emergency department open 24×7. In-house pharmacy; its hours were not confirmed, so ask at the desk.',
    verification: 'official',
    source: 'dmhospital.org, Emergency Medicine page',
    sourceUrl: 'https://dmhospital.org/specialty-details/EMERGENCY-MEDICINE',
    query: 'Deenanath Mangeshkar Hospital, Erandwane, Pune',
  },
  {
    id: 'deccan-ps',
    type: 'Police station',
    name: 'Deccan Police Station',
    area: '759/5 Prabhat Road, Deccan Gymkhana, Pune 411004',
    lat: 18.5138, lng: 73.8368,
    notes: 'For emergencies call 112. Station phone numbers differ between directories, so none is listed here.',
    verification: 'directory',
    source: 'Third-party directory listing (indiacustomercare.com)',
    sourceUrl: 'https://www.indiacustomercare.com/pune-district-police-maharashtra-contact-no',
    query: 'Deccan Police Station, Prabhat Road, Pune',
  },
  {
    id: 'kothrud-ps',
    type: 'Police station',
    name: 'Kothrud Police Station',
    area: 'Paud Road, near Vanaz, Kothrud, Pune',
    lat: 18.5071, lng: 73.8102,
    notes: 'For emergencies call 112. Directory phone numbers were not independently confirmed.',
    verification: 'directory',
    source: 'Third-party directory listing (indiacustomercare.com)',
    sourceUrl: 'https://www.indiacustomercare.com/pune-district-police-maharashtra-contact-no',
    query: 'Kothrud Police Station, Paud Road, Pune',
  },
  {
    id: 'deccan-chowki',
    type: 'Police booth (chowki)',
    name: 'Deccan Gymkhana Police Chowki',
    area: 'Near Kamala Nehru Park Road, Deccan, Pune',
    lat: 18.5160, lng: 73.8385,
    notes: 'Smaller police post. The listing has no street address, so the pin is approximate.',
    verification: 'directory',
    source: 'Third-party directory listing (dwello.in)',
    sourceUrl: 'https://dwello.in/locations/kamala-nehru-park-road-deccan-pune-overview/police-stations',
    query: 'Deccan Gymkhana Police Chowki, Pune',
  },
  {
    id: 'osc',
    type: 'One Stop Centre (Sakhi)',
    name: 'Sakhi One Stop Centre, Pune district',
    area: 'Address not yet verified. Call 181, which connects to the nearest One Stop Centre.',
    lat: null, lng: null,
    phone: '181', phoneLabel: 'Women Helpline (Ministry of WCD)',
    notes: 'Medical, police, legal and counselling support under one roof, with short-stay shelter. No pin is shown until the address is confirmed from the Ministry list.',
    verification: 'pending',
    source: 'Ministry of WCD list of functional One Stop Centres (Pune entry not yet confirmed)',
    sourceUrl: 'https://wcd.nic.in/sites/default/files/Details%20of%20704%20functional%20One%20Stop%20Centres%28OSCs%29_1.pdf',
  },
  {
    id: 'nsm',
    type: 'NGO · domestic abuse support',
    name: 'Nari Samata Manch',
    area: 'Phone support. Address intentionally not shown.',
    lat: null, lng: null,
    phone: '020 2447 3116', phoneLabel: 'Helpline as listed',
    notes: 'Listed for domestic abuse cases. Confirm hours by phone.',
    verification: 'directory',
    source: 'NCRA-TIFR internal committee, Pune helplines page',
    sourceUrl: 'https://www.ncra.tifr.res.in/~internalcommittee/helpline.html',
  },
]

export const HELPLINES = [
  { num: '112', label: 'Emergency: police, fire, ambulance' },
  { num: '1091', label: 'Women Helpline' },
  { num: '181', label: 'Women Helpline (WCD), connects to One Stop Centres' },
]

export const directionsUrl = (h) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(h.query)}&travelmode=walking`

export const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
