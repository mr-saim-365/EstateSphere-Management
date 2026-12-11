// EstateSphere Manage demo data. Everything is fictional and generated relative to today,
// so rent due dates, overdue accounts and expiring leases always look current.
const M = '/media'
const DAY = 864e5
const HOUR = 36e5

export const monthKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}` }
export const addMonths = (d, n) => { const x = new Date(d); x.setDate(1); x.setMonth(x.getMonth() + n); return x }
const iso = (d) => new Date(d).toISOString()
const dueDate = (month, day) => { const [y, m] = month.split('-').map(Number); return new Date(y, m - 1, day, 23, 59).toISOString() }
const firstOfMonth = (offset) => { const d = addMonths(new Date(), offset); d.setHours(0, 0, 0, 0); return d }

export const owners = [
  { id: 'o-nadeem', name: 'Nadeem Akhtar', phone: '+92 300 845 2210', email: 'nadeem.akhtar@example.com', city: 'Lahore', feePct: 8, approvalLimit: 50000, bank: 'Meezan Bank, account ending 4417', agreementStart: '2023-03-01', channel: 'WhatsApp', tone: '#4F6D74' },
  { id: 'o-farah', name: 'Farah Siddiqui', phone: '+92 321 440 9182', email: 'farah.s@example.com', city: 'Islamabad', feePct: 7, approvalLimit: 40000, bank: 'HBL, account ending 0921', agreementStart: '2024-01-01', channel: 'Email', tone: '#85601F' },
  { id: 'o-crescent', name: 'Crescent Holdings (Pvt) Ltd', phone: '+92 21 3587 1100', email: 'accounts@crescent.example.com', city: 'Karachi', feePct: 6, approvalLimit: 100000, bank: 'UBL, account ending 7740', agreementStart: '2022-07-01', channel: 'Email', tone: '#2B4A53' },
]

export const properties = [
  { id: 'p-gh', name: 'Gulberg Heights', type: 'Apartment building', city: 'Lahore', area: 'Gulberg III', address: '22 Main Boulevard, Gulberg III, Lahore', owners: [{ ownerId: 'o-nadeem', share: 100 }], image: `${M}/t-city/ext-building.jpg`, yearBuilt: 2019, amenities: ['Lift', 'Backup generator', 'Security', 'Covered parking', 'Water tank'] },
  { id: 'p-csv', name: 'Clifton Sea View Apartments', type: 'Apartment building', city: 'Karachi', area: 'Clifton Block 2', address: 'Plot 14, Block 2, Clifton, Karachi', owners: [{ ownerId: 'o-crescent', share: 100 }], image: `${M}/exteriors/midrise-0.jpg`, yearBuilt: 2021, amenities: ['Lift', 'Sea view', 'Security', 'Backup power'] },
  { id: 'p-dha', name: 'House 14-C, DHA Phase 6', type: 'House', city: 'Lahore', area: 'DHA Phase 6', address: 'House 14, Street 3, Sector C, DHA Phase 6, Lahore', owners: [{ ownerId: 'o-farah', share: 60 }, { ownerId: 'o-nadeem', share: 40 }], image: `${M}/exteriors/house-0.jpg`, yearBuilt: 2018, amenities: ['Lawn', 'Servant quarter', 'Solar panels', 'Garage'] },
  { id: 'p-f7', name: 'House 7, F-7/2', type: 'House', city: 'Islamabad', area: 'F-7', address: 'House 7, Street 21, F-7/2, Islamabad', owners: [{ ownerId: 'o-farah', share: 100 }], image: `${M}/exteriors/house-1.jpg`, yearBuilt: 2012, amenities: ['Lawn', 'Hill view', 'Separate upper portion'] },
  { id: 'p-bao', name: 'Blue Area Office Suites', type: 'Office building', city: 'Islamabad', area: 'Blue Area', address: '3rd floor, Jinnah Avenue, Blue Area, Islamabad', owners: [{ ownerId: 'o-crescent', share: 100 }], image: `${M}/exteriors/commercial-0.jpg`, yearBuilt: 2016, amenities: ['Lift', 'Central air conditioning', 'Backup power', 'Parking'] },
]

export const units = [
  { id: 'u-gh-1a', propertyId: 'p-gh', label: 'Apartment 1A', type: '1-bed apartment', beds: 1, baths: 1, sizeSqft: 750, rent: 85000, photos: [`${M}/p-stone/photo-living.jpg`, `${M}/p-stone/photo-kitchen.jpg`] },
  { id: 'u-gh-1b', propertyId: 'p-gh', label: 'Apartment 1B', type: '1-bed apartment', beds: 1, baths: 1, sizeSqft: 760, rent: 88000, photos: [`${M}/p-blush/photo-living.jpg`] },
  { id: 'u-gh-2a', propertyId: 'p-gh', label: 'Apartment 2A', type: '2-bed apartment', beds: 2, baths: 2, sizeSqft: 1150, rent: 120000, photos: [`${M}/p-coastal/photo-living.jpg`] },
  { id: 'u-gh-2b', propertyId: 'p-gh', label: 'Apartment 2B', type: '2-bed apartment', beds: 2, baths: 2, sizeSqft: 1150, rent: 125000, photos: [`${M}/p-oak/photo-living.jpg`, `${M}/p-oak/photo-kitchen.jpg`], maintenance: true },
  { id: 'u-gh-3a', propertyId: 'p-gh', label: 'Apartment 3A', type: '2-bed apartment', beds: 2, baths: 2, sizeSqft: 1180, rent: 128000, photos: [`${M}/p-family/photo-living.jpg`] },
  { id: 'u-gh-3b', propertyId: 'p-gh', label: 'Apartment 3B', type: '3-bed apartment', beds: 3, baths: 3, sizeSqft: 1650, rent: 165000, photos: [`${M}/t-city/poster-living.jpg`, `${M}/p-charcoal/photo-kitchen.jpg`] },
  { id: 'u-csv-101', propertyId: 'p-csv', label: 'Flat 101', type: '2-bed apartment', beds: 2, baths: 2, sizeSqft: 1300, rent: 140000, photos: [`${M}/p-coastal/photo-living.jpg`] },
  { id: 'u-csv-102', propertyId: 'p-csv', label: 'Flat 102', type: '2-bed apartment', beds: 2, baths: 2, sizeSqft: 1300, rent: 140000, photos: [`${M}/p-stone/photo-living.jpg`] },
  { id: 'u-csv-201', propertyId: 'p-csv', label: 'Flat 201', type: '3-bed apartment', beds: 3, baths: 3, sizeSqft: 1950, rent: 180000, photos: [`${M}/p-charcoal/photo-living.jpg`] },
  { id: 'u-csv-202', propertyId: 'p-csv', label: 'Flat 202', type: '3-bed apartment', beds: 3, baths: 3, sizeSqft: 1950, rent: 185000, photos: [`${M}/t-marina/photo-living.jpg`, `${M}/t-marina/photo-kitchen.jpg`, `${M}/t-marina/photo-master.jpg`, `${M}/t-marina/photo-bath.jpg`], tourId: 't-marina' },
  { id: 'u-dha-main', propertyId: 'p-dha', label: 'Whole house', type: '5-bed house (1 kanal)', beds: 5, baths: 6, sizeSqft: 4500, rent: 380000, photos: [`${M}/t-garden/photo-drawing.jpg`, `${M}/t-garden/photo-living.jpg`] },
  { id: 'u-f7-ground', propertyId: 'p-f7', label: 'Ground portion', type: '4-bed ground portion', beds: 4, baths: 4, sizeSqft: 3000, rent: 450000, photos: [`${M}/t-oakwood/photo-drawing.jpg`] },
  { id: 'u-f7-upper', propertyId: 'p-f7', label: 'Upper portion', type: '3-bed upper portion', beds: 3, baths: 3, sizeSqft: 2200, rent: 220000, photos: [`${M}/p-family/photo-master.jpg`] },
  { id: 'u-bao-301', propertyId: 'p-bao', label: 'Suite 301', type: 'Office suite', beds: 0, baths: 2, sizeSqft: 2400, rent: 420000, photos: [`${M}/exteriors/commercial-0.jpg`] },
  { id: 'u-bao-302', propertyId: 'p-bao', label: 'Suite 302', type: 'Office suite', beds: 0, baths: 2, sizeSqft: 2200, rent: 390000, photos: [`${M}/exteriors/commercial-2.jpg`] },
  { id: 'u-bao-303', propertyId: 'p-bao', label: 'Suite 303', type: 'Office suite', beds: 0, baths: 1, sizeSqft: 1600, rent: 300000, photos: [`${M}/exteriors/commercial-2.jpg`] },
]

const T = (id, name, unitId, extra) => ({ id, name, unitId, channel: 'WhatsApp', ...extra })
export const tenants = [
  T('t-usman', 'Usman Ali', 'u-gh-1a', { phone: '+92 300 112 7781', email: 'usman.ali@example.com', household: [], emergency: { name: 'Asif Ali', relation: 'Brother', phone: '+92 301 554 0910' } }),
  T('t-sana', 'Sana Iqbal', 'u-gh-1b', { phone: '+92 333 210 4498', email: 'sana.iqbal@example.com', household: [], emergency: { name: 'Iqbal Hussain', relation: 'Father', phone: '+92 300 990 1122' } }),
  T('t-kashif', 'Kashif Mehmood', 'u-gh-2a', { phone: '+92 321 778 0043', email: 'kashif.m@example.com', household: [{ name: 'Amna Kashif', relation: 'Wife' }, { name: 'Zoya', relation: 'Daughter' }], emergency: { name: 'Tariq Mehmood', relation: 'Brother', phone: '+92 345 118 2200' } }),
  T('t-mariam', 'Mariam Javed', 'u-gh-3a', { phone: '+92 302 667 1905', email: 'mariam.j@example.com', household: [{ name: 'Omer Javed', relation: 'Husband' }], emergency: { name: 'Javed Akram', relation: 'Father', phone: '+92 300 441 8890' } }),
  T('t-hira', 'Hira Shahid', 'u-gh-3b', { phone: '+92 300 455 3321', email: 'hira.shahid@example.com', household: [{ name: 'Shahid Mahmood', relation: 'Husband' }, { name: 'Ahmed', relation: 'Son' }], emergency: { name: 'Nasreen Akhtar', relation: 'Mother', phone: '+92 333 812 7741' } }),
  T('t-faisal', 'Faisal Khan', 'u-csv-101', { phone: '+92 345 221 0987', email: 'faisal.khan@example.com', household: [], emergency: { name: 'Sadia Khan', relation: 'Sister', phone: '+92 321 400 7781' } }),
  T('t-rabia', 'Rabia Anwar', 'u-csv-102', { phone: '+92 333 909 1286', email: 'rabia.anwar@example.com', household: [{ name: 'Anwar Hussain', relation: 'Father' }], emergency: { name: 'Anwar Hussain', relation: 'Father', phone: '+92 300 909 1287' } }),
  T('t-danish', 'Danish Ahmed', 'u-csv-201', { phone: '+92 321 650 3390', email: 'danish.ahmed@example.com', household: [{ name: 'Mehak Danish', relation: 'Wife' }], emergency: { name: 'Fawad Ahmed', relation: 'Brother', phone: '+92 345 770 6612' } }),
  T('t-javed', 'Javed Hussain', 'u-dha-main', { phone: '+92 300 401 5566', email: 'javed.hussain@example.com', household: [{ name: 'Shazia Javed', relation: 'Wife' }, { name: 'Ali', relation: 'Son' }, { name: 'Fatima', relation: 'Daughter' }], emergency: { name: 'Shazia Javed', relation: 'Wife', phone: '+92 301 401 5567' } }),
  T('t-becker', 'Thomas Becker', 'u-f7-ground', { phone: '+92 51 2200 7741', email: 't.becker@example.org', channel: 'Email', household: [{ name: 'Anna Becker', relation: 'Wife' }], emergency: { name: 'Embassy duty office', relation: 'Employer', phone: '+92 51 2200 7700' } }),
  T('t-zainab', 'Zainab Raza', 'u-f7-upper', { phone: '+92 333 515 6024', email: 'zainab.raza@example.com', household: [], emergency: { name: 'Raza Abbas', relation: 'Father', phone: '+92 300 515 6020' } }),
  T('t-nexa', 'Nexa Software (Pvt) Ltd', 'u-bao-301', { contact: 'Ahmad Farooq, admin manager', phone: '+92 51 8435 210', email: 'admin@nexa.example.com', channel: 'Email', household: [], emergency: { name: 'Ahmad Farooq', relation: 'Admin manager', phone: '+92 300 512 7744' } }),
  T('t-greenleaf', 'GreenLeaf Pharma', 'u-bao-302', { contact: 'Saima Nadeem, office manager', phone: '+92 51 2894 470', email: 'office@greenleaf.example.com', channel: 'Email', household: [], emergency: { name: 'Saima Nadeem', relation: 'Office manager', phone: '+92 321 449 1902' } }),
]

export const vendors = [
  { id: 'v-rafiq', name: 'Rafiq Plumbing Services', contact: 'Rafiq Ahmed', phone: '+92 300 470 1188', trades: ['Plumbing', 'Gas'], cities: ['Lahore'], rate: 'PKR 2,500 call-out, PKR 1,500 per hour', availability: 'Mon to Sat, 8:00 to 20:00', rating: 4.8, emergency: true },
  { id: 'v-spark', name: 'Bright Spark Electricals', contact: 'Imtiaz Hussain', phone: '+92 321 600 4412', trades: ['Electrical'], cities: ['Lahore', 'Islamabad'], rate: 'PKR 2,000 call-out, PKR 1,800 per hour', availability: 'Every day, 9:00 to 21:00', rating: 4.6, emergency: true },
  { id: 'v-coolbreeze', name: 'CoolBreeze AC Services', contact: 'Naveed Anjum', phone: '+92 333 470 2290', trades: ['Air conditioning'], cities: ['Lahore', 'Islamabad'], rate: 'PKR 3,500 per unit service', availability: 'Mon to Sat, 9:00 to 19:00', rating: 4.7 },
  { id: 'v-fixright', name: 'FixRight Maintenance', contact: 'Arshad Mehmood', phone: '+92 300 880 3317', trades: ['General repairs', 'Carpentry', 'Painting'], cities: ['Lahore'], rate: 'PKR 2,000 per visit, materials extra', availability: 'Mon to Sat, 9:00 to 18:00', rating: 4.4 },
  { id: 'v-karachifix', name: 'Karachi Fix-It', contact: 'Shahzad Baloch', phone: '+92 345 300 7781', trades: ['Plumbing', 'General repairs', 'Electrical'], cities: ['Karachi'], rate: 'PKR 2,500 call-out', availability: 'Every day, 24 hours for emergencies', rating: 4.5, emergency: true },
  { id: 'v-safehome', name: 'SafeHome Pest Control', contact: 'Kamran Shah', phone: '+92 321 990 1150', trades: ['Pest control'], cities: ['Lahore', 'Karachi', 'Islamabad'], rate: 'From PKR 8,000 per flat', availability: 'Mon to Sat', rating: 4.3 },
  { id: 'v-margalla', name: 'Margalla Maintenance', contact: 'Zubair Khan', phone: '+92 333 512 6609', trades: ['General repairs', 'Carpentry', 'Plumbing'], cities: ['Islamabad'], rate: 'PKR 2,200 per visit', availability: 'Mon to Sat, 9:00 to 18:00', rating: 4.6 },
  { id: 'v-liftco', name: 'Capital Lift Services', contact: 'Hamid Raza', phone: '+92 51 2611 900', trades: ['Lifts'], cities: ['Islamabad', 'Lahore'], rate: 'Annual contract, parts extra', availability: 'Every day, 24 hours', rating: 4.2, emergency: true },
]

// lease: [id, unitId, tenantId, startOffsetMonths, termMonths, rent, dueDay, extra]
const LEASES = [
  ['l-usman', 'u-gh-1a', 't-usman', -10, 12, 85000, 5],
  ['l-sana-old', 'u-gh-1b', 't-sana', -24, 12, 80000, 5, { status: 'Renewed' }],
  ['l-sana', 'u-gh-1b', 't-sana', -12, 24, 88000, 5],
  ['l-kashif', 'u-gh-2a', 't-kashif', -8, 12, 120000, 5],
  ['l-mariam', 'u-gh-3a', 't-mariam', -5, 12, 128000, 5],
  ['l-hira', 'u-gh-3b', 't-hira', -10, 12, 165000, 15],
  ['l-faisal', 'u-csv-101', 't-faisal', -7, 12, 140000, 5],
  ['l-rabia', 'u-csv-102', 't-rabia', -4, 12, 140000, 5],
  ['l-danish', 'u-csv-201', 't-danish', -9, 12, 180000, 5],
  ['l-javed', 'u-dha-main', 't-javed', -14, 24, 380000, 5],
  ['l-becker', 'u-f7-ground', 't-becker', -6, 24, 450000, 1],
  ['l-zainab', 'u-f7-upper', 't-zainab', -9, 12, 220000, 5],
  ['l-nexa', 'u-bao-301', 't-nexa', -20, 36, 420000, 1],
  ['l-greenleaf', 'u-bao-302', 't-greenleaf', -3, 24, 390000, 1],
]

export function makeManageSeed() {
  const now = new Date()
  const leases = LEASES.map(([id, unitId, tenantId, s, term, rent, dueDay, extra = {}]) => {
    const start = firstOfMonth(s)
    // Hira's lease ends in about seven weeks so the renewal alert and the AI-drafted notice show up
    const end = id === 'l-hira' ? new Date(now.getTime() + 52 * DAY) : id === 'l-zainab' ? new Date(now.getTime() + 84 * DAY) : new Date(addMonths(start, term).getTime() - DAY)
    const unit = units.find((u) => u.id === unitId)
    return {
      id, unitId, tenantId, start: iso(start), end: iso(end), rent, deposit: rent * (unit.beds === 0 ? 3 : 2), dueDay,
      escalationPct: 10, terms: unit.beds === 0 ? 'Commercial use only. Tenant pays electricity, gas and internet. Fit-out changes need written approval.' : 'Residential use only. Tenant pays electricity, gas and internet. No sub-letting. One month notice to vacate.',
      status: extra.status || null, renewal: null, moveOut: null,
    }
  })

  // ---- rent charges and payments for the last six months plus this month
  const charges = []
  const payments = []
  let receipt = 1040
  const curMonth = monthKey(now)
  leases.filter((l) => l.status !== 'Renewed').forEach((l) => {
    for (let k = -6; k <= 0; k++) {
      const mStart = firstOfMonth(k)
      if (mStart < new Date(l.start)) continue
      const month = monthKey(mStart)
      const due = dueDate(month, l.dueDay)
      const ch = { id: `c-${l.id}-${month}`, leaseId: l.id, unitId: l.unitId, tenantId: l.tenantId, month, due, amount: l.rent, type: 'Rent' }
      charges.push(ch)
      const dueT = new Date(due).getTime()
      const pay = (amount, daysAfterDue, method = 'Bank transfer') => {
        const at = Math.min(dueT + daysAfterDue * DAY - 9 * HOUR, now.getTime() - HOUR)
        payments.push({ id: `pay-${receipt}`, chargeId: ch.id, tenantId: l.tenantId, unitId: l.unitId, amount, date: iso(at), method, ref: `TRX${(receipt * 7919) % 1000000}`, receiptNo: `R-${receipt++}` })
      }
      const current = month === curMonth
      if (current && dueT > now.getTime()) continue // not due yet (Hira, Becker next month…)
      if (l.id === 'l-kashif') {
        if (current) continue // overdue this month
        const late = [9, 12, 4, 15, 11, 7][(k + 6) % 6]
        pay(l.rent, late, 'Cash')
        if (late > 5) charges.push({ id: `c-${l.id}-${month}-fee`, leaseId: l.id, unitId: l.unitId, tenantId: l.tenantId, month, due: iso(dueT + 5 * DAY), amount: 2000, type: 'Late fee' }), pay(2000, late, 'Cash')
        continue
      }
      if (l.id === 'l-danish' && current) continue // overdue this month
      if (l.id === 'l-danish' && k === -1) { pay(l.rent, 13); continue }
      if (l.id === 'l-rabia' && current) { pay(70000, 2, 'JazzCash'); continue } // partial
      pay(l.rent, [-2, -1, 0, 1, 2][(k + l.dueDay + l.rent / 1000) % 5], l.tenantId === 't-faisal' ? 'Easypaisa' : l.tenantId === 't-becker' ? 'Cheque' : 'Bank transfer')
    }
  })

  // ---- work orders
  const ago = (ms) => iso(now.getTime() - ms)
  const WO = (o) => ({ photos: [], completionPhotos: [], notes: [], timeline: [], vendorId: null, scheduledAt: null, estimate: null, finalCost: null, rating: null, approval: null, vendorStatus: null, closedAt: null, waitingReason: null, preferredTime: 'Any time', emergency: false, ...o, updatedAt: o.updatedAt || o.createdAt })
  const ev = (at, who, text) => ({ at, who, text })
  const workOrders = [
    WO({ id: 'WO-2041', unitId: 'u-csv-201', tenantId: 't-danish', title: 'Water coming through the bedroom ceiling', description: 'Water is dripping from the ceiling in the main bedroom. It started an hour ago and is getting worse. I think it is coming from the flat above.', category: 'Plumbing', priority: 'Emergency', emergency: true, status: 'New', createdAt: ago(25 * 60e3), triage: { category: 'Plumbing', urgency: 'Emergency', reason: 'Active water leak from above can damage the ceiling and wiring.', question: 'Is the water near any light fittings or sockets?', answer: 'Yes, near the ceiling light.' },
      timeline: [ev(ago(25 * 60e3), 'Danish Ahmed', 'Reported from the tenant portal'), ev(ago(24 * 60e3), 'AI triage', 'Marked as emergency: active leak near a light fitting. Staff notified.')] }),
    WO({ id: 'WO-2040', unitId: 'u-gh-1a', tenantId: 't-usman', title: 'Bathroom exhaust fan not working', description: 'The exhaust fan in the bathroom stopped working. The switch light comes on but the fan does not turn.', category: 'Electrical', priority: 'Low', status: 'New', createdAt: ago(3 * HOUR), triage: { category: 'Electrical', urgency: 'Low', reason: 'Inconvenience only, no safety risk.', question: 'Does the fan make any humming sound?', answer: 'No sound at all.' },
      timeline: [ev(ago(3 * HOUR), 'Usman Ali', 'Reported from the tenant portal')] }),
    WO({ id: 'WO-2038', unitId: 'u-f7-upper', tenantId: 't-zainab', title: 'AC not cooling in the main bedroom', description: 'The split AC in the main bedroom runs but blows warm air.', category: 'Air conditioning', priority: 'High', status: 'Assigned', vendorId: 'v-coolbreeze', scheduledAt: iso(new Date(now.getTime() + DAY).setHours(11, 0, 0, 0)), estimate: 6500, createdAt: ago(20 * HOUR),
      timeline: [ev(ago(20 * HOUR), 'Zainab Raza', 'Reported from the tenant portal'), ev(ago(18 * HOUR), 'Sadia Karim', 'Assigned to CoolBreeze AC Services'), ev(ago(16 * HOUR), 'CoolBreeze AC Services', 'Accepted. Visit booked for tomorrow at 11:00')], vendorStatus: 'Accepted' }),
    WO({ id: 'WO-2036', unitId: 'u-dha-main', tenantId: 't-javed', title: 'Main gate motor jammed', description: 'The automatic gate stops halfway and makes a grinding noise.', category: 'General repairs', priority: 'Medium', status: 'In Progress', vendorId: 'v-fixright', scheduledAt: ago(5 * HOUR), estimate: 12000, createdAt: ago(2 * DAY),
      timeline: [ev(ago(2 * DAY), 'Javed Hussain', 'Reported by phone, logged by Sadia Karim'), ev(ago(2 * DAY - 2 * HOUR), 'Sadia Karim', 'Assigned to FixRight Maintenance'), ev(ago(5 * HOUR), 'FixRight Maintenance', 'Arrived on site')], vendorStatus: 'Arrived' }),
    WO({ id: 'WO-2033', unitId: 'u-gh-2a', tenantId: 't-kashif', title: 'Bedroom window does not lock', description: 'The sliding window latch in the children’s bedroom is broken, so the window cannot be locked.', category: 'Carpentry', priority: 'Medium', status: 'In Progress', vendorId: 'v-fixright', estimate: 4500, createdAt: ago(9 * DAY),
      timeline: [ev(ago(9 * DAY), 'Kashif Mehmood', 'Reported from the tenant portal'), ev(ago(8 * DAY), 'Sadia Karim', 'Assigned to FixRight Maintenance'), ev(ago(6 * DAY), 'FixRight Maintenance', 'Visited. New latch ordered from the supplier.')], vendorStatus: 'Arrived' }),
    WO({ id: 'WO-2031', unitId: 'u-gh-2b', tenantId: null, title: 'Replace kitchen cabinets before re-letting', description: 'Cabinet doors are swollen from water damage. Quote is for new laminated cabinets, worktop and fitting before the flat is advertised again.', category: 'Carpentry', priority: 'Medium', status: 'Waiting', waitingReason: 'Owner approval', vendorId: 'v-fixright', estimate: 185000, createdAt: ago(4 * DAY),
      photos: [`${M}/p-oak/photo-kitchen.jpg`],
      approval: { status: 'pending', requestedAt: ago(3 * DAY), quote: 'FixRight Maintenance quote Q-7781: cabinets PKR 128,000, worktop PKR 42,000, fitting PKR 15,000.' },
      timeline: [ev(ago(4 * DAY), 'Sadia Karim', 'Created after the move-out inspection'), ev(ago(3 * DAY), 'Sadia Karim', 'Quote of PKR 185,000 is above Nadeem Akhtar’s limit of PKR 50,000. Sent for owner approval.')] }),
    WO({ id: 'WO-2029', unitId: 'u-bao-302', tenantId: 't-greenleaf', title: 'Lift call button on 3rd floor not responding', description: 'The up button on our floor does not light up or call the lift.', category: 'Lifts', priority: 'High', status: 'Waiting', waitingReason: 'Parts', vendorId: 'v-liftco', estimate: 28000, createdAt: ago(3 * DAY),
      timeline: [ev(ago(3 * DAY), 'GreenLeaf Pharma', 'Reported by email'), ev(ago(3 * DAY - 4 * HOUR), 'Sadia Karim', 'Assigned to Capital Lift Services'), ev(ago(2 * DAY), 'Capital Lift Services', 'Button panel needs replacing. Part ordered, arriving in 3 days.')], vendorStatus: 'Arrived' }),
    WO({ id: 'WO-2024', unitId: 'u-gh-3b', tenantId: 't-hira', title: 'Kitchen sink blocked', description: 'Water drains very slowly from the kitchen sink.', category: 'Plumbing', priority: 'Medium', status: 'Done', vendorId: 'v-rafiq', estimate: 5000, finalCost: 6500, createdAt: ago(14 * DAY), closedAt: ago(12 * DAY), rating: 5, ratingNote: 'Came on time and cleaned up after.',
      completionPhotos: [`${M}/p-charcoal/photo-kitchen.jpg`], vendorStatus: 'Completed',
      timeline: [ev(ago(14 * DAY), 'Hira Shahid', 'Reported from the tenant portal'), ev(ago(14 * DAY - 2 * HOUR), 'Sadia Karim', 'Assigned to Rafiq Plumbing Services'), ev(ago(13 * DAY), 'Rafiq Plumbing Services', 'Completed. Drain pipe cleared and trap replaced. Invoice PKR 6,500.'), ev(ago(12 * DAY), 'Sadia Karim', 'Closed. PKR 6,500 added to unit expenses.'), ev(ago(12 * DAY), 'Hira Shahid', 'Rated the repair 5 of 5')] }),
    WO({ id: 'WO-2022', unitId: 'u-csv-101', tenantId: 't-faisal', title: 'Cockroaches in the kitchen', description: 'Seeing cockroaches every night near the sink.', category: 'Pest control', priority: 'Low', status: 'Done', vendorId: 'v-safehome', estimate: 9000, finalCost: 9000, createdAt: ago(9 * DAY), closedAt: ago(6 * DAY), rating: 4, vendorStatus: 'Completed',
      timeline: [ev(ago(9 * DAY), 'Faisal Khan', 'Reported from the tenant portal'), ev(ago(8 * DAY), 'Sadia Karim', 'Assigned to SafeHome Pest Control'), ev(ago(6 * DAY), 'SafeHome Pest Control', 'Treatment completed. Second visit in 3 weeks included.')] }),
    WO({ id: 'WO-2019', unitId: 'u-f7-ground', tenantId: 't-becker', title: 'Geyser not heating water', description: 'No hot water since this morning. Pilot light is off.', category: 'Gas', priority: 'High', status: 'Done', vendorId: 'v-margalla', estimate: 12000, finalCost: 14500, createdAt: ago(34 * DAY), closedAt: ago(33 * DAY), rating: 5, vendorStatus: 'Completed', completionPhotos: [`${M}/p-oak/photo-bath.jpg`],
      timeline: [ev(ago(34 * DAY), 'Thomas Becker', 'Reported by email'), ev(ago(33 * DAY), 'Margalla Maintenance', 'Thermocouple replaced, geyser serviced.')] }),
    WO({ id: 'WO-2017', unitId: 'u-dha-main', tenantId: 't-javed', title: 'Yearly AC service, four units', description: 'Planned service before summer: clean filters, check gas, test drainage.', category: 'Air conditioning', priority: 'Low', status: 'Done', vendorId: 'v-coolbreeze', estimate: 14000, finalCost: 14000, createdAt: ago(8 * DAY), closedAt: ago(5 * DAY), vendorStatus: 'Completed', preventive: true,
      timeline: [ev(ago(8 * DAY), 'Preventive schedule', 'Created automatically from the yearly AC service plan'), ev(ago(5 * DAY), 'CoolBreeze AC Services', 'All four units serviced.')] }),
  ]

  // ---- expenses: closed work orders + building running costs for six months
  const expenses = workOrders.filter((w) => w.status === 'Done').map((w) => ({ id: `e-${w.id}`, propertyId: units.find((u) => u.id === w.unitId).propertyId, unitId: w.unitId, date: w.closedAt, category: 'Repairs and maintenance', amount: w.finalCost, vendorId: w.vendorId, workOrderId: w.id, note: w.title }))
  for (let k = -6; k <= 0; k++) {
    const d = firstOfMonth(k); d.setDate(8)
    if (d > now) continue
    expenses.push({ id: `e-gh-sec-${k}`, propertyId: 'p-gh', unitId: null, date: iso(d), category: 'Security and common areas', amount: 42000, note: 'Guards, lift power and common lighting' })
    expenses.push({ id: `e-csv-sec-${k}`, propertyId: 'p-csv', unitId: null, date: iso(d), category: 'Security and common areas', amount: 30000, note: 'Building maintenance charges' })
    expenses.push({ id: `e-bao-sec-${k}`, propertyId: 'p-bao', unitId: null, date: iso(d), category: 'Security and common areas', amount: 55000, note: 'Building service charge' })
  }
  { const d = firstOfMonth(-2); d.setDate(20); expenses.push({ id: 'e-dha-tax', propertyId: 'p-dha', unitId: null, date: iso(d), category: 'Taxes and fees', amount: 38000, note: 'Property tax, half-year' }) }
  { const d = firstOfMonth(-1); d.setDate(12); expenses.push({ id: 'e-gh-tank', propertyId: 'p-gh', unitId: null, date: iso(d), category: 'Cleaning', amount: 15000, note: 'Water tank cleaning' }) }
  { const d = firstOfMonth(-3); d.setDate(3); expenses.push({ id: 'e-f7-ins', propertyId: 'p-f7', unitId: null, date: iso(d), category: 'Insurance', amount: 26000, note: 'Building insurance, yearly' }) }

  const threads = [
    { id: 'th-hira', kind: 'tenant', personId: 't-hira', unread: 0, messages: [
      { from: 'tenant', text: 'Thank you for sending the plumber so quickly last week!', at: ago(12 * DAY) },
      { from: 'manager', text: 'You are welcome, Hira. Let us know if anything else comes up.', at: ago(12 * DAY - 2 * HOUR) },
    ] },
    { id: 'th-danish', kind: 'tenant', personId: 't-danish', unread: 1, messages: [
      { from: 'tenant', text: 'The ceiling is leaking badly, please send someone urgently.', at: ago(22 * 60e3) },
    ] },
    { id: 'th-kashif', kind: 'tenant', personId: 't-kashif', unread: 0, messages: [
      { from: 'ai', text: 'Assalam o Alaikum Kashif, a reminder that this month’s rent of PKR 120,000 for Apartment 2A was due on the 5th. You can pay from the tenant portal.', at: ago(4 * DAY) },
      { from: 'tenant', text: 'Sorry, I will pay by the end of this week.', at: ago(3 * DAY) },
    ] },
    { id: 'th-nadeem', kind: 'owner', personId: 'o-nadeem', unread: 0, messages: [
      { from: 'manager', text: 'Nadeem sahib, the quote for the Apartment 2B kitchen is in your approvals. The flat can be advertised once the work is done.', at: ago(3 * DAY) },
    ] },
  ]

  const announcements = [
    { id: 'an-1', target: { type: 'property', id: 'p-gh' }, title: 'Water tank cleaning on Saturday', body: 'The overhead water tanks will be cleaned this Saturday from 10:00 to 13:00. Please store some water the night before.', at: ago(2 * DAY) },
    { id: 'an-2', target: { type: 'all' }, title: 'Office hours during the holidays', body: 'Our office will be closed on 25 December. Emergency repairs are still handled 24 hours a day on +92 42 3570 0099.', at: ago(5 * DAY) },
  ]

  const documents = [
    { id: 'd-hr-gh', name: 'Gulberg Heights house rules.pdf', category: 'House rules', propertyId: 'p-gh', visibleTo: ['tenant', 'owner'], uploadedAt: ago(200 * DAY), size: 182000, generated: 'houseRules' },
    { id: 'd-fire-gh', name: 'Fire safety certificate, Gulberg Heights.pdf', category: 'Certificate', propertyId: 'p-gh', expiry: iso(now.getTime() + 20 * DAY), visibleTo: ['owner'], uploadedAt: ago(345 * DAY), size: 240000 },
    { id: 'd-lift-bao', name: 'Lift safety certificate, Blue Area Office Suites.pdf', category: 'Certificate', propertyId: 'p-bao', expiry: iso(now.getTime() - 4 * DAY), visibleTo: ['owner'], uploadedAt: ago(370 * DAY), size: 198000 },
    { id: 'd-ins-f7', name: 'Building insurance policy, House 7 F-7.pdf', category: 'Insurance', propertyId: 'p-f7', expiry: iso(now.getTime() + 270 * DAY), visibleTo: ['owner'], uploadedAt: ago(95 * DAY), size: 410000 },
    ...owners.map((o) => ({ id: `d-agr-${o.id}`, name: `Management agreement, ${o.name}.pdf`, category: 'Agreement', ownerId: o.id, visibleTo: ['owner'], uploadedAt: iso(o.agreementStart), size: 260000, generated: 'agreement' })),
  ]

  const preventive = [
    { id: 'pm-ac', title: 'Air conditioner service', propertyId: 'p-dha', everyMonths: 12, next: iso(now.getTime() + 160 * DAY), vendorId: 'v-coolbreeze', category: 'Air conditioning' },
    { id: 'pm-tank', title: 'Water tank cleaning', propertyId: 'p-gh', everyMonths: 6, next: iso(now.getTime() + 2 * DAY), vendorId: 'v-fixright', category: 'Cleaning' },
    { id: 'pm-fire', title: 'Fire extinguisher check', propertyId: 'p-bao', everyMonths: 6, next: iso(now.getTime() - 3 * DAY), vendorId: 'v-margalla', category: 'Safety' },
    { id: 'pm-lift', title: 'Lift service', propertyId: 'p-gh', everyMonths: 3, next: iso(now.getTime() + 40 * DAY), vendorId: 'v-liftco', category: 'Lifts' },
  ]

  const inspections = [
    { id: 'in-1', unitId: 'u-gh-2b', type: 'Move-out', date: ago(5 * DAY), by: 'Sadia Karim', rooms: [
      { name: 'Kitchen', items: [{ label: 'Cabinets', condition: 'Poor', note: 'Doors swollen from water' }, { label: 'Worktop', condition: 'Fair', note: 'Chipped edge' }, { label: 'Sink and taps', condition: 'Good', note: '' }] },
      { name: 'Living room', items: [{ label: 'Walls', condition: 'Fair', note: 'Needs repainting' }, { label: 'Floor', condition: 'Good', note: '' }] },
      { name: 'Bedrooms', items: [{ label: 'Wardrobes', condition: 'Good', note: '' }, { label: 'Windows', condition: 'Good', note: '' }] },
    ] },
    { id: 'in-2', unitId: 'u-gh-2b', type: 'Move-in', date: ago(420 * DAY), by: 'Sadia Karim', rooms: [
      { name: 'Kitchen', items: [{ label: 'Cabinets', condition: 'Good', note: '' }, { label: 'Worktop', condition: 'Good', note: '' }, { label: 'Sink and taps', condition: 'Good', note: '' }] },
      { name: 'Living room', items: [{ label: 'Walls', condition: 'Good', note: 'Freshly painted' }, { label: 'Floor', condition: 'Good', note: '' }] },
      { name: 'Bedrooms', items: [{ label: 'Wardrobes', condition: 'Good', note: '' }, { label: 'Windows', condition: 'Good', note: '' }] },
    ] },
  ]

  const activity = [
    { at: ago(24 * 60e3), who: 'AI triage', text: 'Flagged WO-2041 as an emergency (water leak near a light fitting)', ref: { type: 'wo', id: 'WO-2041' } },
    { at: ago(3 * HOUR), who: 'Usman Ali', text: 'Reported: bathroom exhaust fan not working', ref: { type: 'wo', id: 'WO-2040' } },
    { at: ago(26 * HOUR), who: 'Mariam Javed', text: 'Paid rent of PKR 128,000 for Apartment 3A', ref: { type: 'tenant', id: 't-mariam' } },
    { at: ago(3 * DAY), who: 'Sadia Karim', text: 'Sent the Apartment 2B kitchen quote to Nadeem Akhtar for approval', ref: { type: 'wo', id: 'WO-2031' } },
  ]

  return {
    owners, properties, units, tenants, vendors, leases, charges, payments, workOrders, expenses,
    threads, announcements, documents, preventive, inspections, activity,
    unitStatus: { 'u-gh-2b': 'Under maintenance' },
    tenantChecklists: { 't-hira': { 'Keys handed over (3 sets)': true, 'Meter readings recorded': true, 'Move-in inspection signed': true, 'House rules received': true, 'Emergency contact added': true } },
    settings: {
      lateFee: { graceDays: 5, amount: 2000 },
      reminders: { daysBefore: 3, daysAfter: [1, 7], escalateAfterDays: 14, autoSend: false },
      leaseAlerts: [90, 60, 30],
      companyName: 'EstateSphere Property Management',
      managerName: 'Sadia Karim',
    },
  }
}
