import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeManageSeed, monthKey } from './data/seed'
import { uid } from './lib/format'
import { pkr } from './lib/format'
import { triage, renewalNotice } from './lib/ai'
import { unitById, propertyById, tenantById, vendorById, ownerById, outstanding, daysOverdue, activeLease, woOwners } from './lib/calc'

const now = () => new Date().toISOString()

function initial() {
  return { ...makeManageSeed(), notifications: seedNotifications(), session: null, toasts: [] }
}
function seedNotifications() {
  const t = Date.now()
  return [
    { id: 'n1', for: 'manager', at: new Date(t - 24 * 60e3).toISOString(), text: 'Emergency: water coming through the ceiling at Flat 201', link: '/work-orders/WO-2041', read: false },
    { id: 'n2', for: 'manager', at: new Date(t - 3 * 36e5).toISOString(), text: 'New request from Usman Ali: bathroom exhaust fan', link: '/work-orders/WO-2040', read: false },
    { id: 'n3', for: 'owner:o-nadeem', at: new Date(t - 3 * 864e5).toISOString(), text: 'Approval needed: kitchen cabinets at Apartment 2B, PKR 185,000', link: '/owner/approvals', read: false },
    { id: 'n4', for: 'tenant:t-hira', at: new Date(t - 2 * 864e5).toISOString(), text: 'Notice: water tank cleaning on Saturday', link: '/tenant', read: false },
    { id: 'n5', for: 'vendor:v-rafiq', at: new Date(t - 12 * 864e5).toISOString(), text: 'Thank you. Hira Shahid rated your repair 5 of 5.', link: '/vendor', read: true },
  ]
}

const who = (s) => {
  const se = s.session
  if (!se) return 'System'
  if (se.role === 'manager') return s.settings.managerName
  if (se.role === 'tenant') return tenantById(s, se.id)?.name
  if (se.role === 'owner') return ownerById(s, se.id)?.name
  if (se.role === 'vendor') return vendorById(s, se.id)?.name
  return 'System'
}

export const useManage = create(
  persist(
    (set, get) => {
      const log = (text, ref, by) => ({ at: now(), who: by || who(get()), text, ref })
      const notify = (forWho, text, link) => ({ id: uid('n'), for: forWho, at: now(), text, link, read: false })
      const woEvent = (w, text, by) => ({ ...w, updatedAt: now(), timeline: [...w.timeline, { at: now(), who: by || who(get()), text }] })
      const patchWo = (id, fn) => set((s) => ({ workOrders: s.workOrders.map((w) => (w.id === id ? fn(w) : w)) }))

      return {
        ...initial(),

        toast: (text, tone = 'ok') => {
          const id = uid('t')
          set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }))
          setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200)
        },
        login: (session) => set({ session }),
        logout: () => set({ session: null }),
        resetDemo: () => { const session = get().session; set({ ...initial(), session }); get().toast('Demo data restored to the starting state.') },
        markRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
        markAllRead: (forWho) => set((s) => ({ notifications: s.notifications.map((n) => (n.for === forWho ? { ...n, read: true } : n)) })),

        // ---------------- rent
        recordPayment: ({ chargeId, amount, method, date, ref }) => {
          const s = get()
          const c = s.charges.find((x) => x.id === chargeId)
          const receiptNo = `R-${1100 + s.payments.length}`
          const pay = { id: uid('pay'), chargeId, tenantId: c.tenantId, unitId: c.unitId, amount, date: date || now(), method, ref: ref || '', receiptNo }
          const t = tenantById(s, c.tenantId)
          const u = unitById(s, c.unitId)
          set((st) => ({
            payments: [...st.payments, pay],
            activity: [log(`${st.session?.role === 'tenant' ? 'Paid' : 'Recorded payment of'} ${pkr(amount, { compact: false })} for ${u.label} (${t.name}), receipt ${receiptNo}`, { type: 'tenant', id: t.id }), ...st.activity],
            notifications: [
              notify(`tenant:${t.id}`, `Payment received: ${pkr(amount, { compact: false })}. Receipt ${receiptNo}.`, '/tenant/rent'),
              ...(st.session?.role === 'tenant' ? [notify('manager', `${t.name} paid ${pkr(amount, { compact: false })} for ${u.label}`, `/tenants/${t.id}`)] : []),
              ...st.notifications,
            ],
          }))
          return pay
        },
        applyLateFees: () => {
          const s = get()
          const { graceDays, amount } = s.settings.lateFee
          const fees = s.charges.filter((c) => c.type === 'Rent' && outstanding(s, c) > 0 && daysOverdue(c) > graceDays && !s.charges.some((f) => f.id === `${c.id}-fee`))
            .map((c) => ({ id: `${c.id}-fee`, leaseId: c.leaseId, unitId: c.unitId, tenantId: c.tenantId, month: c.month, due: now(), amount, type: 'Late fee' }))
          if (fees.length) set((st) => ({ charges: [...st.charges, ...fees], activity: [log(`Applied ${fees.length} late fee${fees.length > 1 ? 's' : ''} of ${pkr(amount, { compact: false })} (more than ${graceDays} days overdue)`), ...st.activity] }))
          return fees.length
        },
        sendReminder: (tenantId, text, channel) => {
          get().addMessage('tenant', tenantId, { from: 'ai', text, channel })
          set((st) => ({
            activity: [log(`Rent reminder sent to ${tenantById(st, tenantId).name} by ${channel} (approved by ${st.settings.managerName})`, { type: 'tenant', id: tenantId }, 'AI rent reminder'), ...st.activity],
            notifications: [notify(`tenant:${tenantId}`, 'Rent reminder from your property manager', '/tenant/rent'), ...st.notifications],
          }))
        },

        // ---------------- work orders
        createWorkOrder: (input) => {
          const s = get()
          const tr = input.triage || triage(`${input.title} ${input.description}`, { emergencyToggle: input.emergency, category: input.category })
          const id = `WO-${Math.max(...s.workOrders.map((w) => Number(w.id.slice(3)) || 0)) + 1}`
          const t = input.tenantId ? tenantById(s, input.tenantId) : null
          const u = unitById(s, input.unitId)
          const w = {
            id, unitId: input.unitId, tenantId: input.tenantId || null, title: input.title, description: input.description,
            category: input.category || tr.category, priority: input.emergency ? 'Emergency' : tr.urgency, emergency: !!input.emergency || tr.urgency === 'Emergency',
            status: 'New', photos: input.photos || [], completionPhotos: [], preferredTime: input.preferredTime || 'Any time',
            vendorId: null, scheduledAt: null, estimate: null, finalCost: null, rating: null, approval: null, vendorStatus: null, closedAt: null, waitingReason: null, notes: [],
            createdAt: now(), updatedAt: now(), triage: { ...tr, answer: input.answer || null },
            timeline: [
              { at: now(), who: t ? t.name : who(s), text: t ? 'Reported from the tenant portal' : 'Created by the property manager' },
              { at: now(), who: 'AI triage', text: `Category ${tr.category}, urgency ${tr.urgency}. ${tr.reason}${input.answer ? ` Tenant answered: “${input.answer}”` : ''}` },
              ...((input.emergency || tr.urgency === 'Emergency') ? [{ at: now(), who: 'AI triage', text: 'Emergency: staff notified immediately.' }] : []),
            ],
          }
          set((st) => ({
            workOrders: [w, ...st.workOrders],
            activity: [log(`${t ? t.name : 'Manager'} reported: ${w.title} (${u.label})`, { type: 'wo', id }), ...st.activity],
            notifications: [notify('manager', `${w.priority === 'Emergency' ? 'Emergency' : 'New request'}: ${w.title} at ${u.label}`, `/work-orders/${id}`), ...st.notifications],
          }))
          return w
        },
        assignVendor: (id, vendorId, scheduledAt, estimate) => {
          const s = get()
          const v = vendorById(s, vendorId)
          const w = s.workOrders.find((x) => x.id === id)
          patchWo(id, (x) => woEvent({ ...x, vendorId, scheduledAt: scheduledAt || x.scheduledAt, estimate: estimate ?? x.estimate, status: x.status === 'New' ? 'Assigned' : x.status, vendorStatus: null }, `Assigned to ${v.name}${scheduledAt ? ` for ${new Date(scheduledAt).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}`))
          set((st) => ({
            notifications: [
              notify(`vendor:${vendorId}`, `New job ${id}: ${w.title} at ${unitById(st, w.unitId).label}`, `/vendor/jobs/${id}`),
              ...(w.tenantId ? [notify(`tenant:${w.tenantId}`, `Your request “${w.title}” is assigned to ${v.name}`, `/tenant/requests/${id}`)] : []),
              ...st.notifications,
            ],
            activity: [log(`Assigned ${id} to ${v.name}`, { type: 'wo', id }), ...st.activity],
          }))
        },
        setWoStatus: (id, status, extra = {}, text) => {
          const s = get()
          const w = s.workOrders.find((x) => x.id === id)
          patchWo(id, (x) => woEvent({ ...x, status, ...extra }, text || `Moved from ${x.status} to ${status}${extra.waitingReason ? ` (${extra.waitingReason.toLowerCase()})` : ''}`))
          if (w.tenantId && status !== w.status) set((st) => ({ notifications: [notify(`tenant:${w.tenantId}`, `Update on “${w.title}”: ${status === 'Waiting' ? `waiting for ${(extra.waitingReason || '').toLowerCase()}` : status.toLowerCase()}`, `/tenant/requests/${id}`), ...st.notifications] }))
        },
        updateWo: (id, patch, text) => patchWo(id, (x) => (text ? woEvent({ ...x, ...patch }, text) : { ...x, ...patch, updatedAt: now() })),
        requestApproval: (id, quote) => {
          const s = get()
          const w = s.workOrders.find((x) => x.id === id)
          const os = woOwners(s, w)
          patchWo(id, (x) => woEvent({ ...x, status: 'Waiting', waitingReason: 'Owner approval', approval: { status: 'pending', requestedAt: now(), quote } }, `Sent to ${os.map((o) => o.name).join(' and ')} for approval (${pkr(x.estimate, { compact: false })})`))
          set((st) => ({ notifications: [...os.map((o) => notify(`owner:${o.id}`, `Approval needed: ${w.title}, ${pkr(w.estimate, { compact: false })}`, '/owner/approvals')), ...st.notifications] }))
        },
        decideApproval: (id, approve, note) => {
          const s = get()
          const w = s.workOrders.find((x) => x.id === id)
          patchWo(id, (x) => woEvent({ ...x, status: approve ? (x.vendorId ? 'Assigned' : 'New') : 'New', waitingReason: null, approval: { ...x.approval, status: approve ? 'approved' : 'declined', decidedAt: now(), by: who(s), note } }, `${approve ? 'Approved' : 'Declined'} by ${who(s)}${note ? `: “${note}”` : ''}`))
          set((st) => ({
            notifications: [notify('manager', `${who(s)} ${approve ? 'approved' : 'declined'} ${w.title} (${pkr(w.estimate, { compact: false })})`, `/work-orders/${id}`), ...st.notifications],
            activity: [log(`${approve ? 'Approved' : 'Declined'} repair quote: ${w.title}`, { type: 'wo', id }), ...st.activity],
          }))
        },
        vendorUpdate: (id, vendorStatus, extra = {}) => {
          const s = get()
          const w = s.workOrders.find((x) => x.id === id)
          const status = vendorStatus === 'Accepted' ? 'Assigned' : 'In Progress'
          const text = vendorStatus === 'Accepted' ? `Accepted the job${extra.scheduledAt ? ` for ${new Date(extra.scheduledAt).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}`
            : vendorStatus === 'Arrived' ? 'Arrived on site' : `Completed the work. Invoice ${pkr(extra.invoice, { compact: false })}${extra.completionPhotos?.length ? `, ${extra.completionPhotos.length} photo${extra.completionPhotos.length > 1 ? 's' : ''} uploaded` : ''}${extra.note ? `. “${extra.note}”` : ''}`
          patchWo(id, (x) => woEvent({ ...x, vendorStatus, status, ...(extra.scheduledAt ? { scheduledAt: extra.scheduledAt } : {}), ...(vendorStatus === 'Completed' ? { finalCost: extra.invoice, completionPhotos: [...x.completionPhotos, ...(extra.completionPhotos || [])] } : {}) }, text))
          set((st) => ({
            notifications: [
              notify('manager', `${vendorById(st, w.vendorId).name}: ${text.split('.')[0].toLowerCase()} on ${w.id}`, `/work-orders/${id}`),
              ...(w.tenantId ? [notify(`tenant:${w.tenantId}`, `Update on “${w.title}”: ${vendorStatus === 'Completed' ? 'work completed, waiting for the manager to close it' : text.toLowerCase()}`, `/tenant/requests/${id}`)] : []),
              ...st.notifications,
            ],
          }))
        },
        closeWorkOrder: (id, finalCost) => {
          const s = get()
          const w = s.workOrders.find((x) => x.id === id)
          const u = unitById(s, w.unitId)
          patchWo(id, (x) => woEvent({ ...x, status: 'Done', finalCost, closedAt: now() }, `Closed. ${pkr(finalCost, { compact: false })} added to ${u.label} expenses.`))
          set((st) => ({
            expenses: [{ id: uid('e'), propertyId: u.propertyId, unitId: u.id, date: now(), category: 'Repairs and maintenance', amount: finalCost, vendorId: w.vendorId, workOrderId: id, note: w.title }, ...st.expenses],
            notifications: [...(w.tenantId ? [notify(`tenant:${w.tenantId}`, `“${w.title}” is done. How did it go? Rate the repair.`, `/tenant/requests/${id}`)] : []), ...(w.vendorId ? [notify(`vendor:${w.vendorId}`, `${id} closed and invoice of ${pkr(finalCost, { compact: false })} approved for payment`, `/vendor/jobs/${id}`)] : []), ...st.notifications],
            activity: [log(`Closed ${id}: ${w.title}, cost ${pkr(finalCost, { compact: false })}`, { type: 'wo', id }), ...st.activity],
          }))
        },
        rateWorkOrder: (id, rating, note) => {
          patchWo(id, (x) => woEvent({ ...x, rating, ratingNote: note }, `Rated the repair ${rating} of 5${note ? `: “${note}”` : ''}`))
          const w = get().workOrders.find((x) => x.id === id)
          set((st) => ({ notifications: [notify('manager', `${tenantById(st, w.tenantId)?.name} rated ${w.id} ${rating} of 5`, `/work-orders/${id}`), ...(w.vendorId ? [notify(`vendor:${w.vendorId}`, `You were rated ${rating} of 5 for ${w.id}`, `/vendor/jobs/${id}`)] : []), ...st.notifications] }))
        },
        addWoNote: (id, text) => patchWo(id, (x) => woEvent(x, `Note: ${text}`)),
        runPreventive: () => {
          const s = get()
          const due = s.preventive.filter((p) => new Date(p.next) <= new Date(Date.now() + 7 * 864e5))
          due.forEach((p) => {
            const unit = s.units.find((u) => u.propertyId === p.propertyId)
            const w = get().createWorkOrder({ unitId: unit.id, title: `${p.title} (${propertyById(s, p.propertyId).name})`, description: `Planned ${p.title.toLowerCase()}, every ${p.everyMonths} months.`, category: p.category, triage: { category: p.category, urgency: 'Low', reason: 'Planned preventive maintenance.', question: null } })
            get().assignVendor(w.id, p.vendorId)
          })
          set((st) => ({ preventive: st.preventive.map((p) => (due.includes(p) ? { ...p, next: new Date(new Date(Math.max(Date.now(), new Date(p.next))).setMonth(new Date(Math.max(Date.now(), new Date(p.next))).getMonth() + p.everyMonths)).toISOString() } : p)) }))
          return due.length
        },

        // ---------------- leases
        draftRenewal: (leaseId) => {
          const s = get()
          const l = s.leases.find((x) => x.id === leaseId)
          const d = renewalNotice(s, l)
          set((st) => ({ leases: st.leases.map((x) => (x.id === leaseId ? { ...x, renewal: { stage: 'drafted', ...d, draftedAt: now() } } : x)) }))
        },
        editRenewal: (leaseId, text) => set((st) => ({ leases: st.leases.map((x) => (x.id === leaseId ? { ...x, renewal: { ...x.renewal, text } } : x)) })),
        sendRenewal: (leaseId) => {
          const l = get().leases.find((x) => x.id === leaseId)
          set((st) => ({ leases: st.leases.map((x) => (x.id === leaseId ? { ...x, renewal: { ...x.renewal, stage: 'sent', sentAt: now() } } : x)) }))
          get().addMessage('tenant', l.tenantId, { from: 'manager', text: l.renewal.text, channel: 'Portal and email' })
          set((st) => ({ notifications: [notify(`tenant:${l.tenantId}`, 'Lease renewal offer: please reply', '/tenant/lease'), ...st.notifications], activity: [log(`Renewal notice sent to ${tenantById(st, l.tenantId).name}`, { type: 'lease', id: leaseId }), ...st.activity] }))
        },
        answerRenewal: (leaseId, accept) => {
          const s = get()
          const l = s.leases.find((x) => x.id === leaseId)
          const t = tenantById(s, l.tenantId)
          if (accept) {
            const r = l.renewal || renewalNotice(s, l)
            const nl = { ...l, id: uid('l'), start: r.newStart, end: r.newEnd, rent: r.newRent, status: null, renewal: null, moveOut: null, renewedFrom: l.id }
            set((st) => ({ leases: [...st.leases.map((x) => (x.id === leaseId ? { ...x, status: 'Renewed', renewal: { ...r, stage: 'accepted', answeredAt: now() } } : x)), nl] }))
          } else {
            set((st) => ({ leases: st.leases.map((x) => (x.id === leaseId ? { ...x, renewal: { ...(x.renewal || {}), stage: 'declined', answeredAt: now() } } : x)) }))
          }
          set((st) => ({
            notifications: [notify('manager', `${t.name} ${accept ? 'accepted' : 'declined'} the lease renewal`, `/leases`), ...st.notifications],
            activity: [log(`${t.name} ${accept ? 'accepted the renewal. New lease created' : 'declined the renewal'}`, { type: 'lease', id: leaseId }, t.name), ...st.activity],
          }))
        },
        requestRenewal: (leaseId) => {
          const l = get().leases.find((x) => x.id === leaseId)
          set((st) => ({ leases: st.leases.map((x) => (x.id === leaseId ? { ...x, renewal: { ...(x.renewal || {}), requested: now() } } : x)), notifications: [notify('manager', `${tenantById(st, l.tenantId).name} asked to renew their lease`, '/leases'), ...st.notifications] }))
        },
        giveNotice: (leaseId, date, reason) => {
          const l = get().leases.find((x) => x.id === leaseId)
          set((st) => ({ leases: st.leases.map((x) => (x.id === leaseId ? { ...x, moveOut: { noticeAt: now(), date, reason, stage: 'notice' } } : x)), notifications: [notify('manager', `${tenantById(st, l.tenantId).name} gave notice to vacate on ${new Date(date).toLocaleDateString('en-GB')}`, '/leases'), ...st.notifications], activity: [log(`Notice to vacate received for ${new Date(date).toLocaleDateString('en-GB')}`, { type: 'lease', id: leaseId }), ...st.activity] }))
        },
        completeMoveOut: (leaseId, deductions) => {
          const l = get().leases.find((x) => x.id === leaseId)
          set((st) => ({ leases: st.leases.map((x) => (x.id === leaseId ? { ...x, status: 'Ended', moveOut: { ...x.moveOut, stage: 'done', deductions, refund: x.deposit - deductions, completedAt: now() } } : x)), activity: [log(`Move-out completed. Deposit refund ${pkr(l.deposit - deductions, { compact: false })}`, { type: 'lease', id: leaseId }), ...st.activity] }))
        },
        addLease: (lease) => {
          set((st) => ({
            leases: [...st.leases, lease],
            unitStatus: Object.fromEntries(Object.entries(st.unitStatus).filter(([k]) => k !== lease.unitId)),
            activity: [log(`New lease for ${unitById(st, lease.unitId).label}: ${pkr(lease.rent, { compact: false })} a month`, { type: 'lease', id: lease.id }), ...st.activity],
          }))
          // create the first rent charge
          const d = new Date(lease.start); d.setDate(lease.dueDay)
          set((st) => ({ charges: [...st.charges, { id: `c-${lease.id}-${monthKey(d)}`, leaseId: lease.id, unitId: lease.unitId, tenantId: lease.tenantId, month: monthKey(d), due: d.toISOString(), amount: lease.rent, type: 'Rent' }] }))
        },

        // ---------------- people & records
        addTenant: (t) => set((st) => ({ tenants: [...st.tenants, t], activity: [log(`Added tenant ${t.name}`, { type: 'tenant', id: t.id }), ...st.activity] })),
        updateTenant: (id, patch) => set((st) => ({ tenants: st.tenants.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
        toggleChecklist: (tenantId, item) => set((st) => ({ tenantChecklists: { ...st.tenantChecklists, [tenantId]: { ...(st.tenantChecklists[tenantId] || {}), [item]: !st.tenantChecklists[tenantId]?.[item] } } })),
        setUnitStatus: (unitId, status) => set((st) => {
          const next = { ...st.unitStatus }
          if (status) next[unitId] = status; else delete next[unitId]
          return { unitStatus: next, activity: [log(`${unitById(st, unitId).label} marked ${status || (activeLease(st, unitId) ? 'Occupied' : 'Vacant')}`, { type: 'unit', id: unitId }), ...st.activity] }
        }),
        markListed: (unitId, listingId) => set((st) => ({ units: st.units.map((u) => (u.id === unitId ? { ...u, listingId } : u)), activity: [log(`${unitById(st, unitId).label} sent to EstateSphere Sales`, { type: 'unit', id: unitId }), ...st.activity] })),
        addExpense: (e) => set((st) => ({ expenses: [{ id: uid('e'), ...e }, ...st.expenses], activity: [log(`Expense ${pkr(e.amount, { compact: false })}: ${e.category}`, { type: 'property', id: e.propertyId }), ...st.activity] })),
        addVendor: (v) => set((st) => ({ vendors: [...st.vendors, v] })),
        addInspection: (i) => set((st) => ({ inspections: [i, ...st.inspections], activity: [log(`${i.type} inspection saved for ${unitById(st, i.unitId).label}`, { type: 'unit', id: i.unitId }), ...st.activity] })),

        // ---------------- messages
        addMessage: (kind, personId, msg) => set((st) => {
          const ex = st.threads.find((t) => t.kind === kind && t.personId === personId)
          const m = { at: now(), ...msg }
          const fromPerson = msg.from === kind
          if (ex) return { threads: st.threads.map((t) => (t === ex ? { ...t, messages: [...t.messages, m], unread: fromPerson ? (t.unread || 0) + 1 : 0 } : t)) }
          return { threads: [...st.threads, { id: uid('th'), kind, personId, unread: fromPerson ? 1 : 0, messages: [m] }] }
        }),
        readThread: (id) => set((st) => ({ threads: st.threads.map((t) => (t.id === id ? { ...t, unread: 0 } : t)) })),
        announce: (a) => {
          set((st) => {
            const tenantIds = st.tenants.filter((t) => {
              const u = unitById(st, t.unitId)
              return a.target.type === 'all' || (a.target.type === 'property' && u.propertyId === a.target.id) || (a.target.type === 'unit' && u.id === a.target.id)
            }).map((t) => t.id)
            return {
              announcements: [{ id: uid('an'), at: now(), ...a }, ...st.announcements],
              notifications: [...tenantIds.map((t) => notify(`tenant:${t}`, `Notice: ${a.title}`, '/tenant/messages')), ...st.notifications],
              activity: [log(`Announcement sent to ${tenantIds.length} tenant${tenantIds.length === 1 ? '' : 's'}: ${a.title}`), ...st.activity],
            }
          })
        },

        // ---------------- documents
        addDocument: (d) => set((st) => ({ documents: [{ id: uid('d'), uploadedAt: now(), by: who(st), ...d }, ...st.documents], activity: [log(`Uploaded ${d.name}`), ...st.activity] })),
        renameDocument: (id, name) => set((st) => ({ documents: st.documents.map((d) => (d.id === id ? { ...d, name } : d)) })),
        deleteDocument: (id) => set((st) => ({ documents: st.documents.filter((d) => d.id !== id), activity: [log(`Deleted ${st.documents.find((d) => d.id === id)?.name}`), ...st.activity] })),

        updateSettings: (patch) => set((st) => ({ settings: { ...st.settings, ...patch } })),
      }
    },
    { name: 'estatesphere-manage-demo-v1', partialize: (s) => { const { toasts, ...rest } = s; return rest } },
  ),
)
