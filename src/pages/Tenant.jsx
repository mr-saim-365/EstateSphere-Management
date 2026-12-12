import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Wallet, Wrench, PlusCircle, AlertTriangle, CheckCircle2, Star, Send, FileText, Megaphone, LifeBuoy, Receipt, CalendarClock, ChevronRight } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../store'
import { Title, Section, RTable, RentStatus, WoStatus, Badge, Timeline, AiBox, PhotoPicker, Empty, LeaseStatus } from '../components/kit'
import { Field, Modal, AiLabel } from '../components/ui'
import StatusMenu from '../components/StatusMenu'
import { pkr, fmtDate, fmtDateTime, ago } from '../lib/format'
import { unitById, propertyById, leaseForTenant, leaseStatus, leaseDaysLeft, tenantBalance, nextDue, chargeStatus, paidFor, outstanding, vendorById } from '../lib/calc'
import { triage, tenantAnswer } from '../lib/ai'
import { PaymentModal } from './manager/Rent'
import { docHref } from './manager/Comms'

const useTenant = () => {
  const s = useManage()
  const t = s.tenants.find((x) => x.id === s.session?.id)
  return { s, t, u: unitById(s, t?.unitId), lease: t && leaseForTenant(s, t.id) }
}
const STEPS = ['Reported', 'Assigned', 'In progress', 'Done']
const stepOf = (w) => (w.status === 'Done' ? 3 : w.status === 'In Progress' ? 2 : w.status === 'Assigned' || (w.status === 'Waiting' && w.vendorId) ? 1 : 0)

export function TenantHome() {
  const { s, t, u, lease } = useTenant()
  const bal = tenantBalance(s, t.id)
  const n = nextDue(s, t.id)
  const open = s.workOrders.filter((w) => w.tenantId === t.id && w.status !== 'Done')
  const p = propertyById(s, u.propertyId)
  const notices = s.announcements.filter((a) => a.target.type === 'all' || (a.target.type === 'property' && a.target.id === p.id) || (a.target.type === 'unit' && a.target.id === u.id)).slice(0, 3)
  const toRate = s.workOrders.find((w) => w.tenantId === t.id && w.status === 'Done' && !w.rating)
  return (
    <>
      <div className="mb-6"><h1 className="text-2xl sm:text-3xl font-semibold">Assalam o Alaikum, {t.name.split(' ')[0]}</h1><p className="text-slate mt-1">{u.label}, {p.name}</p></div>
      <div className="grid gap-4 sm:grid-cols-2 mb-6">
        <div className={clsx('card p-5', bal.overdue && 'border-bad/40')}>
          <p className="text-sm text-slate flex items-center gap-2"><Wallet className="h-4 w-4" />{bal.overdue ? 'Overdue' : 'Next rent'}</p>
          <p className={clsx('num font-display text-3xl font-semibold mt-1', bal.overdue && 'text-bad')}>{pkr(bal.overdue || (n?.id ? outstanding(s, n) : n?.amount) || 0, { compact: false })}</p>
          <p className="text-sm text-slate">{bal.overdue ? 'Please pay as soon as you can.' : n ? `Due ${fmtDate(n.due, { day: 'numeric', month: 'long' })}` : 'No rent due'}</p>
          <Link to="/tenant/rent" className="btn bg-mng text-white hover:bg-mng-dark mt-4 w-full sm:w-auto">Pay rent</Link>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate flex items-center gap-2"><Wrench className="h-4 w-4" />Repairs</p>
          <p className="num font-display text-3xl font-semibold mt-1">{open.length} open</p>
          <p className="text-sm text-slate">{open[0] ? `${open[0].title}: ${open[0].status.toLowerCase()}` : 'Nothing waiting on us'}</p>
          <Link to="/tenant/requests/new" className="btn btn-outline mt-4 w-full sm:w-auto"><PlusCircle className="h-4 w-4" />Report a problem</Link>
        </div>
      </div>
      {toRate && <Link to={`/tenant/requests/${toRate.id}`} className="card p-4 mb-6 flex items-center gap-3 border-brass/40 hover:shadow-lift"><Star className="h-5 w-5 text-brass" /><span className="flex-1">“{toRate.title}” is done. How did it go? <b>Rate the repair</b></span><ChevronRight className="h-5 w-5 text-slate" /></Link>}
      {lease && leaseStatus(lease, s.settings) === 'Expiring' && <Link to="/tenant/lease" className="card p-4 mb-6 flex items-center gap-3 border-brass/40 hover:shadow-lift"><CalendarClock className="h-5 w-5 text-brass-dark" /><span className="flex-1">Your lease ends in {leaseDaysLeft(lease)} days. {lease.renewal?.stage === 'sent' ? <b>A renewal offer is waiting for your answer.</b> : 'See your renewal options.'}</span><ChevronRight className="h-5 w-5 text-slate" /></Link>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Notices" action={<Link to="/tenant/messages" className="text-sm font-semibold hover:underline">All</Link>}>
          {notices.length ? <ul className="space-y-3">{notices.map((a) => <li key={a.id}><p className="font-semibold flex items-center gap-2"><Megaphone className="h-4 w-4 text-mng" />{a.title}</p><p className="text-[15px] text-slate">{a.body}</p><p className="text-xs text-slate mt-0.5">{fmtDate(a.at)}</p></li>)}</ul> : <p className="text-slate">No notices.</p>}
        </Section>
        <Section title="Need help?">
          <p className="text-[15px]">Ask about your rent, repairs, lease or building rules. The assistant answers from your account, and a person takes over when needed.</p>
          <Link to="/tenant/help" className="btn btn-outline mt-3"><LifeBuoy className="h-4 w-4" />Ask a question</Link>
        </Section>
      </div>
    </>
  )
}

export function TenantRent() {
  const { s, t } = useTenant()
  const [pay, setPay] = useState(null)
  const charges = s.charges.filter((c) => c.tenantId === t.id).sort((a, b) => b.due.localeCompare(a.due))
  const open = charges.filter((c) => outstanding(s, c) > 0).sort((a, b) => a.due.localeCompare(b.due))
  const bal = tenantBalance(s, t.id)
  const receipts = s.payments.filter((p) => p.tenantId === t.id).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <Title title="Rent" text={bal.total ? `You owe ${pkr(bal.total, { compact: false })}${bal.overdue ? `, of which ${pkr(bal.overdue, { compact: false })} is overdue` : ''}.` : 'You are fully paid. Thank you!'} />
      {!!open.length && <ul className="space-y-3 mb-6">{open.map((c) => { const st = chargeStatus(s, c); return (
        <li key={c.id} className={clsx('card p-4 flex flex-wrap items-center gap-3', st === 'Overdue' && 'border-bad/40')}>
          <div className="flex-1 min-w-0"><p className="font-semibold">{c.type === 'Rent' ? `${new Date(c.due).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })} rent` : c.type}</p><p className="text-sm text-slate">Due {fmtDate(c.due)}{paidFor(s, c.id) ? `, ${pkr(paidFor(s, c.id), { compact: false })} paid so far` : ''}</p></div>
          <RentStatus status={st} />
          <span className="num font-semibold">{pkr(outstanding(s, c), { compact: false })}</span>
          <button className="btn bg-mng text-white hover:bg-mng-dark w-full sm:w-auto" onClick={() => setPay(c)}>Pay now</button>
        </li>
      ) })}</ul>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Payment history">
          <RTable rows={charges.slice(0, 12)} minWidth={420} columns={[
            { h: 'For', cell: (c) => (c.type === 'Rent' ? new Date(c.due).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : c.type) },
            { h: 'Amount', num: true, cell: (c) => pkr(c.amount, { compact: false }) },
            { h: 'Status', cell: (c) => <RentStatus status={chargeStatus(s, c)} /> },
          ]} />
        </Section>
        <Section title="Receipts">
          {receipts.length ? <ul className="divide-y divide-line">{receipts.map((p) => <li key={p.id}><Link to={`/print/receipt/${p.id}`} target="_blank" className="flex justify-between gap-3 py-2.5 hover:underline"><span className="flex items-center gap-2"><Receipt className="h-4 w-4 text-slate" />{p.receiptNo}, {fmtDate(p.date)}<span className="text-sm text-slate">{p.method}</span></span><span className="num font-semibold">{pkr(p.amount, { compact: false })}</span></Link></li>)}</ul> : <p className="text-slate">No payments yet.</p>}
        </Section>
      </div>
      <PaymentModal charge={pay} onClose={() => setPay(null)} tenantMode />
    </>
  )
}

export function TenantNewRequest() {
  const { s, t, u } = useTenant()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [v, setV] = useState({ title: '', description: sp.get('d') || '', emergency: false, photos: [], preferredTime: 'Any time', answer: '' })
  const [step, setStep] = useState(1)
  const [err, setErr] = useState('')
  const tr = useMemo(() => triage(`${v.title} ${v.description}`, { emergencyToggle: v.emergency }), [v.title, v.description, v.emergency])
  const next = (e) => {
    e.preventDefault()
    if (!v.title.trim() && !v.description.trim()) return setErr('Tell us what the problem is.')
    setErr(''); setStep(2)
  }
  const submit = (e) => {
    e.preventDefault()
    const w = s.createWorkOrder({ unitId: u.id, tenantId: t.id, title: v.title.trim() || v.description.trim().slice(0, 60), description: v.description.trim(), emergency: v.emergency, photos: v.photos, preferredTime: v.preferredTime, answer: v.answer.trim() || null })
    s.toast(w.priority === 'Emergency' ? 'Emergency reported. Staff have been alerted.' : 'Request sent. We will update you here.')
    nav(`/tenant/requests/${w.id}`)
  }
  return (
    <>
      <Title title="Report a problem" text={`${u.label}. We will keep you updated at every step.`} />
      <div className="max-w-2xl">
        {step === 1 ? (
          <form onSubmit={next} noValidate className="card p-5 space-y-4">
            <Field label="What is the problem?" id="tr-t"><input id="tr-t" className="field" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="For example: kitchen tap leaking" /></Field>
            <Field label="Tell us more" id="tr-d" hint="Where is it, when did it start, is it getting worse?"><textarea id="tr-d" rows={4} className="field" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
            <div><p className="label">Photos</p><PhotoPicker photos={v.photos} onChange={(photos) => setV({ ...v, photos })} label="Add photo" /></div>
            <label className={clsx('flex items-start gap-3 rounded-xl border p-3 cursor-pointer', v.emergency ? 'border-bad bg-bad/5' : 'border-line')}>
              <input type="checkbox" className="mt-1 h-4 w-4 accent-[#A3392F]" checked={v.emergency} onChange={(e) => setV({ ...v, emergency: e.target.checked })} />
              <span><span className="font-semibold">This is an emergency</span><span className="block text-sm text-slate">Gas smell, flooding, sparks, no power, or a security risk. Staff are alerted straight away.</span></span>
            </label>
            <Field label="Best time for a visit" id="tr-pt"><StatusMenu id="tr-pt" variant="field" size="md" block label="Best time" value={v.preferredTime} onChange={(x) => setV({ ...v, preferredTime: x })} options={['Any time', 'Weekday mornings', 'Weekday afternoons', 'Weekday evenings', 'Weekends'].map((x) => ({ value: x, label: x }))} /></Field>
            {err && <p className="text-sm text-bad" role="alert">{err}</p>}
            <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Continue</button>
          </form>
        ) : (
          <form onSubmit={submit} className="card p-5 space-y-4">
            {tr.urgency === 'Emergency' && <div className="rounded-xl bg-bad text-white p-4"><p className="font-semibold flex items-center gap-2"><AlertTriangle className="h-5 w-5" />Treated as an emergency</p>{tr.advice && <p className="mt-1 text-[15px]">{tr.advice}</p>}<p className="mt-1 text-sm text-white/85">Emergency line: +92 42 3570 0099. If anyone is in danger call 15.</p></div>}
            <AiBox title="We sorted your request">
              <p className="text-[15px]">Looks like <b>{tr.category.toLowerCase()}</b>, <b>{tr.urgency.toLowerCase()}</b> priority. {tr.reason}</p>
              <p className="mt-1 text-sm text-slate">The manager checks this and can change it.</p>
            </AiBox>
            {tr.question && <Field label={tr.question} id="tr-q" hint="One quick question so the right person comes with the right parts. Optional."><input id="tr-q" className="field" value={v.answer} onChange={(e) => setV({ ...v, answer: e.target.value })} /></Field>}
            <dl className="text-sm grid grid-cols-2 gap-2 rounded-xl bg-mist p-3"><div><dt className="text-slate">Problem</dt><dd>{v.title || v.description.slice(0, 50)}</dd></div><div><dt className="text-slate">Photos</dt><dd>{v.photos.length || 'None'}</dd></div><div><dt className="text-slate">Visit</dt><dd>{v.preferredTime}</dd></div></dl>
            <div className="flex gap-2"><button type="button" className="btn btn-outline" onClick={() => setStep(1)}>Back</button><button className={clsx('btn flex-1 text-white', tr.urgency === 'Emergency' ? 'bg-bad' : 'bg-mng hover:bg-mng-dark')}>Send request</button></div>
          </form>
        )}
      </div>
    </>
  )
}

export function TenantRequests() {
  const { s, t } = useTenant()
  const nav = useNavigate()
  const list = s.workOrders.filter((w) => w.tenantId === t.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <>
      <Title title="My requests" text="Follow each repair from report to done."><Link to="/tenant/requests/new" className="btn bg-mng text-white hover:bg-mng-dark"><PlusCircle className="h-4 w-4" />Report a problem</Link></Title>
      {list.length ? <ul className="space-y-3">{list.map((w) => (
        <li key={w.id}><button onClick={() => nav(`/tenant/requests/${w.id}`)} className="card w-full text-left p-4 hover:shadow-lift">
          <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{w.title}</p><p className="text-sm text-slate">{w.id}, reported {ago(w.createdAt)}</p></div><WoStatus w={w} /></div>
          <Steps w={w} small />
        </button></li>
      ))}</ul> : <Empty icon={Wrench} title="No requests yet" text="When something needs fixing, report it here." action={<Link to="/tenant/requests/new" className="btn btn-primary">Report a problem</Link>} />}
    </>
  )
}

function Steps({ w, small }) {
  const k = stepOf(w)
  return (
    <ol className={clsx('flex items-center gap-1', small ? 'mt-3' : 'mt-1')} aria-label={`Progress: ${STEPS[k]}`}>
      {STEPS.map((x, i) => (
        <li key={x} className="flex-1 min-w-0">
          <div className={clsx('h-1.5 rounded-full', i <= k ? (w.status === 'Done' ? 'bg-ok' : 'bg-mng') : 'bg-line')} />
          <p className={clsx('mt-1 truncate', small ? 'text-[11px]' : 'text-xs', i <= k ? 'text-ink font-semibold' : 'text-slate')}>{x}</p>
        </li>
      ))}
    </ol>
  )
}

export function TenantRequestDetail() {
  const { id } = useParams()
  const { s, t } = useTenant()
  const w = s.workOrders.find((x) => x.id === id && x.tenantId === t.id)
  const [rating, setRating] = useState(0)
  const [note, setNote] = useState('')
  if (!w) return <Empty icon={Wrench} title="Request not found" action={<Link to="/tenant/requests" className="btn btn-primary">My requests</Link>} />
  const v = vendorById(s, w.vendorId)
  const publicTimeline = w.timeline.filter((e) => !/^Note:/.test(e.text) && !/approval|owner|Approved|Declined|limit/i.test(e.text))
  return (
    <>
      <Title title={w.title} text={`${w.id}, reported ${fmtDateTime(w.createdAt)}`} back={{ to: '/tenant/requests', label: 'My requests' }} />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6 min-w-0">
          <Section><Steps w={w} />
            {w.status === 'Waiting' && <p className="mt-3 text-[15px] rounded-lg bg-mist px-3 py-2">Waiting for {w.waitingReason === 'Owner approval' ? 'approval of the repair cost' : (w.waitingReason || 'an update').toLowerCase()}. We will let you know as soon as it moves.</p>}
            {v && w.status !== 'Done' && <p className="mt-3 text-[15px]"><b>{v.name}</b>{w.scheduledAt ? ` will visit ${fmtDateTime(w.scheduledAt)}` : ' will contact you to arrange a visit'}.</p>}
          </Section>
          {w.status === 'Done' && (
            <Section title={w.rating ? 'Your rating' : 'How did it go?'}>
              {w.rating ? <p className="flex items-center gap-1">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={clsx('h-5 w-5', i < w.rating ? 'fill-brass text-brass' : 'text-line')} />)}<span className="ml-2 text-[15px]">{w.ratingNote}</span></p> : (
                <form onSubmit={(e) => { e.preventDefault(); if (!rating) return; s.rateWorkOrder(w.id, rating, note.trim()); s.toast('Thank you for rating the repair.') }} className="space-y-3">
                  <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} of 5`} onClick={() => setRating(n)}><Star className={clsx('h-8 w-8', n <= rating ? 'fill-brass text-brass' : 'text-line')} /></button>)}</div>
                  <label htmlFor="rt-n" className="sr-only">Comment</label>
                  <input id="rt-n" className="field" placeholder="Anything to add? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
                  <button className="btn bg-mng text-white hover:bg-mng-dark" disabled={!rating}>Send rating</button>
                </form>
              )}
            </Section>
          )}
          <Section title="Updates"><Timeline items={publicTimeline} /></Section>
        </div>
        <div className="space-y-6">
          <Section title="Your report">
            <p className="text-[15px]">{w.description || w.title}</p>
            {!!w.photos.length && <ul className="mt-3 flex flex-wrap gap-2">{w.photos.map((p, i) => <li key={i}><img src={p} alt={`Your photo ${i + 1}`} className="h-20 w-24 rounded-lg object-cover" /></li>)}</ul>}
            <p className="mt-3 text-sm text-slate">Best time: {w.preferredTime}</p>
          </Section>
          {!!w.completionPhotos.length && <Section title="After the repair"><ul className="flex flex-wrap gap-2">{w.completionPhotos.map((p, i) => <li key={i}><img src={p} alt={`Completed work ${i + 1}`} className="h-20 w-24 rounded-lg object-cover" /></li>)}</ul></Section>}
          <Link to="/tenant/messages" className="btn btn-outline w-full">Message the manager</Link>
        </div>
      </div>
    </>
  )
}

export function TenantMessages() {
  const { s, t, u } = useTenant()
  const th = s.threads.find((x) => x.kind === 'tenant' && x.personId === t.id)
  const [text, setText] = useState('')
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [th?.messages.length])
  const notices = s.announcements.filter((a) => a.target.type === 'all' || (a.target.type === 'property' && a.target.id === u.propertyId) || (a.target.type === 'unit' && a.target.id === u.id))
  return (
    <>
      <Title title="Messages and notices" />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card flex flex-col overflow-hidden" aria-label="Conversation with your property manager">
          <header className="border-b border-line px-4 py-3"><p className="font-semibold">{s.settings.managerName}</p><p className="text-sm text-slate">Your property manager</p></header>
          <ol className="flex-1 p-4 space-y-3 max-h-[480px] min-h-[260px] overflow-y-auto bg-stone/50">
            {(th?.messages || []).map((m, i) => { const mine = m.from === 'tenant'; return (
              <li key={i} className={clsx('flex', mine ? 'justify-end' : 'justify-start')}><div className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-line', mine ? 'bg-mng text-white rounded-br-md' : 'bg-white border border-line rounded-bl-md')}>
                {m.from === 'ai' && <p className="text-xs font-semibold text-slate mb-0.5 flex items-center gap-1.5">Rent reminder <AiLabel /></p>}{m.text}<p className={clsx('mt-1 text-[11px]', mine ? 'text-white/70' : 'text-slate')}>{fmtDateTime(m.at)}</p>
              </div></li>
            ) })}
            {!th && <li className="text-center text-slate text-sm">No messages yet.</li>}
            <li ref={end} />
          </ol>
          <form className="border-t border-line p-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; s.addMessage('tenant', t.id, { from: 'tenant', text: text.trim(), channel: 'Portal' }); setText('') }}>
            <label htmlFor="tm-in" className="sr-only">Message</label>
            <input id="tm-in" className="field" placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn bg-mng text-white hover:bg-mng-dark" disabled={!text.trim()} aria-label="Send"><Send className="h-4 w-4" /></button>
          </form>
        </section>
        <Section title="Notices">
          <ul className="space-y-4">{notices.map((a) => <li key={a.id}><p className="font-semibold">{a.title}</p><p className="text-[15px]">{a.body}</p><p className="text-xs text-slate">{fmtDate(a.at)}</p></li>)}</ul>
        </Section>
      </div>
    </>
  )
}

export function TenantDocuments() {
  const { s, t, u, lease } = useTenant()
  const docs = s.documents.filter((d) => d.visibleTo?.includes('tenant') && (d.tenantId === t.id || d.unitId === u.id || (d.propertyId === u.propertyId && !d.unitId && !d.tenantId)))
  const receipts = s.payments.filter((p) => p.tenantId === t.id).slice(-3).reverse()
  const items = [
    ...(lease ? [{ id: 'lease', name: 'Your tenancy agreement', href: `/print/lease/${lease.id}`, sub: `${fmtDate(lease.start)} to ${fmtDate(lease.end)}` }] : []),
    ...docs.map((d) => ({ id: d.id, name: d.name.replace(/\.pdf$/, ''), href: docHref(d), sub: d.category })),
    ...receipts.map((p) => ({ id: p.id, name: `Receipt ${p.receiptNo}`, href: `/print/receipt/${p.id}`, sub: `${pkr(p.amount, { compact: false })}, ${fmtDate(p.date)}` })),
  ]
  return (
    <>
      <Title title="My documents" text="Your lease, receipts and building documents." />
      <ul className="card divide-y divide-line">{items.map((d) => <li key={d.id}>{d.href ? <a href={d.href} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 hover:bg-mist/50"><FileText className="h-5 w-5 text-slate" /><span className="flex-1"><span className="block font-medium">{d.name}</span><span className="text-sm text-slate">{d.sub}</span></span><ChevronRight className="h-5 w-5 text-slate" /></a> : <span className="flex items-center gap-3 px-4 py-3"><FileText className="h-5 w-5 text-slate" />{d.name}</span>}</li>)}</ul>
    </>
  )
}

export function TenantLease() {
  const { s, t, u, lease } = useTenant()
  const [notice, setNotice] = useState(false)
  const [nd, setNd] = useState({ date: '', reason: '' })
  if (!lease) return <Empty icon={FileText} title="No active lease" text="Please contact your property manager." />
  const st = leaseStatus(lease, s.settings)
  const r = lease.renewal
  return (
    <>
      <Title title="Lease" text={`${u.label}, ${propertyById(s, u.propertyId).name}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Your lease">
          <dl className="space-y-3 text-[15px]">
            <div className="flex items-center gap-2"><LeaseStatus status={st} /><span>{Math.max(0, leaseDaysLeft(lease))} days left</span></div>
            <div><dt className="text-sm text-slate">Term</dt><dd>{fmtDate(lease.start)} to {fmtDate(lease.end)}</dd></div>
            <div><dt className="text-sm text-slate">Rent</dt><dd className="num">{pkr(lease.rent, { compact: false })} a month</dd></div>
            <div><dt className="text-sm text-slate">Deposit</dt><dd className="num">{pkr(lease.deposit, { compact: false })}</dd></div>
          </dl>
          <a href={`/print/lease/${lease.id}`} target="_blank" rel="noreferrer" className="btn btn-outline mt-4"><FileText className="h-4 w-4" />Open lease</a>
        </Section>
        <Section title="Renewal and moving out">
          {r?.stage === 'sent' ? (
            <div>
              <p className="font-semibold">You have a renewal offer</p>
              <p className="mt-1 text-[15px]">New rent {pkr(r.newRent, { compact: false })} a month from {fmtDate(r.newStart)} to {fmtDate(r.newEnd)}.</p>
              <details className="mt-2"><summary className="cursor-pointer text-sm font-semibold">Read the full notice</summary><p className="mt-2 text-sm whitespace-pre-line">{r.text}</p></details>
              <div className="mt-4 flex gap-2"><button className="btn bg-mng text-white hover:bg-mng-dark flex-1" onClick={() => { s.answerRenewal(lease.id, true); s.toast('Renewal accepted. Your new lease is ready.') }}><CheckCircle2 className="h-4 w-4" />Accept renewal</button><button className="btn btn-outline" onClick={() => { s.answerRenewal(lease.id, false); s.toast('We have told the manager you will not renew.') }}>Decline</button></div>
            </div>
          ) : r?.stage === 'accepted' ? <p className="text-[15px]">You accepted the renewal. Thank you!</p>
            : r?.stage === 'declined' ? <p className="text-[15px]">You declined the renewal. The manager will contact you about moving out.</p>
            : r?.requested ? <p className="text-[15px]">You asked to renew on {fmtDate(r.requested)}. The manager will send you an offer.</p>
            : <><p className="text-[15px]">Want to stay? Ask for a renewal and the manager will send an offer.</p><button className="btn bg-mng text-white hover:bg-mng-dark mt-3" onClick={() => { s.requestRenewal(lease.id); s.toast('Renewal request sent.') }}>Ask to renew</button></>}
          <hr className="my-5 border-line" />
          {lease.moveOut ? <p className="text-[15px]">You gave notice to move out on {fmtDate(lease.moveOut.date)}.</p> : <><p className="text-[15px]">Planning to leave? Give at least one month’s notice.</p><button className="btn btn-outline mt-3" onClick={() => setNotice(true)}>Give notice to move out</button></>}
        </Section>
      </div>
      <Modal open={notice} onClose={() => setNotice(false)} title="Give notice to move out">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!nd.date) return; s.giveNotice(lease.id, new Date(nd.date).toISOString(), nd.reason.trim()); setNotice(false); s.toast('Notice sent to your manager.') }}>
          <Field label="Moving out on" id="gn-d" hint="At least 30 days from today."><input id="gn-d" type="date" className="field" min={new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)} value={nd.date} onChange={(e) => setNd({ ...nd, date: e.target.value })} required /></Field>
          <Field label="Reason (optional)" id="gn-r"><input id="gn-r" className="field" value={nd.reason} onChange={(e) => setNd({ ...nd, reason: e.target.value })} /></Field>
          <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Send notice</button>
        </form>
      </Modal>
    </>
  )
}

const SUGGEST = ['When is my rent due?', 'How much do I owe?', 'When is the plumber coming?', 'Can I keep a cat?', 'Where can guests park?', 'I want to talk to a person']
export function TenantHelp() {
  const { s, t } = useTenant()
  const [chat, setChat] = useState([{ from: 'ai', text: `Hi ${t.name.split(' ')[0]}, I can answer questions about your rent, repairs, lease and building rules. If I am not sure, I pass you to ${s.settings.managerName}.` }])
  const [q, setQ] = useState('')
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [chat.length])
  const ask = (text) => {
    if (!text.trim()) return
    const a = tenantAnswer(s, t.id, text)
    setChat((c) => [...c, { from: 'tenant', text }, { from: 'ai', ...a }])
    if (a.handover) s.addMessage('tenant', t.id, { from: 'tenant', text: `${text}\n\n(Passed on by the tenant assistant)`, channel: 'Portal' })
    setQ('')
  }
  return (
    <>
      <Title title="Ask a question" text="Answers come from your own account and the building rules." />
      <section className="card max-w-2xl flex flex-col overflow-hidden">
        <ol className="p-4 space-y-3 min-h-[320px] max-h-[520px] overflow-y-auto bg-stone/50" aria-live="polite">
          {chat.map((m, i) => (
            <li key={i} className={clsx('flex', m.from === 'tenant' ? 'justify-end' : 'justify-start')}>
              <div className={clsx('max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed', m.from === 'tenant' ? 'bg-mng text-white rounded-br-md' : 'bg-white border border-line rounded-bl-md')}>
                {m.from === 'ai' && <p className="mb-1"><AiLabel>AI assistant</AiLabel></p>}
                {m.text}
                {m.link && <Link to={m.link.to} className="mt-2 flex w-fit items-center gap-1 font-semibold text-mng hover:underline">{m.link.label}<ChevronRight className="h-4 w-4" /></Link>}
                {m.handover && <p className="mt-2 text-sm text-ok font-semibold">Passed to {s.settings.managerName}. <Link to="/tenant/messages" className="underline">Open Messages</Link></p>}
                {m.from === 'ai' && i > 0 && <Feedback />}
              </div>
            </li>
          ))}
          <li ref={end} />
        </ol>
        <div className="border-t border-line p-3">
          <div className="flex gap-1.5 overflow-x-auto pb-2">{SUGGEST.map((x) => <button key={x} className="chip h-8 shrink-0 hover:bg-line" onClick={() => ask(x)}>{x}</button>)}</div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q) }}>
            <label htmlFor="hp-q" className="sr-only">Your question</label>
            <input id="hp-q" className="field" placeholder="Type your question" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn bg-mng text-white hover:bg-mng-dark" disabled={!q.trim()} aria-label="Ask"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      </section>
    </>
  )
}

function Feedback() {
  const [v, setV] = useState(null)
  return (
    <span className="mt-1.5 flex items-center gap-2 text-xs text-slate">
      {v ? 'Thanks for the feedback.' : <>Helpful? <button className="underline" onClick={() => setV('up')}>Yes</button><button className="underline" onClick={() => setV('down')}>No</button></>}
    </span>
  )
}
