import { useEffect } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { useManage } from '../store'
import { Logo } from '../components/ui'
import { AiLabel } from '../components/ui'
import { pkr, fmtDate } from '../lib/format'
import { unitById, propertyById, tenantById, ownerById, vendorById, ownerMonth, ownerProperties } from '../lib/calc'
import { ownerNarrative, ordinal } from '../lib/ai'
import { buildReport, ReportTable } from './manager/Reports'

const monthName = (m) => new Date(`${m}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

/** Monthly owner statement: AI summary, figures per property, expenses and completed work with photos. Used on screen and in print. */
export function OwnerStatement({ ownerId, month, compact }) {
  const s = useManage()
  const m = ownerMonth(s, ownerId, month)
  const n = ownerNarrative(s, ownerId, month)
  const props = ownerProperties(s, ownerId).map((p) => p.id)
  const done = s.workOrders.filter((w) => w.status === 'Done' && w.closedAt?.startsWith(month) && props.includes(unitById(s, w.unitId).propertyId))
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-brass/30 bg-brass/8 p-4 print:bg-transparent">
        <p className="font-semibold flex items-center gap-2 mb-2">Summary <AiLabel /></p>
        <p className="mb-2">{n.greeting}</p>
        {n.paragraphs.map((p, i) => <p key={i} className="mb-2 leading-relaxed text-[15px]">{p}</p>)}
        <p className="text-xs text-slate mt-1">Written by the report assistant from the figures below and checked by {s.settings.managerName}.</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[['Rent collected', m.collected], ['Expenses', m.expenses], ['Management fee', m.fee], ['Net income', m.net]].map(([k, v]) => <div key={k} className="rounded-xl border border-line p-3"><p className="text-sm text-slate">{k}</p><p className="num font-display text-xl font-semibold">{pkr(Math.round(v), { compact: false })}</p></div>)}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[15px] min-w-[560px]">
          <thead className="text-left text-sm text-slate border-b border-ink/30"><tr><th className="py-2 pr-3 font-medium">Property</th><th className="py-2 px-3 text-right font-medium">Your share</th><th className="py-2 px-3 text-right font-medium">Collected</th><th className="py-2 px-3 text-right font-medium">Expenses</th><th className="py-2 px-3 text-right font-medium">Fee</th><th className="py-2 pl-3 text-right font-medium">Net</th></tr></thead>
          <tbody>{m.rows.map((r) => <tr key={r.property.id} className="border-b border-line"><td className="py-2 pr-3">{r.property.name}</td><td className="py-2 px-3 text-right num">{Math.round(r.share * 100)}%</td><td className="py-2 px-3 text-right num">{Math.round(r.collected).toLocaleString('en-PK')}</td><td className="py-2 px-3 text-right num">{Math.round(r.expenses).toLocaleString('en-PK')}</td><td className="py-2 px-3 text-right num">{Math.round(r.fee).toLocaleString('en-PK')}</td><td className="py-2 pl-3 text-right num font-semibold">{Math.round(r.net).toLocaleString('en-PK')}</td></tr>)}</tbody>
          <tfoot><tr className="font-semibold"><td className="py-2 pr-3">Total (PKR)</td><td /><td className="py-2 px-3 text-right num">{Math.round(m.collected).toLocaleString('en-PK')}</td><td className="py-2 px-3 text-right num">{Math.round(m.expenses).toLocaleString('en-PK')}</td><td className="py-2 px-3 text-right num">{Math.round(m.fee).toLocaleString('en-PK')}</td><td className="py-2 pl-3 text-right num">{Math.round(m.net).toLocaleString('en-PK')}</td></tr></tfoot>
        </table>
      </div>
      <div>
        <h3 className="font-sans font-semibold mb-2">Expenses</h3>
        {m.rows.some((r) => r.expenseRows.length) ? <ul className="divide-y divide-line text-[15px]">{m.rows.flatMap((r) => r.expenseRows.map((e) => <li key={e.id} className="py-1.5 flex justify-between gap-3"><span>{fmtDate(e.date, { day: 'numeric', month: 'short' })}, {r.property.name}: {e.note}{r.share < 1 ? ` (your ${Math.round(r.share * 100)}%)` : ''}</span><span className="num shrink-0">{Math.round(e.amount * r.share).toLocaleString('en-PK')}</span></li>))}</ul> : <p className="text-slate">No expenses this month.</p>}
      </div>
      {!!done.length && <div>
        <h3 className="font-sans font-semibold mb-2">Completed work</h3>
        <ul className="grid gap-3 sm:grid-cols-2">{done.map((w) => <li key={w.id} className="flex gap-3 rounded-xl border border-line p-3">{w.completionPhotos[0] && <img src={w.completionPhotos[0]} alt={`Completed: ${w.title}`} className="h-20 w-24 rounded-lg object-cover shrink-0" />}<div className="text-[15px]"><p className="font-semibold leading-snug">{w.title}</p><p className="text-sm text-slate">{unitById(s, w.unitId).label}, {vendorById(s, w.vendorId)?.name}</p><p className="num text-sm">{pkr(w.finalCost, { compact: false })}, {fmtDate(w.closedAt)}</p></div></li>)}</ul>
      </div>}
    </div>
  )
}

function Doc({ title, children, sub }) {
  const company = useManage((s) => s.settings.companyName)
  useEffect(() => { document.title = `${title}, EstateSphere Manage` }, [title])
  return (
    <div className="min-h-screen bg-mist/50 print:bg-white py-6 print:py-0">
      <div className="mx-auto max-w-[820px] px-4 mb-4 flex justify-end print:hidden"><button className="btn btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" />Print or save as PDF</button></div>
      <article className="mx-auto max-w-[820px] bg-white p-8 sm:p-12 shadow-sm print:shadow-none print:p-0 text-ink">
        <header className="flex items-start justify-between gap-6 border-b border-line pb-5 mb-6">
          <div><Logo small /><p className="mt-1 text-sm text-slate">{company}<br />45 Davis Road, Lahore. +92 42 3570 0099</p></div>
          <div className="text-right"><h1 className="text-2xl font-semibold">{title}</h1>{sub && <p className="text-sm text-slate mt-1">{sub}</p>}</div>
        </header>
        {children}
        <footer className="mt-10 pt-4 border-t border-line text-xs text-slate">Demo document with fictional data, generated {fmtDate(new Date())}.</footer>
      </article>
    </div>
  )
}

export default function Print() {
  const { kind, a, b } = useParams()
  const s = useManage()
  const se = s.session
  if (!se) return <Navigate to="/login" replace />
  const deny = <Doc title="Not available"><p>This document belongs to someone else.</p></Doc>

  if (kind === 'receipt') {
    const p = s.payments.find((x) => x.id === a)
    if (!p) return <Doc title="Receipt not found" />
    if (se.role === 'tenant' && p.tenantId !== se.id) return deny
    if (se.role !== 'manager' && se.role !== 'tenant') return deny
    const c = s.charges.find((x) => x.id === p.chargeId)
    const t = tenantById(s, p.tenantId); const u = unitById(s, p.unitId)
    return (
      <Doc title="Payment receipt" sub={`${p.receiptNo}, ${fmtDate(p.date)}`}>
        <dl className="grid grid-cols-2 gap-4 text-[15px]">
          <div><dt className="text-sm text-slate">Received from</dt><dd className="font-semibold">{t.name}</dd></div>
          <div><dt className="text-sm text-slate">Property</dt><dd>{u.label}, {propertyById(s, u.propertyId).name}</dd></div>
          <div><dt className="text-sm text-slate">For</dt><dd>{c.type === 'Rent' ? `Rent for ${monthName(c.month)}` : c.type}</dd></div>
          <div><dt className="text-sm text-slate">Method</dt><dd>{p.method}{p.ref ? `, ref ${p.ref}` : ''}</dd></div>
        </dl>
        <p className="mt-8 rounded-xl bg-mist p-5 flex justify-between items-baseline"><span>Amount received</span><span className="num font-display text-3xl font-semibold">{pkr(p.amount, { compact: false })}</span></p>
        <p className="mt-6 text-sm text-slate">Received with thanks by {s.settings.managerName} on behalf of the owner.</p>
      </Doc>
    )
  }
  if (kind === 'lease') {
    const l = s.leases.find((x) => x.id === a)
    if (!l) return <Doc title="Lease not found" />
    const t = tenantById(s, l.tenantId); const u = unitById(s, l.unitId); const p = propertyById(s, u.propertyId)
    if (se.role === 'tenant' && se.id !== l.tenantId) return deny
    if (se.role === 'owner' && !p.owners.some((o) => o.ownerId === se.id)) return deny
    if (se.role === 'vendor') return deny
    return (
      <Doc title="Tenancy agreement" sub={`${u.label}, ${p.name}`}>
        <div className="space-y-4 text-[15px] leading-relaxed">
          <p>This agreement is made between <b>{p.owners.map((o) => ownerById(s, o.ownerId).name).join(' and ')}</b> (the landlord), represented by {s.settings.companyName}, and <b>{t.name}</b> (the tenant).</p>
          <p><b>Property.</b> {u.label} ({u.type}, {u.sizeSqft.toLocaleString('en-PK')} sq ft), {p.address}.</p>
          <p><b>Term.</b> The tenancy commences on {fmtDate(l.start, { day: 'numeric', month: 'long', year: 'numeric' })} and ends on {fmtDate(l.end, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
          <p><b>Rent.</b> Monthly rent of {pkr(l.rent, { compact: false })} payable on or before the {ordinal(l.dueDay)} of each month. A late fee of {pkr(s.settings.lateFee.amount, { compact: false })} applies after {s.settings.lateFee.graceDays} days.</p>
          <p><b>Deposit.</b> A security deposit of {pkr(l.deposit, { compact: false })}, refundable within 30 days of vacating, less agreed repair costs.</p>
          <p><b>Increase.</b> Rent increases by {l.escalationPct}% at each renewal.</p>
          <p><b>Other terms.</b> {l.terms}</p>
          <div className="grid grid-cols-2 gap-10 pt-12"><p className="border-t border-ink pt-2 text-sm">Landlord or agent</p><p className="border-t border-ink pt-2 text-sm">Tenant: {t.name}</p></div>
        </div>
      </Doc>
    )
  }
  if (kind === 'statement') {
    if (se.role === 'owner' && se.id !== a) return deny
    if (!['owner', 'manager'].includes(se.role)) return deny
    const o = ownerById(s, a)
    return <Doc title="Owner statement" sub={`${o.name}, ${monthName(b)}`}><OwnerStatement ownerId={a} month={b} /></Doc>
  }
  if (kind === 'agreement') {
    if (se.role === 'owner' && se.id !== a) return deny
    if (!['owner', 'manager'].includes(se.role)) return deny
    const o = ownerById(s, a)
    return (
      <Doc title="Management agreement" sub={`${o.name}, from ${fmtDate(o.agreementStart)}`}>
        <div className="space-y-4 text-[15px] leading-relaxed">
          <p>{o.name} appoints {s.settings.companyName} to manage {ownerProperties(s, o.id).map((p) => p.name).join(', ')}.</p>
          <p><b>Fee.</b> {o.feePct}% of rent collected each month, deducted before payout.</p>
          <p><b>Repairs.</b> The manager may approve repairs up to {pkr(o.approvalLimit, { compact: false })} each. Larger repairs need the owner’s approval, except emergencies to protect people or the property.</p>
          <p><b>Statements.</b> A monthly statement is published in the owner portal by the 10th of each month. Net income is paid to {o.bank}.</p>
        </div>
      </Doc>
    )
  }
  if (kind === 'rules') {
    const p = propertyById(s, a)
    return (
      <Doc title="House rules" sub={p.name}>
        <ul className="list-disc pl-5 space-y-2 text-[15px]">
          <li>Quiet hours are 23:00 to 07:00.</li><li>Each flat has one covered parking space. Visitors may use the front bays for up to 4 hours.</li>
          <li>Register overnight guests with the guard.</li><li>Small pets need written approval from the manager.</li>
          <li>Garbage is collected daily at 9:00 from the service entrance.</li><li>Report repairs through the tenant portal. For emergencies call +92 42 3570 0099.</li>
        </ul>
      </Doc>
    )
  }
  if (kind === 'report') {
    if (se.role !== 'manager') return deny
    const r = buildReport(s, a, b)
    return <Doc title={r.title}><ReportTable r={r} print /></Doc>
  }
  return <Doc title="Not found" />
}
