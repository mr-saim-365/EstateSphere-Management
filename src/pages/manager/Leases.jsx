import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Sparkles, Send, FileText, LogOut as MoveOut, CheckCircle2 } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Section, RTable, LeaseStatus, AiBox, Badge } from '../../components/kit'
import { Field, Modal } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { pkr, fmtDate, uid } from '../../lib/format'
import { unitById, propertyById, tenantById, leaseStatus, leaseDaysLeft, unitStatus } from '../../lib/calc'
import { extractLease } from '../../lib/ai'

export default function Leases() {
  const s = useManage()
  const [sp, setSp] = useSearchParams()
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(null)
  const [moveOut, setMoveOut] = useState(null)
  const [deduct, setDeduct] = useState('')
  const rows = s.leases.filter((l) => !status || leaseStatus(l, s.settings) === status).sort((a, b) => {
    const order = { Expiring: 0, Expired: 1, Active: 2, Renewed: 3, Ended: 4 }
    return order[leaseStatus(a, s.settings)] - order[leaseStatus(b, s.settings)] || a.end.localeCompare(b.end)
  })
  const lease = open && s.leases.find((l) => l.id === open)
  const counts = (st) => s.leases.filter((l) => leaseStatus(l, s.settings) === st).length
  return (
    <>
      <Title title="Leases" text={`Alerts go out ${s.settings.leaseAlerts.join(', ')} days before a lease ends.`}>
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setSp({ new: '1' })}><Plus className="h-4 w-4" />New lease</button>
      </Title>
      <div className="mb-4 flex flex-wrap gap-2">
        <StatusMenu variant="field" prefix="Status" label="Filter by status" value={status} onChange={setStatus} options={[{ value: '', label: 'All', count: s.leases.length }, ...['Active', 'Expiring', 'Expired', 'Renewed', 'Ended'].map((x) => ({ value: x, label: x, count: counts(x) }))]} />
      </div>
      <RTable rows={rows} onRow={(l) => setOpen(l.id)} rowClass={(l) => (leaseStatus(l, s.settings) === 'Expiring' ? 'bg-brass/5' : '')} columns={[
        { h: 'Tenant', cell: (l) => tenantById(s, l.tenantId)?.name },
        { h: 'Unit', cell: (l) => { const u = unitById(s, l.unitId); return `${u.label}, ${propertyById(s, u.propertyId).name}` } },
        { h: 'Dates', cell: (l) => `${fmtDate(l.start)} to ${fmtDate(l.end)}` },
        { h: 'Rent', num: true, cell: (l) => pkr(l.rent, { compact: false }) },
        { h: 'Status', cell: (l) => { const st = leaseStatus(l, s.settings); const d = leaseDaysLeft(l); return <span className="flex flex-wrap items-center gap-1.5"><LeaseStatus status={st} />{st === 'Expiring' && <span className="text-sm text-brass-dark font-semibold">{d} days</span>}{l.moveOut?.stage === 'notice' && <Badge tone="red">Notice given</Badge>}</span> } },
        { h: 'Renewal', cell: (l) => l.renewal?.stage === 'sent' ? <Badge tone="blue">Offer sent</Badge> : l.renewal?.stage === 'drafted' ? <Badge tone="amber">Draft ready</Badge> : l.renewal?.stage === 'accepted' ? <Badge tone="green">Accepted</Badge> : l.renewal?.stage === 'declined' ? <Badge tone="red">Declined</Badge> : l.renewal?.requested ? <Badge tone="amber">Tenant asked</Badge> : '—' },
      ]} />

      {lease && <LeaseDrawer lease={lease} onClose={() => setOpen(null)} onMoveOut={() => { setMoveOut(lease); setOpen(null) }} />}

      <Modal open={!!moveOut} onClose={() => setMoveOut(null)} title="Complete move-out">
        {moveOut && (
          <form onSubmit={(e) => { e.preventDefault(); s.completeMoveOut(moveOut.id, Number(deduct) || 0); s.toast('Move-out completed. The unit is now vacant.'); setMoveOut(null) }} className="space-y-4">
            <p className="text-[15px]">{tenantById(s, moveOut.tenantId).name} is leaving {unitById(s, moveOut.unitId).label}{moveOut.moveOut?.date ? ` on ${fmtDate(moveOut.moveOut.date)}` : ''}. Record a move-out inspection first, then any deductions from the deposit of {pkr(moveOut.deposit, { compact: false })}.</p>
            <Link to={`/inspections?unit=${moveOut.unitId}&new=Move-out`} className="btn btn-outline btn-sm">Start move-out inspection</Link>
            <Field label="Deductions from deposit (PKR)" id="mo-d" hint={`Refund will be ${pkr(Math.max(0, moveOut.deposit - (Number(deduct) || 0)), { compact: false })}`}><input id="mo-d" className="field num" inputMode="numeric" value={deduct} onChange={(e) => setDeduct(e.target.value.replace(/\D/g, ''))} placeholder="0" /></Field>
            <button className="btn w-full bg-mng text-white hover:bg-mng-dark">End lease and record refund</button>
          </form>
        )}
      </Modal>
      <NewLease open={sp.get('new') === '1'} preset={{ tenantId: sp.get('tenant'), unitId: sp.get('unit') }} onClose={() => setSp({})} />
    </>
  )
}

function LeaseDrawer({ lease: l, onClose, onMoveOut }) {
  const s = useManage()
  const t = tenantById(s, l.tenantId)
  const u = unitById(s, l.unitId)
  const st = leaseStatus(l, s.settings)
  const r = l.renewal
  return (
    <Modal open onClose={onClose} title={`${t.name}, ${u.label}`} wide>
      <div className="grid gap-6 md:grid-cols-[1fr_1.3fr]">
        <dl className="space-y-3 text-[15px]">
          <div><dt className="text-sm text-slate">Status</dt><dd className="mt-0.5 flex items-center gap-2"><LeaseStatus status={st} />{['Active', 'Expiring'].includes(st) && <span className="text-sm">{leaseDaysLeft(l)} days left</span>}</dd></div>
          <div><dt className="text-sm text-slate">Term</dt><dd>{fmtDate(l.start)} to {fmtDate(l.end)}</dd></div>
          <div><dt className="text-sm text-slate">Rent</dt><dd className="num">{pkr(l.rent, { compact: false })} a month, due on day {l.dueDay}</dd></div>
          <div><dt className="text-sm text-slate">Deposit</dt><dd className="num">{pkr(l.deposit, { compact: false })}</dd></div>
          <div><dt className="text-sm text-slate">Yearly increase</dt><dd>{l.escalationPct}%</dd></div>
          <div><dt className="text-sm text-slate">Special terms</dt><dd className="text-sm leading-relaxed">{l.terms}</dd></div>
          {l.moveOut && <div><dt className="text-sm text-slate">Move-out</dt><dd>{l.moveOut.stage === 'done' ? `Completed. Refund ${pkr(l.moveOut.refund, { compact: false })}` : `Notice given for ${fmtDate(l.moveOut.date)}${l.moveOut.reason ? `: ${l.moveOut.reason}` : ''}`}</dd></div>}
          <div className="flex flex-wrap gap-2 pt-1">
            <Link to={`/print/lease/${l.id}`} target="_blank" className="btn btn-outline btn-sm"><FileText className="h-4 w-4" />Open lease</Link>
            {['Active', 'Expiring', 'Expired'].includes(st) && <button className="btn btn-outline btn-sm" onClick={onMoveOut}><MoveOut className="h-4 w-4" />Move-out</button>}
          </div>
        </dl>
        <div>
          {['Expiring', 'Active', 'Expired'].includes(st) && (
            r?.stage === 'sent' ? (
              <div className="rounded-xl border border-line p-4">
                <p className="font-semibold">Renewal offer sent {fmtDate(r.sentAt)}</p>
                <p className="mt-1 text-sm text-slate">New rent {pkr(r.newRent, { compact: false })} from {fmtDate(r.newStart)}. Waiting for {t.name.split(' ')[0]} to answer in the tenant portal.</p>
                <p className="mt-3 text-sm">Got the answer another way? Record it here:</p>
                <div className="mt-2 flex gap-2">
                  <button className="btn btn-sm bg-mng text-white hover:bg-mng-dark" onClick={() => { s.answerRenewal(l.id, true); s.toast('Renewal accepted. A new lease record was created.'); onClose() }}><CheckCircle2 className="h-4 w-4" />Accepted</button>
                  <button className="btn btn-sm btn-outline" onClick={() => { s.answerRenewal(l.id, false); onClose() }}>Declined</button>
                </div>
              </div>
            ) : r?.stage === 'drafted' ? (
              <AiBox title="Renewal notice, drafted" actions={<>
                <button className="btn btn-sm bg-mng text-white hover:bg-mng-dark" onClick={() => { s.sendRenewal(l.id); s.toast(`Renewal notice sent to ${t.name}.`) }}><Send className="h-4 w-4" />Approve and send</button>
                <button className="btn btn-sm btn-ghost" onClick={() => s.draftRenewal(l.id)}>Redraft</button>
              </>}>
                <p className="text-sm text-slate mb-2">Written by the lease assistant from this lease. Check the figures, edit anything, then send.</p>
                <label htmlFor="rn-text" className="sr-only">Renewal notice</label>
                <textarea id="rn-text" rows={11} className="field text-sm bg-white" value={r.text} onChange={(e) => s.editRenewal(l.id, e.target.value)} />
              </AiBox>
            ) : r?.stage === 'declined' ? (
              <div className="rounded-xl border border-bad/30 bg-bad/5 p-4"><p className="font-semibold">Renewal declined</p><p className="text-sm text-slate mt-1">Plan the move-out and advertise the unit. Once it is vacant you can publish it to the website in one click.</p></div>
            ) : (
              <div className="rounded-xl border border-line p-4">
                <p className="font-semibold">{st === 'Expiring' ? `This lease ends in ${leaseDaysLeft(l)} days` : 'Renewal'}</p>
                <p className="mt-1 text-sm text-slate">{r?.requested ? `${t.name.split(' ')[0]} asked to renew on ${fmtDate(r.requested)}. ` : ''}The lease assistant can draft a renewal notice with the {l.escalationPct}% yearly increase applied.</p>
                <button className="btn btn-sm mt-3 bg-mng text-white hover:bg-mng-dark" onClick={() => s.draftRenewal(l.id)}><Sparkles className="h-4 w-4" />Draft renewal notice</button>
              </div>
            )
          )}
          {st === 'Renewed' && <p className="text-[15px]">This lease was renewed. The new lease runs from {fmtDate(new Date(new Date(l.end).getTime() + 864e5))}.</p>}
        </div>
      </div>
    </Modal>
  )
}

function NewLease({ open, onClose, preset }) {
  const s = useManage()
  const units = s.units.filter((u) => unitStatus(s, u.id) !== 'Occupied' || u.id === preset.unitId)
  const today = new Date().toISOString().slice(0, 10)
  const inAYear = new Date(Date.now() + 364 * 864e5).toISOString().slice(0, 10)
  const blank = () => ({ tenantId: preset.tenantId || '', unitId: preset.unitId || units[0]?.id || '', start: today, end: inAYear, rent: '', deposit: '', dueDay: '5', escalationPct: '10', terms: 'Residential use only. Tenant pays electricity, gas and internet. No sub-letting. One month notice to vacate.' })
  const [v, setV] = useState(blank)
  const [paste, setPaste] = useState('')
  const [found, setFound] = useState(null)
  const [err, setErr] = useState({})
  useMemo(() => { if (open) { setV(blank()); setFound(null); setPaste('') } }, [open]) // eslint-disable-line
  const unit = unitById(s, v.unitId)
  const read = async (file) => { if (!file) return; if (file.size > 500000) return s.toast('That file is too large. Paste the lease text instead.', 'warn'); setPaste(await file.text()) }
  const runExtract = () => {
    const x = extractLease(paste)
    setFound(x)
    setV((cur) => ({
      ...cur,
      start: x.start || cur.start, end: x.end || cur.end, rent: x.rent ? String(x.rent) : cur.rent, deposit: x.deposit ? String(x.deposit) : cur.deposit,
      escalationPct: x.escalationPct ? String(x.escalationPct) : cur.escalationPct, dueDay: x.dueDay ? String(x.dueDay) : cur.dueDay,
      tenantId: cur.tenantId || s.tenants.find((t) => x.tenant && t.name.toLowerCase().includes(x.tenant.toLowerCase().split(' ')[0]))?.id || '',
    }))
  }
  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!v.tenantId) er.tenantId = 'Choose the tenant.'
    if (!v.unitId) er.unitId = 'Choose the unit.'
    if (!Number(v.rent)) er.rent = 'Enter the monthly rent.'
    if (new Date(v.end) <= new Date(v.start)) er.end = 'The end date must be after the start date.'
    if (!(Number(v.dueDay) >= 1 && Number(v.dueDay) <= 28)) er.dueDay = 'Pick a day between 1 and 28.'
    setErr(er)
    if (Object.keys(er).length) return
    s.addLease({ id: uid('l'), tenantId: v.tenantId, unitId: v.unitId, start: new Date(v.start).toISOString(), end: new Date(v.end).toISOString(), rent: Number(v.rent), deposit: Number(v.deposit) || Number(v.rent) * 2, dueDay: Number(v.dueDay), escalationPct: Number(v.escalationPct) || 0, terms: v.terms, status: null, renewal: null, moveOut: null })
    s.updateTenant(v.tenantId, { unitId: v.unitId })
    s.toast('Lease saved. Rent due dates were created from it.')
    onClose()
  }
  const F = (k) => (e) => setV({ ...v, [k]: e.target.value })
  return (
    <Modal open={open} onClose={onClose} title="New lease" wide>
      <AiBox title="Lease assistant: fill this form from a lease" className="mb-5">
        <p className="text-sm text-slate">Paste the lease text or choose a .txt file. The assistant picks out dates, rent, deposit and the yearly increase. Check every value before saving.</p>
        <label htmlFor="ls-paste" className="sr-only">Lease text</label>
        <textarea id="ls-paste" rows={3} className="field mt-2 text-sm bg-white" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="This lease commences on 1st January 2027 and ends on 31st December 2027. Monthly rent of PKR 150,000 payable on or before the 5th…" />
        <div className="mt-2 flex flex-wrap gap-2 items-center">
          <button type="button" className="btn btn-sm btn-primary" disabled={!paste.trim()} onClick={runExtract}><Sparkles className="h-4 w-4" />Read lease</button>
          <label className="btn btn-sm btn-ghost cursor-pointer">Choose a text file<input type="file" accept=".txt,text/plain" className="sr-only" onChange={(e) => read(e.target.files[0])} /></label>
          {found && <span className="text-sm">Found: {Object.entries(found).filter(([, x]) => x).map(([k]) => ({ tenant: 'tenant', start: 'start date', end: 'end date', rent: 'rent', deposit: 'deposit', escalationPct: 'increase', dueDay: 'due day' }[k])).join(', ') || 'nothing. Please fill the form by hand'}</span>}
        </div>
      </AiBox>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Tenant" id="nl-t" error={err.tenantId}><StatusMenu id="nl-t" variant="field" size="md" block label="Tenant" value={v.tenantId} onChange={(x) => setV({ ...v, tenantId: x })} options={[{ value: '', label: 'Choose a tenant' }, ...s.tenants.map((t) => ({ value: t.id, label: t.name }))]} /></Field>
        <Field label="Unit" id="nl-u" error={err.unitId}><StatusMenu id="nl-u" variant="field" size="md" block label="Unit" value={v.unitId} onChange={(x) => setV({ ...v, unitId: x, rent: v.rent || String(unitById(s, x)?.rent || '') })} options={units.map((u) => ({ value: u.id, label: `${u.label}, ${propertyById(s, u.propertyId).name}`, hint: `${unitStatus(s, u.id)}, market rent ${pkr(u.rent, { compact: false })}` }))} /></Field>
        <Field label="Start date" id="nl-s"><input id="nl-s" type="date" className={clsx('field', found?.start && 'border-brass')} value={v.start} onChange={F('start')} /></Field>
        <Field label="End date" id="nl-e" error={err.end}><input id="nl-e" type="date" className={clsx('field', found?.end && 'border-brass')} value={v.end} onChange={F('end')} /></Field>
        <Field label="Monthly rent (PKR)" id="nl-r" error={err.rent} hint={unit ? `Market rent ${pkr(unit.rent, { compact: false })}` : ''}><input id="nl-r" className={clsx('field num', found?.rent && 'border-brass')} inputMode="numeric" value={v.rent} onChange={(e) => setV({ ...v, rent: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Deposit (PKR)" id="nl-d" hint="Leave blank for two months’ rent."><input id="nl-d" className={clsx('field num', found?.deposit && 'border-brass')} inputMode="numeric" value={v.deposit} onChange={(e) => setV({ ...v, deposit: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Rent due on day" id="nl-dd" error={err.dueDay}><input id="nl-dd" className={clsx('field num', found?.dueDay && 'border-brass')} inputMode="numeric" value={v.dueDay} onChange={(e) => setV({ ...v, dueDay: e.target.value.replace(/\D/g, '').slice(0, 2) })} /></Field>
        <Field label="Yearly increase (%)" id="nl-x"><input id="nl-x" className={clsx('field num', found?.escalationPct && 'border-brass')} inputMode="numeric" value={v.escalationPct} onChange={(e) => setV({ ...v, escalationPct: e.target.value.replace(/\D/g, '').slice(0, 2) })} /></Field>
        <div className="sm:col-span-2"><Field label="Special terms" id="nl-terms"><textarea id="nl-terms" rows={3} className="field" value={v.terms} onChange={F('terms')} /></Field></div>
        {found && <p className="sm:col-span-2 text-sm text-brass-dark">Fields with a gold border were filled by the assistant. Please check them.</p>}
        <button className="sm:col-span-2 btn bg-mng text-white hover:bg-mng-dark">Save lease</button>
      </form>
    </Modal>
  )
}
