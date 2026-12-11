import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Banknote, Bell, Receipt, Send, Timer } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Section, RTable, RentStatus, AiBox, Stat, Badge } from '../../components/kit'
import { Field, Modal } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { pkr, fmtDate } from '../../lib/format'
import { monthKey, addMonths } from '../../data/seed'
import { rentRoll, arrearsAgeing, outstanding, daysOverdue, propertyById, tenantById, unitById, chargeStatus } from '../../lib/calc'
import { reminderText, reminderStage } from '../../lib/ai'

const monthName = (m) => new Date(`${m}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
export const METHODS = ['Bank transfer', 'Cash', 'Cheque', 'JazzCash', 'Easypaisa', 'Card']

export default function Rent() {
  const s = useManage()
  const [sp] = useSearchParams()
  const current = monthKey(new Date())
  const [month, setMonth] = useState(current)
  const [prop, setProp] = useState('')
  const [pay, setPay] = useState(null)
  const [remind, setRemind] = useState(null)
  const months = Array.from({ length: 7 }, (_, i) => monthKey(addMonths(new Date(), -i)))
  const tenantFilter = sp.get('tenant')
  const rows = rentRoll(s, month)
    .filter((r) => (!prop || r.unit.propertyId === prop) && (!tenantFilter || r.tenantId === tenantFilter))
    .sort((a, b) => ({ Overdue: 0, Partial: 1, Due: 2, Paid: 3 }[a.status] - { Overdue: 0, Partial: 1, Due: 2, Paid: 3 }[b.status]))
  const sum = (f) => rows.reduce((a, r) => a + f(r), 0)
  const due = sum((r) => r.amount)
  const paid = sum((r) => Math.min(r.paid, r.amount))
  const ageing = arrearsAgeing(s, (u) => !prop || unitById(s, u).propertyId === prop)
  const toRemind = s.charges.filter((c) => c.type === 'Rent' && outstanding(s, c) > 0 && (new Date(c.due) <= new Date() || (new Date(c.due) - new Date()) / 864e5 <= s.settings.reminders.daysBefore))
  const lateCandidates = s.charges.filter((c) => c.type === 'Rent' && outstanding(s, c) > 0 && daysOverdue(c) > s.settings.lateFee.graceDays && !s.charges.some((f) => f.id === `${c.id}-fee`)).length

  return (
    <>
      <Title title="Rent" text="Rent roll, payments, receipts and reminders.">
        <button className="btn btn-outline" disabled={!lateCandidates} onClick={() => { const n = s.applyLateFees(); s.toast(`${n} late fee${n > 1 ? 's' : ''} added.`) }}><Timer className="h-4 w-4" />Apply late fees{lateCandidates ? ` (${lateCandidates})` : ''}</button>
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setRemind(toRemind)} disabled={!toRemind.length}><Bell className="h-4 w-4" />Review reminders ({toRemind.length})</button>
      </Title>
      <div className="mb-4 flex flex-wrap gap-2">
        <StatusMenu variant="field" prefix="Month" label="Month" value={month} onChange={setMonth} options={months.map((m) => ({ value: m, label: monthName(m) }))} />
        <StatusMenu variant="field" prefix="Property" label="Property" value={prop} onChange={setProp} options={[{ value: '', label: 'All' }, ...s.properties.map((p) => ({ value: p.id, label: p.name }))]} />
        {tenantFilter && <Link to="/rent" className="chip hover:bg-line">Only {tenantById(s, tenantFilter)?.name}. Show all</Link>}
      </div>
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <Stat label="Rent due" value={pkr(due)} sub={`${rows.length} charges`} />
        <Stat label="Collected" value={pkr(paid)} sub={due ? `${Math.round((paid / due) * 100)}% of due` : '—'} tone="ok" />
        <Stat label="Still open" value={pkr(due - paid)} tone={due - paid ? 'warn' : undefined} />
        <Stat label="Overdue, all months" value={pkr(ageing.rows.reduce((a, r) => a + r.outstanding, 0))} sub={`${ageing.rows.length} charges`} tone="bad" />
      </div>
      <div className="grid gap-6 2xl:grid-cols-[1fr_320px] [&>*]:min-w-0">
        <div className="min-w-0">
          <RTable rows={rows} empty="No rent charges for this month." rowClass={(r) => (r.status === 'Overdue' ? 'bg-bad/[0.04]' : '')} columns={[
            { h: 'Unit', cell: (r) => <span><span className="block">{r.unit.label}{r.type !== 'Rent' && <span className="ml-1.5 text-sm text-slate font-normal">{r.type.toLowerCase()}</span>}</span><span className="block text-sm text-slate font-normal">{propertyById(s, r.unit.propertyId).name}</span></span> },
            { h: 'Tenant', cell: (r) => <Link to={`/tenants/${r.tenantId}`} onClick={(e) => e.stopPropagation()} className="hover:underline">{r.tenant.name}</Link> },
            { h: 'Due', cell: (r) => fmtDate(r.due, { day: 'numeric', month: 'short' }) },
            { h: 'Amount', num: true, cell: (r) => pkr(r.amount, { compact: false }) },
            { h: 'Paid', num: true, cell: (r) => pkr(r.paid, { compact: false }) },
            { h: 'Status', cell: (r) => <span className="flex items-center gap-1.5 whitespace-nowrap"><RentStatus status={r.status} />{r.status === 'Overdue' && <span className="text-xs text-bad">{daysOverdue(r)} d</span>}</span> },
            { h: '', cell: (r) => r.status !== 'Paid' ? <button className="btn btn-outline btn-sm whitespace-nowrap" onClick={() => setPay(r)}><Banknote className="h-4 w-4" />Record payment</button> : <ReceiptLink s={s} chargeId={r.id} />, right: true },
          ]} />
        </div>
        <Section title="Arrears by age">
          <div className="grid gap-x-10 gap-y-5 md:grid-cols-2 2xl:grid-cols-1">
          <ul className="space-y-3">
            {Object.entries(ageing.buckets).map(([k, v]) => {
              const max = Math.max(1, ...Object.values(ageing.buckets))
              return (
                <li key={k}>
                  <div className="flex justify-between text-sm"><span>{k}</span><span className="num font-semibold">{pkr(v, { compact: false })}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-mist"><div className={clsx('h-2 rounded-full', k === '1 to 30 days' ? 'bg-brass' : 'bg-bad')} style={{ width: `${(v / max) * 100}%` }} /></div>
                </li>
              )
            })}
          </ul>
          <ul className="divide-y divide-line text-sm 2xl:mt-0">
            {ageing.rows.sort((a, b) => b.days - a.days).map((r) => <li key={r.id} className="py-2 flex justify-between gap-2"><span>{tenantById(s, r.tenantId).name}<span className="block text-xs text-slate">{unitById(s, r.unitId).label}, {r.days} days</span></span><span className="num font-semibold">{pkr(r.outstanding, { compact: false })}</span></li>)}
          </ul>
          </div>
        </Section>
      </div>
      <PaymentModal charge={pay} onClose={() => setPay(null)} />
      <RemindersModal list={remind} onClose={() => setRemind(null)} />
    </>
  )
}

function ReceiptLink({ s, chargeId }) {
  const p = s.payments.filter((x) => x.chargeId === chargeId).slice(-1)[0]
  if (!p) return null
  return <Link to={`/print/receipt/${p.id}`} target="_blank" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"><Receipt className="h-4 w-4" />{p.receiptNo}</Link>
}

export function PaymentModal({ charge, onClose, tenantMode }) {
  const s = useManage()
  const open = !!charge
  const left = charge ? outstanding(s, charge) : 0
  const [v, setV] = useState({ amount: '', method: tenantMode ? 'JazzCash' : 'Bank transfer', date: new Date().toISOString().slice(0, 10), ref: '' })
  const [err, setErr] = useState('')
  const [done, setDone] = useState(null)
  useMemo(() => { if (charge) { setV((x) => ({ ...x, amount: String(left), ref: '' })); setDone(null); setErr('') } }, [charge?.id]) // eslint-disable-line
  if (!charge) return null
  const submit = (e) => {
    e.preventDefault()
    const amt = Number(v.amount)
    if (!amt || amt <= 0) return setErr('Enter the amount paid.')
    if (amt > left) return setErr(`That is more than the ${pkr(left, { compact: false })} still owed.`)
    const p = s.recordPayment({ chargeId: charge.id, amount: amt, method: v.method, date: new Date(v.date).toISOString(), ref: v.ref })
    setDone(p)
  }
  const t = tenantById(s, charge.tenantId)
  const u = unitById(s, charge.unitId)
  return (
    <Modal open={open} onClose={onClose} title={done ? 'Payment recorded' : tenantMode ? 'Pay rent' : 'Record a payment'}>
      {done ? (
        <div className="text-center">
          <p className="num font-display text-3xl font-semibold text-ok">{pkr(done.amount, { compact: false })}</p>
          <p className="mt-1 text-slate">Receipt {done.receiptNo}. {tenantMode ? 'Your manager has been notified.' : `${t.name} can see it in their portal now.`}</p>
          <div className="mt-5 flex gap-2"><Link to={`/print/receipt/${done.id}`} target="_blank" className="btn btn-outline flex-1"><Receipt className="h-4 w-4" />Open receipt</Link><button className="btn btn-primary flex-1" onClick={onClose}>Done</button></div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <p className="text-[15px]">{tenantMode ? '' : `${t.name}, `}{u.label}: {charge.type === 'Rent' ? `${monthName(charge.month)} rent` : charge.type.toLowerCase()}. <span className="num font-semibold">{pkr(left, { compact: false })}</span> still owed.</p>
          <Field label="Amount (PKR)" id="pm-amt" error={err} hint={tenantMode ? 'You can pay part of it now and the rest later.' : 'Enter less than the full amount for a part payment.'}><input id="pm-amt" className="field num" inputMode="numeric" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="Method" id="pm-m"><StatusMenu id="pm-m" variant="field" size="md" block label="Payment method" value={v.method} onChange={(x) => setV({ ...v, method: x })} options={(tenantMode ? ['JazzCash', 'Easypaisa', 'Card', 'Bank transfer'] : METHODS).map((m) => ({ value: m, label: m }))} /></Field>
          {!tenantMode && <div className="grid grid-cols-2 gap-3">
            <Field label="Date" id="pm-d"><input id="pm-d" type="date" className="field" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} /></Field>
            <Field label="Reference (optional)" id="pm-r"><input id="pm-r" className="field" value={v.ref} onChange={(e) => setV({ ...v, ref: e.target.value })} placeholder="Cheque or transaction no." /></Field>
          </div>}
          {tenantMode && <p className="rounded-lg bg-mist px-3 py-2 text-sm">Demo payment. No money moves and no account details are needed.</p>}
          <button className="btn w-full bg-mng text-white hover:bg-mng-dark">{tenantMode ? `Pay ${v.amount ? pkr(Number(v.amount), { compact: false }) : ''}` : 'Record payment'}</button>
        </form>
      )}
    </Modal>
  )
}

function RemindersModal({ list, onClose }) {
  const s = useManage()
  const [drafts, setDrafts] = useState({})
  const [sent, setSent] = useState({})
  useMemo(() => { if (list) { setDrafts(Object.fromEntries(list.map((c) => [c.id, reminderText(s, c, reminderStage(s, c))]))); setSent({}) } }, [list]) // eslint-disable-line
  if (!list) return null
  const byTenant = Object.values(list.reduce((a, c) => { (a[c.tenantId] ||= c); return a }, {}))
  const send = (c) => { const t = tenantById(s, c.tenantId); s.sendReminder(c.tenantId, drafts[c.id], t.channel); setSent((x) => ({ ...x, [c.id]: true })) }
  const stageLabel = { before: 'Before due date', after: 'Just overdue', firm: 'Firm reminder' }
  return (
    <Modal open onClose={onClose} title="Rent reminders to approve" wide>
      <p className="text-[15px] text-slate mb-4">The rent reminder assistant drafted one message per tenant. Nothing is sent until you approve it. Tenants overdue more than {s.settings.reminders.escalateAfterDays} days are flagged for a call from you instead.</p>
      <ul className="space-y-4">
        {byTenant.map((c) => {
          const t = tenantById(s, c.tenantId)
          const stage = reminderStage(s, c)
          const escalate = daysOverdue(c) > s.settings.reminders.escalateAfterDays
          return (
            <li key={c.id}>
              <AiBox title={`${t.name}, ${unitById(s, c.unitId).label}`} actions={sent[c.id] ? <Badge tone="green">Sent by {t.channel}</Badge> : <>
                <button className="btn btn-sm bg-mng text-white hover:bg-mng-dark" onClick={() => send(c)}><Send className="h-4 w-4" />Approve and send by {t.channel}</button>
                <Link to={`/tenants/${t.id}`} className="btn btn-sm btn-ghost">Open tenant</Link>
              </>}>
                <p className="mb-2 flex flex-wrap gap-1.5 text-sm"><Badge tone={stage === 'firm' ? 'red' : stage === 'before' ? 'blue' : 'amber'}>{stageLabel[stage]}</Badge><RentStatus status={chargeStatus(s, c)} />{escalate && <Badge tone="solidRed">Over {s.settings.reminders.escalateAfterDays} days: call the tenant</Badge>}</p>
                <label className="sr-only" htmlFor={`rm-${c.id}`}>Message to {t.name}</label>
                <textarea id={`rm-${c.id}`} rows={3} disabled={sent[c.id]} className="field bg-white text-sm" value={drafts[c.id] || ''} onChange={(e) => setDrafts({ ...drafts, [c.id]: e.target.value })} />
              </AiBox>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
