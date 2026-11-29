// Sample data for the Kothrud–Karve Nagar–Deccan corridor, Pune.
// Locations are illustrative and already grid-snapped (~100 m). Not real incident data.
const d = (daysAgo) => new Date(Date.now() - daysAgo * 864e5).toISOString()
const exp = (daysAhead) => new Date(Date.now() + daysAhead * 864e5).toISOString()

const R = (id, category, lat, lng, note, daysAgo, opts = {}) => ({
  id: `seed-${id}`,
  category, lat_cell: lat, lng_cell: lng, note,
  status: opts.status || 'open',
  confirmations: opts.conf ?? 1,
  created_at: d(daysAgo),
  expires_at: exp(opts.expDays ?? 30),
  status_changed_at: opts.resolvedDaysAgo != null ? d(opts.resolvedDaysAgo) : null,
  still_broken: opts.stillBroken ?? 0,
  reopened_count: opts.reopened ?? 0,
  moderation: opts.moderation || 'approved',
  flags: opts.flags ?? 0,
})

export const SEED = [
  // Karve Nagar to Nal Stop (Cummins corridor)
  R(1, 'lighting',   18.494, 73.819, 'Lane behind Cummins hostel unlit after 8 pm', 12, { conf: 4 }),
  R(2, 'isolated',   18.497, 73.820, 'Nala-side stretch, no shops open at night', 9, { conf: 3 }),
  R(3, 'footpath',   18.500, 73.818, 'Footpath dug up near Karve Nagar signal', 20, { conf: 2 }),
  R(4, 'lighting',   18.503, 73.817, 'Two streetlights out near Mhatre bridge approach', 15, { conf: 5 }),
  R(5, 'help_point', 18.507, 73.817, 'Nal Stop metro, staffed till 11 pm', 30, { conf: 6, expDays: 90 }),
  R(6, 'lighting',   18.494, 73.819, 'Same lane, still dark', 4, { conf: 2 }),
  R(7, 'lighting',   18.495, 73.822, 'Hingne Khurd inner road dark patch', 7, { conf: 1 }),
  // Kothrud to Vanaz (MIT-WPU corridor)
  R(8, 'footpath',   18.516, 73.811, 'Broken paver blocks outside Kothrud depot', 18, { conf: 3 }),
  R(9, 'lighting',   18.512, 73.809, 'Inner lane towards Vanaz unlit after 8 pm', 10, { conf: 4 }),
  R(10,'isolated',   18.510, 73.809, 'Empty plot stretch, no footfall after 9', 6, { conf: 2 }),
  R(11,'help_point', 18.507, 73.807, 'Vanaz metro + PMPML stop, well lit', 40, { conf: 5, expDays: 90 }),
  R(12,'other',      18.515, 73.813, 'Stray dogs chase pedestrians near Mayur Colony', 3, { conf: 2 }),
  R(13,'lighting',   18.512, 73.809, 'Confirming dark inner lane', 2, { conf: 1 }),
  R(26,'footpath',   18.508, 73.809, 'Footpath missing, walking on road', 5, { conf: 2 }),
  R(27,'help_point', 18.512, 73.806, 'Paud Road main stretch, shops open till 11', 20, { conf: 4, expDays: 90 }),
  // Fergusson to Deccan
  R(14,'footpath',   18.522, 73.841, 'Open drain cover on FC Road side lane', 11, { conf: 3 }),
  R(15,'lighting',   18.519, 73.843, 'Goodluck chowk back lane, lights off', 8, { conf: 2 }),
  R(16,'help_point', 18.516, 73.841, 'Deccan bus stand, police chowky nearby', 50, { conf: 7, expDays: 90 }),
  R(17,'isolated',   18.518, 73.838, 'Riverside road quiet after 10 pm', 14, { conf: 2 }),
  R(18,'help_point', 18.511, 73.832, 'Garware metro station, active area', 35, { conf: 4, expDays: 90 }),
  R(19,'lighting',   18.509, 73.826, 'Lane behind SNDT poorly lit', 5, { conf: 3 }),
  // Resolved examples so time-to-action has data
  R(20,'lighting',   18.505, 73.822, 'Karve Road service lane light fixed', 25, { conf: 4, status: 'resolved', resolvedDaysAgo: 19 }),
  R(21,'footpath',   18.510, 73.829, 'Footpath relaid near Garware', 40, { conf: 3, status: 'resolved', resolvedDaysAgo: 31 }),
  R(22,'lighting',   18.520, 73.814, 'Paud Road junction lights restored', 22, { conf: 5, status: 'resolved', resolvedDaysAgo: 20 }),
  R(23,'other',      18.498, 73.815, 'Garbage pile blocking footpath cleared', 16, { conf: 2, status: 'resolved', resolvedDaysAgo: 12 }),
  R(24,'lighting',   18.517, 73.835, 'Acknowledged by ward office', 6, { conf: 3, status: 'acknowledged', resolvedDaysAgo: 2 }),
  R(28,'lighting',   18.516, 73.811, 'Marked fixed by ward, citizens disagree', 14, { conf: 3, status: 'awaiting', resolvedDaysAgo: 3, stillBroken: 1 }),
  R(29,'footpath',   18.503, 73.817, 'Reopened once after a closed-without-action', 30, { conf: 4, reopened: 1 }),
  R(25,'isolated',   18.514, 73.826, 'Short cut via Erandwane lane isolated', 9, { conf: 2 }),
  // Moderation samples: two new reports awaiting review, one live report flagged once
  R(30,'lighting',   18.511, 73.812, 'Streetlight flickering near Anand Nagar metro', 0, { conf: 1, moderation: 'pending' }),
  R(31,'other',      18.506, 73.820, 'Test test ignore', 0, { conf: 1, moderation: 'pending' }),
  R(32,'isolated',   18.520, 73.836, 'Quiet lane behind Goodluck cafe after 11', 4, { conf: 2, flags: 1 }),
]
