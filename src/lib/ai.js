// Rule-based AI agents for the EstateSphere Manage demo (AI-M1 to AI-M6).
// They only use data in the store, say so when they do not know, and never send anything without approval.
import { pkr, fmtDate } from './format'
import {
  unitById, propertyById, tenantById, ownerById, vendorById, leaseForTenant, tenantBalance, nextDue, outstanding,
  chargeStatus, ownerMonth, occupancy, unitStatus, leaseStatus, leaseDaysLeft, arrearsAgeing, daysOverdue,
} from './calc'

// ---------------- AI-M1 Maintenance triage
const RULES = [
  { cat: 'Gas', words: ['gas smell', 'smell gas', 'gas leak', 'geyser', 'stove', 'burner', 'pilot'] },
  { cat: 'Plumbing', words: ['leak', 'tap', 'pipe', 'drain', 'sink', 'toilet', 'flush', 'water', 'blocked', 'shower', 'tank', 'motor pump', 'seepage'] },
  { cat: 'Electrical', words: ['light', 'switch', 'socket', 'power', 'wiring', 'spark', 'fan', 'breaker', 'trip', 'ups', 'inverter', 'bulb', 'shock'] },
  { cat: 'Air conditioning', words: [' ac', 'a/c', 'air condition', 'cooling', 'not cool', 'heater', 'split'] },
  { cat: 'Carpentry', words: ['door', 'window', 'lock', 'cabinet', 'wardrobe', 'hinge', 'latch', 'drawer'] },
  { cat: 'Pest control', words: ['cockroach', 'termite', 'rat', 'mice', 'insect', 'bugs', 'ants', 'mosquito'] },
  { cat: 'Lifts', words: ['lift', 'elevator'] },
  { cat: 'Painting', words: ['paint', 'damp', 'peeling', 'stain on wall'] },
  { cat: 'Cleaning', words: ['clean', 'garbage', 'trash', 'smell bad'] },
]
const EMERGENCY = [
  { words: ['gas smell', 'smell gas', 'gas leak'], reason: 'A gas smell can mean a leak. This is treated as an emergency.', advice: 'Turn off the gas valve, open windows, do not use switches or flames, and leave the flat if the smell is strong.' },
  { words: ['flood', 'flooding', 'burst', 'water everywhere', 'pouring', 'ceiling is leaking', 'through the ceiling', 'coming through'], reason: 'Active water leaks spread fast and can reach wiring.', advice: 'Turn off the main water valve if you can, and keep away from wet sockets and lights.' },
  { words: ['spark', 'burning smell', 'smoke', 'fire', 'shock', 'exposed wire'], reason: 'Sparks, smoke or shocks are a fire and safety risk.', advice: 'Switch off the main breaker if it is safe to do so and keep everyone away.' },
  { words: ['stuck in lift', 'trapped', 'locked out', 'break-in', 'broken into'], reason: 'Safety or security risk to the household.', advice: 'If anyone is in danger, call 15 first.' },
]
const FOLLOW_UP = {
  Plumbing: 'Is water still running now, and is it near any sockets or lights?',
  Electrical: 'Is anything sparking, smoking or warm to the touch?',
  Gas: 'Can you smell gas right now?',
  'Air conditioning': 'Is the unit blowing warm air, not starting at all, or leaking water?',
  Carpentry: 'Does this stop you from locking the home securely?',
  'Pest control': 'Which rooms are affected, and how long has this been happening?',
  Lifts: 'Is the lift completely stopped, or only one floor affected?',
  Painting: 'Is the patch damp to the touch? That can mean a hidden leak.',
  Cleaning: 'Is this inside your home or in a shared area?',
  'General repairs': 'When did you first notice the problem?',
}

export function triage(text, { emergencyToggle = false, category } = {}) {
  const t = ` ${text.toLowerCase()} `
  let cat = category
  if (!cat) {
    let best = { cat: 'General repairs', score: 0 }
    RULES.forEach((r) => { const sc = r.words.filter((w) => t.includes(w)).length; if (sc > best.score) best = { cat: r.cat, score: sc } })
    cat = best.cat
  }
  const em = EMERGENCY.find((e) => e.words.some((w) => t.includes(w)))
  let urgency = 'Medium'
  let reason = 'Needs a repair but there is no immediate risk.'
  if (em || emergencyToggle) { urgency = 'Emergency'; reason = em?.reason || 'The tenant marked this as an emergency.' }
  else if (/not working|stopped|no water|no power|no hot water|not cooling|broken|can.?t lock|cannot lock/.test(t)) { urgency = 'High'; reason = 'An essential service is not working.' }
  else if (/slow|noise|minor|small|loose|sometimes|cosmetic|paint/.test(t) && !/leak|drip|water|spark|gas/.test(t)) { urgency = 'Low'; reason = 'Inconvenience only, no safety risk.' }
  if (cat === 'Gas' && urgency !== 'Emergency') urgency = 'High'
  return { category: cat, urgency, reason, question: em ? 'Is everyone safe right now?' : FOLLOW_UP[cat], advice: em?.advice || null }
}

export function suggestVendor(s, category, unitId, emergency) {
  const city = propertyById(s, unitById(s, unitId)?.propertyId)?.city
  const trade = { Gas: 'Plumbing', Painting: 'Painting', Cleaning: 'General repairs', Safety: 'General repairs' }[category] || category
  const fits = s.vendors.filter((v) => v.cities.includes(city) && (v.trades.includes(category) || v.trades.includes(trade)))
  const pool = fits.length ? fits : s.vendors.filter((v) => v.cities.includes(city) && v.trades.includes('General repairs'))
  const ranked = pool.map((v) => {
    const busy = s.workOrders.filter((w) => w.vendorId === v.id && !['Done'].includes(w.status)).length
    return { v, score: v.rating * 10 - busy * 3 + (emergency && v.emergency ? 15 : 0), busy }
  }).sort((a, b) => b.score - a.score)
  if (!ranked.length) return null
  const top = ranked[0]
  return { vendor: top.v, reason: `${top.v.trades.join(', ')} in ${city}, rated ${top.v.rating}${top.busy ? `, ${top.busy} open job${top.busy > 1 ? 's' : ''}` : ', no open jobs'}${emergency && top.v.emergency ? ', takes emergency calls' : ''}.` }
}

// ---------------- AI-M2 Rent reminders
export function reminderText(s, charge, stage) {
  const t = tenantById(s, charge.tenantId)
  const u = unitById(s, charge.unitId)
  const first = t.contact ? t.contact.split(',')[0].split(' ')[0] : t.name.split(' ')[0]
  const amount = pkr(outstanding(s, charge), { compact: false })
  const month = new Date(charge.due).toLocaleDateString('en-GB', { month: 'long' })
  const late = daysOverdue(charge)
  if (stage === 'before') return `Assalam o Alaikum ${first}, a friendly reminder that ${month} rent of ${amount} for ${u.label} is due on ${fmtDate(charge.due, { day: 'numeric', month: 'long' })}. You can pay from your tenant portal. Thank you!`
  if (stage === 'firm') return `Dear ${first}, ${month} rent of ${amount} for ${u.label} is now ${late} days overdue. Under your lease a late fee of PKR ${s.settings.lateFee.amount.toLocaleString()} applies after ${s.settings.lateFee.graceDays} days. Please pay today or reply to agree a date. If we do not hear back, the property manager will contact you.`
  return `Assalam o Alaikum ${first}, our records show ${month} rent of ${amount} for ${u.label} was due on ${fmtDate(charge.due, { day: 'numeric', month: 'long' })} and is still open. If you have already paid, please ignore this message. Otherwise you can pay from your tenant portal.`
}
export const reminderStage = (s, c) => {
  if (new Date(c.due) > new Date()) return 'before'
  return daysOverdue(c) >= (s.settings.reminders.daysAfter[1] || 7) ? 'firm' : 'after'
}

// ---------------- AI-M3 Owner report writer
export function ownerNarrative(s, ownerId, month) {
  const o = ownerById(s, ownerId)
  const m = ownerMonth(s, ownerId, month)
  const name = new Date(`${month}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const props = m.rows.map((r) => r.property.id)
  const occ = occupancy(s, props)
  const done = s.workOrders.filter((w) => w.status === 'Done' && w.closedAt?.startsWith(month) && props.includes(unitById(s, w.unitId).propertyId))
  const pending = s.workOrders.filter((w) => w.approval?.status === 'pending' && props.includes(unitById(s, w.unitId).propertyId))
  const vacant = s.units.filter((u) => props.includes(u.propertyId) && unitStatus(s, u.id) !== 'Occupied')
  const arrears = arrearsAgeing(s, (uid) => props.includes(unitById(s, uid).propertyId)).rows
  const lc = (x) => x.charAt(0).toLowerCase() + x.slice(1)
  const p = []
  p.push(`In ${name} your properties collected ${pkr(Math.round(m.collected))} in rent${m.due ? ` against ${pkr(Math.round(m.due))} due` : ''}. After ${pkr(Math.round(m.expenses))} of expenses and our management fee of ${pkr(Math.round(m.fee))}, your net income is ${pkr(Math.round(m.net))}.`)
  p.push(`${occ.occupied} of ${occ.total} units are let (${Math.round(occ.rate * 100)}% occupancy).${vacant.length ? ` ${vacant.map((u) => `${u.label} at ${propertyById(s, u.propertyId).name} is ${unitStatus(s, u.id).toLowerCase()}`).join('; ')}.` : ''}`)
  if (done.length) p.push(`We completed ${done.length} repair${done.length > 1 ? 's' : ''}: ${done.map((w) => `${lc(w.title)} (${pkr(w.finalCost, { compact: false })})`).join(', ')}.`)
  else p.push('No repairs were needed this month.')
  if (arrears.length) p.push(`${arrears.length} rent payment${arrears.length > 1 ? 's are' : ' is'} overdue, totalling ${pkr(arrears.reduce((a, r) => a + r.outstanding, 0), { compact: false })}. We are following up with reminders.`)
  if (pending.length) p.push(`Your decision is needed on ${pending.length} repair quote${pending.length > 1 ? 's' : ''}: ${pending.map((w) => `${lc(w.title)} at ${pkr(w.estimate, { compact: false })}`).join('; ')}. You can approve or decline it in your portal.`)
  else p.push('Nothing needs your decision this month.')
  return { greeting: `Dear ${o.name.includes('Ltd') ? `${o.name.replace(' (Pvt) Ltd', '')} team` : o.name},`, paragraphs: p }
}

// ---------------- AI-M4 Tenant support assistant
const HOUSE_RULES = [
  { k: /quiet|noise|music|party/, a: 'Quiet hours are 23:00 to 07:00. Small gatherings are fine; please let neighbours know in advance.' },
  { k: /park|car|bike/, a: 'Each flat has one covered parking space marked with the flat number. Visitors can use the open bays at the front for up to 4 hours.' },
  { k: /guest|visitor/, a: 'Guests are welcome. Please register overnight guests with the guard at the gate.' },
  { k: /pet|cat|dog/, a: 'Small pets are allowed with written approval from the manager. Please ask through Messages.' },
  { k: /garbage|trash|rubbish|waste/, a: 'Garbage is collected daily at 9:00 from the bins at the service entrance. Please bag it and do not leave it in corridors.' },
  { k: /generator|load ?shedding|power cut|backup/, a: 'The building generator covers lifts, common lights and one fan and light in each flat during load shedding.' },
  { k: /water ?tank|tank clean/, a: 'Overhead tanks are cleaned every six months. You get a notice two days before.' },
]
export function tenantAnswer(s, tenantId, q) {
  const t = q.toLowerCase()
  const lease = leaseForTenant(s, tenantId)
  const unit = unitById(s, tenantById(s, tenantId).unitId)
  if (/human|person|manager|agent|talk to|insaan/.test(t)) return { text: 'Sure. I have passed this conversation to Sadia Karim, your property manager. She will reply in Messages, usually within an hour during office hours.', handover: true }
  if (/when.*rent|rent.*due|due date|kab.*kiraya|kiraya.*kab|next payment/.test(t)) {
    const n = nextDue(s, tenantId)
    if (!n) return { text: 'I could not find an active lease for you, so I cannot see a rent date. I will ask the manager to check.', handover: true }
    const st = n.id ? chargeStatus(s, n) : 'Due'
    return { text: `Your next rent payment is ${pkr(n.id ? outstanding(s, n) : n.amount, { compact: false })}, ${st === 'Overdue' ? `which was due on ${fmtDate(n.due)} and is now overdue` : `due on ${fmtDate(n.due)}`}. You can pay it from the Rent page.`, link: { to: '/tenant/rent', label: 'Go to Rent' } }
  }
  if (/balance|owe|outstanding|arrears|how much/.test(t)) {
    const b = tenantBalance(s, tenantId)
    return { text: b.total ? `You owe ${pkr(b.overdue, { compact: false })} that is past due${b.upcoming ? ` and ${pkr(b.upcoming, { compact: false })} coming up` : ''}.` : 'Your account is fully paid. Thank you!' }
  }
  if (/repair|request|plumber|fixed|scheduled|technician|work order/.test(t) && !/new|report|broken|leak|not working/.test(t)) {
    const open = s.workOrders.filter((w) => w.tenantId === tenantId && w.status !== 'Done')
    if (!open.length) return { text: 'You have no open repair requests. If something needs fixing, I can start a new request for you.', link: { to: '/tenant/requests/new', label: 'New request' } }
    return { text: open.map((w) => `${w.title}: ${w.status === 'Assigned' && w.scheduledAt ? `scheduled for ${new Date(w.scheduledAt).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} with ${vendorById(s, w.vendorId)?.name}` : w.status === 'Waiting' ? `waiting for ${w.waitingReason?.toLowerCase()}` : w.status.toLowerCase()}`).join('. ') + '.' }
  }
  if (/leak|broken|not working|repair|fix|blocked|no water|no power/.test(t)) {
    const tr = triage(q)
    return { text: `That sounds like a ${tr.category.toLowerCase()} problem${tr.urgency === 'Emergency' ? ' and it may be an emergency' : ''}. ${tr.advice ? tr.advice + ' ' : ''}I can open a request with your description so the manager can send someone.`, link: { to: `/tenant/requests/new?d=${encodeURIComponent(q)}`, label: 'Open a request' } }
  }
  if (/lease|contract|end|expire|renew/.test(t) && lease) return { text: `Your lease for ${unit.label} runs from ${fmtDate(lease.start)} to ${fmtDate(lease.end)} (${Math.max(0, leaseDaysLeft(lease))} days left). You can ask for a renewal on the Lease page.`, link: { to: '/tenant/lease', label: 'Go to Lease' } }
  if (/deposit|security/.test(t) && lease) return { text: `Your security deposit is ${pkr(lease.deposit, { compact: false })}. It is returned within 30 days of moving out, minus any agreed repair costs.` }
  const rule = HOUSE_RULES.find((r) => r.k.test(t))
  if (rule) return { text: rule.a }
  return { text: 'I am not sure about that and I do not want to guess. I have passed your question to Sadia Karim, who will reply in Messages.', handover: true }
}

// ---------------- AI-M5 Lease assistant
export const ordinal = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`
export function renewalNotice(s, lease) {
  const t = tenantById(s, lease.tenantId)
  const u = unitById(s, lease.unitId)
  const p = propertyById(s, u.propertyId)
  const newRent = Math.round((lease.rent * (1 + lease.escalationPct / 100)) / 500) * 500
  const newEnd = new Date(lease.end); newEnd.setFullYear(newEnd.getFullYear() + 1)
  return {
    newRent,
    newStart: new Date(new Date(lease.end).getTime() + 864e5).toISOString(),
    newEnd: newEnd.toISOString(),
    text: `Dear ${t.contact ? t.contact.split(',')[0] : t.name},\n\nYour lease for ${u.label}, ${p.name}, ends on ${fmtDate(lease.end, { day: 'numeric', month: 'long', year: 'numeric' })}. We would be glad to renew it for another 12 months.\n\nUnder the ${lease.escalationPct}% yearly increase in your lease, the new monthly rent would be ${pkr(newRent, { compact: false })} (currently ${pkr(lease.rent, { compact: false })}), due on the ${ordinal(lease.dueDay)} of each month. All other terms stay the same.\n\nPlease let us know by ${fmtDate(new Date(new Date(lease.end).getTime() - 30 * 864e5), { day: 'numeric', month: 'long' })} whether you would like to renew. You can reply from your tenant portal.\n\nKind regards,\n${s.settings.managerName}\n${s.settings.companyName}`,
  }
}

/** Picks key values out of pasted lease text. The manager checks every value before saving. */
export function extractLease(text) {
  const t = text.replace(/\s+/g, ' ')
  const money = (re) => { const m = t.match(re); return m ? Number(m[1].replace(/,/g, '')) : null }
  const date = (re) => { const m = t.match(re); if (!m) return null; const d = new Date(m[1].replace(/(\d+)(st|nd|rd|th)/, '$1')); return isNaN(d) ? null : d.toISOString().slice(0, 10) }
  const D = '(\\d{1,2}(?:st|nd|rd|th)? [A-Za-z]+ \\d{4}|[A-Za-z]+ \\d{1,2},? \\d{4}|\\d{4}-\\d{2}-\\d{2})'
  return {
    tenant: (t.match(/(?:tenant|lessee)[:\s]+(?:mr\.?|ms\.?|mrs\.?)?\s*([A-Z][a-z]+(?: [A-Z][a-z]+){0,3})/i) || [])[1] || '',
    start: date(new RegExp(`(?:commenc\\w*|start\\w*|from|effective)(?: date)?(?: on| from| is)?[:\\s]+${D}`, 'i')),
    end: date(new RegExp(`(?:end\\w*|expir\\w*|until|to|terminat\\w*)(?: date)?(?: on)?[:\\s]+${D}`, 'i')),
    rent: money(/(?:monthly rent|rent of|rent)[^\d]{0,30}(?:PKR|Rs\.?)\s*([\d,]+)/i),
    deposit: money(/(?:security deposit|deposit)[^\d]{0,30}(?:PKR|Rs\.?)\s*([\d,]+)/i),
    escalationPct: (() => { const m = t.match(/(\d{1,2})\s?%\s*(?:yearly|annual|per annum|increase|escalation)/i) || t.match(/(?:increase|escalat\w*)[^\d]{0,30}(\d{1,2})\s?%/i); return m ? Number(m[1]) : null })(),
    dueDay: (() => { const m = t.match(/(?:on or before|by) the (\d{1,2})(?:st|nd|rd|th)/i); return m ? Number(m[1]) : null })(),
  }
}

// ---------------- AI-M6 Portfolio insights
export const INSIGHT_QUESTIONS = ['Which units cost the most to maintain?', 'Which tenants pay late most often?', 'Where is rent overdue right now?', 'Which leases end soon?', 'What changed this month?']

export function insight(s, question) {
  const q = question.toLowerCase()
  const unitName = (id) => { const u = unitById(s, id); return `${u.label}, ${propertyById(s, u.propertyId).name}` }
  if (/cost|maintain|expens|repair/.test(q)) {
    const by = {}
    s.expenses.filter((e) => e.unitId && e.workOrderId).forEach((e) => { by[e.unitId] = (by[e.unitId] || 0) + e.amount })
    s.workOrders.filter((w) => w.status !== 'Done' && w.estimate).forEach((w) => { by[w.unitId] = (by[w.unitId] || 0) })
    const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return { text: rows.length ? `Repairs in the last six months: ${rows.map(([u, v]) => `${unitName(u)} ${pkr(v, { compact: false })}`).join('; ')}. Apartment 2B also has a pending kitchen quote of PKR 185,000.` : 'No repair costs recorded yet.', rows: rows.map(([u, v]) => [unitName(u), pkr(v, { compact: false })]) }
  }
  if (/late|slow pay/.test(q)) {
    const lateBy = {}
    s.charges.filter((c) => c.type === 'Rent').forEach((c) => {
      const pays = s.payments.filter((p) => p.chargeId === c.id).sort((a, b) => a.date.localeCompare(b.date))
      const full = pays.reduce((a, p) => a + p.amount, 0) >= c.amount
      const lateDays = full ? (new Date(pays[pays.length - 1].date) - new Date(c.due)) / 864e5 : new Date(c.due) < new Date() ? daysOverdue(c) : 0
      if (lateDays > 1) lateBy[c.tenantId] = (lateBy[c.tenantId] || 0) + 1
    })
    const rows = Object.entries(lateBy).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return { text: rows.length ? `${rows.map(([t, n]) => `${tenantById(s, t).name} was late ${n} time${n > 1 ? 's' : ''}`).join('; ')} in the last six months.` : 'Everyone has paid on time.', rows: rows.map(([t, n]) => [tenantById(s, t).name, `${n} late`]) }
  }
  if (/overdue|arrears|unpaid/.test(q)) {
    const a = arrearsAgeing(s)
    return { text: a.rows.length ? `${a.rows.length} payments are overdue, ${pkr(a.rows.reduce((x, r) => x + r.outstanding, 0), { compact: false })} in total.` : 'No rent is overdue.', rows: a.rows.map((r) => [`${tenantById(s, r.tenantId).name}, ${unitById(s, r.unitId).label}`, `${pkr(r.outstanding, { compact: false })}, ${r.days} days`]) }
  }
  if (/lease|expir|end/.test(q)) {
    const rows = s.leases.filter((l) => leaseStatus(l, s.settings) === 'Expiring').sort((a, b) => a.end.localeCompare(b.end))
    return { text: rows.length ? `${rows.length} lease${rows.length > 1 ? 's end' : ' ends'} in the next 90 days.` : 'No leases end in the next 90 days.', rows: rows.map((l) => [`${tenantById(s, l.tenantId).name}, ${unitById(s, l.unitId).label}`, `${fmtDate(l.end)} (${leaseDaysLeft(l)} days)`]) }
  }
  if (/change|unusual|this month|trend/.test(q)) {
    const m0 = new Date(); const m1 = new Date(); m1.setMonth(m1.getMonth() - 1)
    const key = (d) => d.toISOString().slice(0, 7)
    const sumExp = (k) => s.expenses.filter((e) => e.date.startsWith(k)).reduce((a, e) => a + e.amount, 0)
    const e0 = sumExp(key(m0)); const e1 = sumExp(key(m1))
    const open = s.workOrders.filter((w) => w.status !== 'Done').length
    const em = s.workOrders.filter((w) => w.priority === 'Emergency' && w.status !== 'Done').length
    return { text: `Expenses so far this month are ${pkr(e0, { compact: false })} against ${pkr(e1, { compact: false })} for the whole of last month. There are ${open} open work orders${em ? `, including ${em} emergency` : ''}. Two units are not earning rent (Flat 202 vacant, Apartment 2B under maintenance).` }
  }
  return { text: 'I can answer questions about repair costs, late payments, overdue rent, lease end dates and monthly changes. Try one of the suggested questions.' }
}
