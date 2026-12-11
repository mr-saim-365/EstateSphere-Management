import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, FileText, Printer, ChevronRight, Send, Download } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../store'
import { Title, Section, RTable, UnitStatus, Badge, Empty, Stat } from '../components/kit'
import { Field, Modal } from '../components/ui'
import StatusMenu from '../components/StatusMenu'
import { pkr, fmtDate, fmtDateTime } from '../lib/format'
import { buildXlsx } from '../lib/xlsx'
import { monthKey, addMonths } from '../data/seed'
import { ownerProperties, ownerMonth, ownerShare, occupancy, unitStatus, tenantOfUnit, activeLease, unitById, propertyById, vendorById, leaseStatus } from '../lib/calc'
import { OwnerStatement } from './Print'
import { docHref } from './manager/Comms'

const monthName = (m) => new Date(`${m}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const useOwner = () => { const s = useManage(); const o = s.owners.find((x) => x.id === s.session?.id); return { s, o, props: o ? ownerProperties(s, o.id) : [] } }
const pendingFor = (s, props) => s.workOrders.filter((w) => w.approval?.status === 'pending' && props.some((p) => p.id === unitById(s, w.unitId).propertyId))

export function OwnerHome() {
  const { s, o, props } = useOwner()
  const month = monthKey(new Date())
  const m = ownerMonth(s, o.id, month)
  const occ = occupancy(s, props.map((p) => p.id))
  const pend = pendingFor(s, props)
  const months = [-5, -4, -3, -2, -1, 0].map((k) => monthKey(addMonths(new Date(), k)))
  const series = months.map((mm) => ({ m: mm, net: ownerMonth(s, o.id, mm).net }))
  const max = Math.max(1, ...series.map((x) => x.net))
  return (
    <>
      <div className="mb-6"><h1 className="text-2xl sm:text-3xl font-semibold">Hello, {o.name.split(' ')[0]}</h1><p className="text-slate mt-1">{props.length} propert{props.length > 1 ? 'ies' : 'y'} managed by {s.settings.companyName}.</p></div>
      {!!pend.length && <Link to="/owner/approvals" className="card p-4 mb-6 flex items-center gap-3 border-brass/50 bg-brass/5 hover:shadow-lift"><BadgeCheck className="h-5 w-5 text-brass-dark" /><span className="flex-1"><b>{pend.length} repair{pend.length > 1 ? 's need' : ' needs'} your approval:</b> {pend.map((w) => `${w.title} (${pkr(w.estimate, { compact: false })})`).join(', ')}</span><ChevronRight className="h-5 w-5" /></Link>}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <Stat label="Rent collected this month" value={pkr(Math.round(m.collected))} />
        <Stat label="Expenses" value={pkr(Math.round(m.expenses + m.fee))} sub="Including management fee" />
        <Stat label="Net income" value={pkr(Math.round(m.net))} tone="ok" />
        <Stat label="Occupancy" value={`${Math.round(occ.rate * 100)}%`} sub={`${occ.occupied} of ${occ.total} units let`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Section title="Net income, last 6 months">
          <div className="flex items-end gap-3 h-44" role="img" aria-label={series.map((x) => `${monthName(x.m)} ${pkr(Math.round(x.net))}`).join(', ')}>
            {series.map((x) => <div key={x.m} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"><span className="num text-xs text-slate">{pkr(Math.round(x.net))}</span><div className={clsx('w-full rounded-t-md', x.m === month ? 'bg-mng' : 'bg-mng/40')} style={{ height: `${Math.max(3, (Math.max(0, x.net) / max) * 100)}%` }} /><span className="text-xs">{new Date(`${x.m}-01`).toLocaleDateString('en-GB', { month: 'short' })}</span></div>)}
          </div>
        </Section>
        <Section title="Statements" action={<Link to="/owner/statements" className="text-sm font-semibold hover:underline">All</Link>}>
          <ul className="divide-y divide-line">{months.slice().reverse().slice(0, 4).map((mm) => <li key={mm}><Link to={`/owner/statements?m=${mm}`} className="flex justify-between py-2.5 hover:underline"><span>{monthName(mm)}</span><span className="num font-semibold">{pkr(Math.round(ownerMonth(s, o.id, mm).net), { compact: false })}</span></Link></li>)}</ul>
        </Section>
      </div>
    </>
  )
}

export function OwnerProperties() {
  const { s, o, props } = useOwner()
  const month = monthKey(new Date())
  return (
    <>
      <Title title="Property performance" text="Only the properties you own are shown." />
      <div className="space-y-6">
        {props.map((p) => {
          const share = ownerShare(s, o.id, p.id)
          const units = s.units.filter((u) => u.propertyId === p.id)
          const r = ownerMonth(s, o.id, month).rows.find((x) => x.property.id === p.id)
          return (
            <section key={p.id} className="card overflow-hidden">
              <div className="grid md:grid-cols-[280px_1fr]">
                <img src={p.image} alt={p.name} className="h-48 md:h-full w-full object-cover" />
                <div className="p-5">
                  <h2 className="font-sans text-xl font-semibold tracking-normal">{p.name}</h2>
                  <p className="text-sm text-slate">{p.address}{share < 1 ? `. You own ${Math.round(share * 100)}%` : ''}</p>
                  <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
                    <div><dt className="text-slate">Collected</dt><dd className="num font-semibold">{pkr(Math.round(r.collected))}</dd></div>
                    <div><dt className="text-slate">Expenses</dt><dd className="num font-semibold">{pkr(Math.round(r.expenses))}</dd></div>
                    <div><dt className="text-slate">Net this month</dt><dd className="num font-semibold">{pkr(Math.round(r.net))}</dd></div>
                  </dl>
                  <ul className="mt-4 divide-y divide-line">
                    {units.map((u) => { const l = activeLease(s, u.id); return (
                      <li key={u.id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
                        <span className="font-medium w-32">{u.label}</span><UnitStatus status={unitStatus(s, u.id)} />
                        <span className="text-slate">{l ? `${tenantOfUnit(s, u.id).name}, ${pkr(l.rent, { compact: false })} to ${fmtDate(l.end)}` : `Market rent ${pkr(u.rent, { compact: false })}`}</span>
                      </li>
                    ) })}
                  </ul>
                </div>
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

export function OwnerStatements() {
  const { s, o } = useOwner()
  const cur = monthKey(new Date())
  const params = new URLSearchParams(window.location.search)
  const [month, setMonth] = useState(params.get('m') || cur)
  const months = Array.from({ length: 7 }, (_, i) => monthKey(addMonths(new Date(), -i)))
  const download = () => {
    const m = ownerMonth(s, o.id, month)
    const rows = [...m.rows.map((r) => [r.property.name, Math.round(r.share * 100), Math.round(r.collected), Math.round(r.expenses), Math.round(r.fee), Math.round(r.net)]), ['Total', null, Math.round(m.collected), Math.round(m.expenses), Math.round(m.fee), Math.round(m.net)]]
    const blob = buildXlsx({ sheetName: monthName(month), columns: [{ header: 'Property', width: 28 }, { header: 'Share (%)', type: 'number' }, { header: 'Collected (PKR)', width: 18, type: 'number' }, { header: 'Expenses (PKR)', width: 18, type: 'number' }, { header: 'Fee (PKR)', width: 14, type: 'number' }, { header: 'Net (PKR)', width: 16, type: 'number' }], rows })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `statement-${month}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <>
      <Title title="Monthly statements" text="Income, expenses and work done, explained in plain words.">
        <button className="btn btn-outline" onClick={download}><Download className="h-4 w-4" />Excel</button>
        <Link to={`/print/statement/${o.id}/${month}`} target="_blank" className="btn btn-outline"><Printer className="h-4 w-4" />Print or PDF</Link>
      </Title>
      <div className="mb-5"><StatusMenu variant="field" prefix="Month" label="Month" value={month} onChange={setMonth} options={months.map((m) => ({ value: m, label: monthName(m), hint: m === cur ? 'Month to date' : undefined }))} /></div>
      <div className="card p-5 sm:p-6"><OwnerStatement ownerId={o.id} month={month} /></div>
    </>
  )
}

export function OwnerApprovals() {
  const { s, o, props } = useOwner()
  const [decide, setDecide] = useState(null)
  const [note, setNote] = useState('')
  const pend = pendingFor(s, props)
  const past = s.workOrders.filter((w) => w.approval && w.approval.status !== 'pending' && props.some((p) => p.id === unitById(s, w.unitId).propertyId))
  return (
    <>
      <Title title="Approvals" text={`Repairs above your limit of ${pkr(o.approvalLimit, { compact: false })} wait for your decision.`} />
      {pend.length ? <ul className="space-y-4 mb-8">{pend.map((w) => { const u = unitById(s, w.unitId); return (
        <li key={w.id} className="card p-5">
          <div className="flex flex-col sm:flex-row gap-4">
            {w.photos[0] && <img src={w.photos[0]} alt="" className="h-32 sm:w-44 w-full rounded-xl object-cover" />}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate">{u.label}, {propertyById(s, u.propertyId).name}</p>
              <h2 className="font-sans text-lg font-semibold tracking-normal">{w.title}</h2>
              <p className="mt-1 text-[15px]">{w.description}</p>
              {w.approval.quote && <p className="mt-2 text-sm rounded-lg bg-mist px-3 py-2">{w.approval.quote}</p>}
              <p className="mt-3 num font-display text-2xl font-semibold">{pkr(w.estimate, { compact: false })}{ownerShare(s, o.id, u.propertyId) < 1 && <span className="ml-2 text-sm font-sans font-normal text-slate">your share {pkr(Math.round(w.estimate * ownerShare(s, o.id, u.propertyId)), { compact: false })}</span>}</p>
              <p className="text-sm text-slate">Requested {fmtDate(w.approval.requestedAt)} by {s.settings.managerName}{vendorById(s, w.vendorId) ? `. Vendor: ${vendorById(s, w.vendorId).name}` : ''}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn bg-ok text-white hover:opacity-90" onClick={() => { setDecide({ w, approve: true }); setNote('') }}>Approve</button>
                <button className="btn btn-outline" onClick={() => { setDecide({ w, approve: false }); setNote('') }}>Decline</button>
              </div>
            </div>
          </div>
        </li>
      ) })}</ul> : <Empty icon={BadgeCheck} title="Nothing to approve" text="We will notify you when a repair needs your decision." />}
      {!!past.length && <Section title="Past decisions" className="mt-6">
        <ul className="divide-y divide-line">{past.map((w) => <li key={w.id} className="py-2.5 flex flex-wrap justify-between gap-2 text-[15px]"><span>{w.title}<span className="block text-sm text-slate">{fmtDate(w.approval.decidedAt)}{w.approval.note ? `: “${w.approval.note}”` : ''}</span></span><span className="flex items-center gap-2"><span className="num">{pkr(w.estimate, { compact: false })}</span><Badge tone={w.approval.status === 'approved' ? 'green' : 'red'}>{w.approval.status === 'approved' ? 'Approved' : 'Declined'}</Badge></span></li>)}</ul>
      </Section>}
      <Modal open={!!decide} onClose={() => setDecide(null)} title={decide?.approve ? 'Approve this repair?' : 'Decline this repair?'}>
        {decide && <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); s.decideApproval(decide.w.id, decide.approve, note.trim()); s.toast(decide.approve ? 'Approved. The manager can book the work now.' : 'Declined. The manager has been told.'); setDecide(null) }}>
          <p className="text-[15px]">{decide.w.title}: <b className="num">{pkr(decide.w.estimate, { compact: false })}</b></p>
          <Field label={decide.approve ? 'Note for the manager (optional)' : 'Reason (helps the manager find another option)'} id="ap-n"><textarea id="ap-n" rows={3} className="field" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <button className={clsx('btn w-full text-white', decide.approve ? 'bg-ok' : 'bg-bad')}>{decide.approve ? 'Approve repair' : 'Decline repair'}</button>
        </form>}
      </Modal>
    </>
  )
}

export function OwnerDocuments() {
  const { s, o, props } = useOwner()
  const ids = props.map((p) => p.id)
  const docs = s.documents.filter((d) => d.visibleTo?.includes('owner') && (d.ownerId === o.id || ids.includes(d.propertyId)))
  const leases = s.leases.filter((l) => ids.includes(unitById(s, l.unitId).propertyId) && ['Active', 'Expiring'].includes(leaseStatus(l, s.settings)))
  const th = s.threads.find((x) => x.kind === 'owner' && x.personId === o.id)
  const [text, setText] = useState('')
  return (
    <>
      <Title title="Documents and messages" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Documents">
          <ul className="divide-y divide-line">
            {docs.map((d) => <li key={d.id}>{docHref(d) ? <a href={docHref(d)} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-2.5 hover:underline"><FileText className="h-4 w-4 text-slate" /><span className="flex-1">{d.name.replace(/\.pdf$/, '')}{d.expiry && <span className={clsx('block text-xs', new Date(d.expiry) < new Date() ? 'text-bad' : 'text-slate')}>{new Date(d.expiry) < new Date() ? 'Expired' : 'Expires'} {fmtDate(d.expiry)}</span>}</span></a> : <span className="flex items-center gap-3 py-2.5"><FileText className="h-4 w-4 text-slate" /><span className="flex-1">{d.name.replace(/\.pdf$/, '')}{d.expiry && <span className={clsx('block text-xs', new Date(d.expiry) < new Date() ? 'text-bad' : 'text-slate')}>{new Date(d.expiry) < new Date() ? 'Expired' : 'Expires'} {fmtDate(d.expiry)}</span>}</span></span>}</li>)}
            {leases.map((l) => <li key={l.id}><a href={`/print/lease/${l.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-2.5 hover:underline"><FileText className="h-4 w-4 text-slate" />Lease, {unitById(s, l.unitId).label}, {propertyById(s, unitById(s, l.unitId).propertyId).name}</a></li>)}
          </ul>
        </Section>
        <section className="card flex flex-col overflow-hidden" aria-label="Messages with your property manager">
          <header className="border-b border-line px-4 py-3"><p className="font-semibold">{s.settings.managerName}</p><p className="text-sm text-slate">Your property manager</p></header>
          <ol className="flex-1 p-4 space-y-3 max-h-[400px] min-h-[200px] overflow-y-auto bg-stone/50">
            {(th?.messages || []).map((m, i) => { const mine = m.from === 'owner'; return <li key={i} className={clsx('flex', mine ? 'justify-end' : 'justify-start')}><div className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px]', mine ? 'bg-mng text-white' : 'bg-white border border-line')}>{m.text}<p className={clsx('mt-1 text-[11px]', mine ? 'text-white/70' : 'text-slate')}>{fmtDateTime(m.at)}</p></div></li> })}
          </ol>
          <form className="border-t border-line p-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; s.addMessage('owner', o.id, { from: 'owner', text: text.trim(), channel: 'Portal' }); setText('') }}>
            <label htmlFor="om-in" className="sr-only">Message</label>
            <input id="om-in" className="field" placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn bg-mng text-white hover:bg-mng-dark" disabled={!text.trim()} aria-label="Send"><Send className="h-4 w-4" /></button>
          </form>
        </section>
      </div>
    </>
  )
}
