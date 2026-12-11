// Derived figures for EstateSphere Manage. Everything is computed from the store,
// so a payment recorded anywhere updates the rent roll, tenant view, owner income and dashboard at once.
import { monthKey } from '../data/seed'

const DAY = 864e5
export const now = () => Date.now()
export const daysBetween = (a, b) => Math.floor((new Date(b) - new Date(a)) / DAY)

export const unitById = (s, id) => s.units.find((u) => u.id === id)
export const propertyById = (s, id) => s.properties.find((p) => p.id === id)
export const tenantById = (s, id) => s.tenants.find((t) => t.id === id)
export const ownerById = (s, id) => s.owners.find((o) => o.id === id)
export const vendorById = (s, id) => s.vendors.find((v) => v.id === id)

export function leaseStatus(l, settings) {
  if (l.status === 'Renewed' || l.status === 'Ended') return l.status
  const left = daysBetween(now(), l.end)
  if (left < 0) return 'Expired'
  if (left <= (settings?.leaseAlerts?.[0] ?? 90)) return 'Expiring'
  return 'Active'
}
export const leaseDaysLeft = (l) => daysBetween(now(), l.end)

/** The lease currently in force for a unit (not renewed, not ended, started already). */
export const activeLease = (s, unitId) =>
  s.leases.filter((l) => l.unitId === unitId && !['Renewed', 'Ended'].includes(l.status) && new Date(l.start) <= new Date(now() + 30 * DAY))
    .sort((a, b) => b.start.localeCompare(a.start))[0]

export const leaseForTenant = (s, tenantId) => s.leases.filter((l) => l.tenantId === tenantId && !['Renewed', 'Ended'].includes(l.status)).sort((a, b) => b.start.localeCompare(a.start))[0]

export function unitStatus(s, unitId) {
  if (s.unitStatus[unitId]) return s.unitStatus[unitId]
  return activeLease(s, unitId) ? 'Occupied' : 'Vacant'
}

export const tenantOfUnit = (s, unitId) => { const l = activeLease(s, unitId); return l ? tenantById(s, l.tenantId) : null }

// ---------- rent
export const paidFor = (s, chargeId) => s.payments.filter((p) => p.chargeId === chargeId).reduce((a, p) => a + p.amount, 0)

export function chargeStatus(s, c) {
  const paid = paidFor(s, c.id)
  if (paid >= c.amount) return 'Paid'
  if (new Date(c.due) > new Date(now())) return paid > 0 ? 'Partial' : 'Due'
  return paid > 0 ? 'Partial' : 'Overdue'
}
export const outstanding = (s, c) => Math.max(0, c.amount - paidFor(s, c.id))
export const daysOverdue = (c) => Math.max(0, daysBetween(c.due, now()))

export function tenantBalance(s, tenantId) {
  const cs = s.charges.filter((c) => c.tenantId === tenantId)
  const overdue = cs.filter((c) => new Date(c.due) <= new Date(now())).reduce((a, c) => a + outstanding(s, c), 0)
  const upcoming = cs.filter((c) => new Date(c.due) > new Date(now())).reduce((a, c) => a + outstanding(s, c), 0)
  return { overdue, upcoming, total: overdue + upcoming }
}

/** Next charge the tenant still owes (oldest first), or the next scheduled one. */
export function nextDue(s, tenantId) {
  const open = s.charges.filter((c) => c.tenantId === tenantId && outstanding(s, c) > 0).sort((a, b) => a.due.localeCompare(b.due))
  if (open.length) return open[0]
  const l = leaseForTenant(s, tenantId)
  if (!l) return null
  const d = new Date(); d.setMonth(d.getMonth() + 1); d.setDate(l.dueDay)
  return { id: null, due: d.toISOString(), amount: l.rent, month: monthKey(d), type: 'Rent', future: true }
}

export function rentRoll(s, month) {
  return s.charges.filter((c) => c.month === month).map((c) => ({ ...c, paid: paidFor(s, c.id), status: chargeStatus(s, c), unit: unitById(s, c.unitId), tenant: tenantById(s, c.tenantId) }))
}

export function arrearsAgeing(s, filterUnit = () => true) {
  const b = { '1 to 30 days': 0, '31 to 60 days': 0, '61 to 90 days': 0, 'Over 90 days': 0 }
  const rows = []
  s.charges.filter((c) => filterUnit(c.unitId)).forEach((c) => {
    const o = outstanding(s, c)
    if (!o || new Date(c.due) > new Date(now())) return
    const d = daysOverdue(c)
    const k = d <= 30 ? '1 to 30 days' : d <= 60 ? '31 to 60 days' : d <= 90 ? '61 to 90 days' : 'Over 90 days'
    b[k] += o
    rows.push({ ...c, outstanding: o, days: d })
  })
  return { buckets: b, rows }
}

// ---------- ownership & money
export const ownerShare = (s, ownerId, propertyId) => (propertyById(s, propertyId)?.owners.find((o) => o.ownerId === ownerId)?.share || 0) / 100
export const ownerProperties = (s, ownerId) => s.properties.filter((p) => p.owners.some((o) => o.ownerId === ownerId))
const inMonth = (d, month) => monthKey(d) === month

export function propertyMonth(s, propertyId, month) {
  const unitIds = s.units.filter((u) => u.propertyId === propertyId).map((u) => u.id)
  const collected = s.payments.filter((p) => unitIds.includes(p.unitId) && inMonth(p.date, month)).reduce((a, p) => a + p.amount, 0)
  const due = s.charges.filter((c) => unitIds.includes(c.unitId) && c.month === month).reduce((a, c) => a + c.amount, 0)
  const exp = s.expenses.filter((e) => e.propertyId === propertyId && inMonth(e.date, month))
  const expenses = exp.reduce((a, e) => a + e.amount, 0)
  return { collected, due, expenses, expenseRows: exp }
}

/** Owner's figures for one month, using their ownership share and their management fee. */
export function ownerMonth(s, ownerId, month) {
  const owner = ownerById(s, ownerId)
  const rows = ownerProperties(s, ownerId).map((p) => {
    const share = ownerShare(s, ownerId, p.id)
    const m = propertyMonth(s, p.id, month)
    const collected = m.collected * share
    const expenses = m.expenses * share
    const fee = collected * (owner.feePct / 100)
    return { property: p, share, collected, expenses, fee, net: collected - expenses - fee, expenseRows: m.expenseRows, due: m.due * share }
  })
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0)
  return { rows, collected: sum('collected'), expenses: sum('expenses'), fee: sum('fee'), net: sum('net'), due: sum('due') }
}

export function occupancy(s, propertyIds) {
  const us = s.units.filter((u) => !propertyIds || propertyIds.includes(u.propertyId))
  const occ = us.filter((u) => unitStatus(s, u.id) === 'Occupied').length
  return { total: us.length, occupied: occ, vacant: us.filter((u) => unitStatus(s, u.id) === 'Vacant').length, maintenance: us.filter((u) => unitStatus(s, u.id) === 'Under maintenance').length, rate: us.length ? occ / us.length : 0 }
}

// ---------- work orders
export const SLA_HOURS = { Emergency: 4, High: 24, Medium: 72, Low: 168 }
export const PRIORITIES = ['Emergency', 'High', 'Medium', 'Low']
export const WO_COLUMNS = ['New', 'Assigned', 'In Progress', 'Waiting', 'Done']
export const CATEGORIES = ['Plumbing', 'Electrical', 'Air conditioning', 'Gas', 'Carpentry', 'Painting', 'Pest control', 'Lifts', 'Cleaning', 'Safety', 'General repairs']
export const waitingHours = (w) => ((w.closedAt ? new Date(w.closedAt) : new Date(now())) - new Date(w.createdAt)) / 36e5
export const isOverdue = (w) => w.status !== 'Done' && waitingHours(w) > SLA_HOURS[w.priority]
export const woProperty = (s, w) => propertyById(s, unitById(s, w.unitId)?.propertyId)
export const woOwners = (s, w) => woProperty(s, w)?.owners.map((o) => ownerById(s, o.ownerId)) || []

export const fmtWait = (h) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} days`)
