import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Users, UserRound, Phone, Mail, MessageSquare, Plus, Check } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Section, RTable, RentStatus, LeaseStatus, WoStatus, Priority, Empty, Badge } from '../../components/kit'
import { Avatar, Field, Modal } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { pkr, fmtDate, fmtDateTime, uid } from '../../lib/format'
import { monthKey } from '../../data/seed'
import {
  unitById, propertyById, tenantById, ownerById, leaseForTenant, leaseStatus, tenantBalance, chargeStatus, paidFor, ownerProperties, ownerMonth, unitStatus,
} from '../../lib/calc'

const MOVE_IN = ['Keys handed over (3 sets)', 'Meter readings recorded', 'Move-in inspection signed', 'House rules received', 'Emergency contact added']
const SCREENING = ['ID checked in person', 'Employer or business confirmed', 'Previous landlord reference', 'Police verification form submitted']

export function Tenants() {
  const s = useManage()
  const nav = useNavigate()
  const [add, setAdd] = useState(false)
  const [q, setQ] = useState('')
  const list = s.tenants.filter((t) => `${t.name} ${t.phone} ${t.email}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <Title title="Tenants" text={`${s.tenants.length} tenants. Open a tenant to see their lease, payments, requests and documents.`}>
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Add tenant</button>
      </Title>
      <input className="field max-w-sm mb-4" placeholder="Search by name, phone or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search tenants" />
      <RTable rows={list} onRow={(t) => nav(`/tenants/${t.id}`)} empty="No tenants match." columns={[
        { h: 'Tenant', cell: (t) => <span className="flex items-center gap-2.5"><Avatar agent={{ name: t.name, tone: '#4F6D74' }} size={30} className="hidden md:inline-grid" />{t.name}</span> },
        { h: 'Unit', cell: (t) => { const u = unitById(s, t.unitId); return u ? `${u.label}, ${propertyById(s, u.propertyId).name}` : 'No unit yet' } },
        { h: 'Lease', cell: (t) => { const l = leaseForTenant(s, t.id); return l ? <LeaseStatus status={leaseStatus(l, s.settings)} /> : <Badge>None</Badge> } },
        { h: 'Balance', num: true, cell: (t) => { const b = tenantBalance(s, t.id); return b.overdue ? <span className="text-bad font-semibold">{pkr(b.overdue, { compact: false })} overdue</span> : 'Paid up' } },
        { h: 'Phone', cell: (t) => t.phone, hideMobile: true },
      ]} />
      <AddTenant open={add} onClose={() => setAdd(false)} />
    </>
  )
}

function AddTenant({ open, onClose }) {
  const s = useManage()
  const nav = useNavigate()
  const vacant = s.units.filter((u) => unitStatus(s, u.id) === 'Vacant')
  const [v, setV] = useState({ name: '', phone: '', email: '', unitId: vacant[0]?.id || '', emName: '', emPhone: '', emRel: '' })
  const [err, setErr] = useState({})
  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!v.name.trim()) er.name = 'Enter the tenant’s full name.'
    if (!/^\+?[\d\s-]{10,16}$/.test(v.phone.trim())) er.phone = 'Enter a phone number, for example +92 300 1234567.'
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) er.email = 'This email looks incomplete.'
    setErr(er)
    if (Object.keys(er).length) return
    const id = uid('t')
    s.addTenant({ id, name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim(), unitId: v.unitId, channel: 'WhatsApp', household: [], emergency: { name: v.emName, relation: v.emRel, phone: v.emPhone } })
    onClose()
    s.toast(`${v.name} added. Next, create their lease.`)
    nav(`/leases?new=1&tenant=${id}&unit=${v.unitId}`)
  }
  return (
    <Modal open={open} onClose={onClose} title="Add a tenant">
      <form onSubmit={submit} noValidate className="space-y-3.5">
        <Field label="Full name" id="at-name" error={err.name}><input id="at-name" className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Phone" id="at-phone" error={err.phone}><input id="at-phone" className="field" inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
          <Field label="Email (optional)" id="at-email" error={err.email}><input id="at-email" className="field" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></Field>
        </div>
        <Field label="Moving into" id="at-unit" hint={vacant.length ? 'Only vacant units are listed.' : 'There are no vacant units right now.'}>
          <StatusMenu id="at-unit" variant="field" size="md" block label="Unit" value={v.unitId} onChange={(x) => setV({ ...v, unitId: x })} options={vacant.map((u) => ({ value: u.id, label: `${u.label}, ${propertyById(s, u.propertyId).name}`, hint: `${u.type}, ${pkr(u.rent, { compact: false })} a month` }))} />
        </Field>
        <fieldset className="grid gap-3.5 sm:grid-cols-3">
          <legend className="label">Emergency contact</legend>
          <input aria-label="Emergency contact name" className="field" placeholder="Name" value={v.emName} onChange={(e) => setV({ ...v, emName: e.target.value })} />
          <input aria-label="Relation" className="field" placeholder="Relation" value={v.emRel} onChange={(e) => setV({ ...v, emRel: e.target.value })} />
          <input aria-label="Emergency contact phone" className="field" placeholder="Phone" value={v.emPhone} onChange={(e) => setV({ ...v, emPhone: e.target.value })} />
        </fieldset>
        <button className="btn w-full bg-mng text-white hover:bg-mng-dark" disabled={!vacant.length}>Add tenant and create lease</button>
      </form>
    </Modal>
  )
}

export function TenantDetail() {
  const { id } = useParams()
  const s = useManage()
  const t = tenantById(s, id)
  if (!t) return <Empty icon={Users} title="Tenant not found" action={<Link to="/tenants" className="btn btn-primary">All tenants</Link>} />
  const u = unitById(s, t.unitId)
  const p = u && propertyById(s, u.propertyId)
  const lease = leaseForTenant(s, t.id)
  const bal = tenantBalance(s, t.id)
  const charges = s.charges.filter((c) => c.tenantId === t.id).sort((a, b) => b.due.localeCompare(a.due))
  const wos = s.workOrders.filter((w) => w.tenantId === t.id)
  const docs = s.documents.filter((d) => d.tenantId === t.id || (d.unitId && d.unitId === t.unitId))
  const thread = s.threads.find((x) => x.kind === 'tenant' && x.personId === t.id)
  const check = s.tenantChecklists[t.id] || {}
  return (
    <>
      <Title title={t.name} text={u ? `${u.label}, ${p.name}` : 'No unit'} back={{ to: '/tenants', label: 'Tenants' }}>
        <a href={`tel:${t.phone.replace(/\s/g, '')}`} className="btn btn-outline btn-sm"><Phone className="h-4 w-4" />Call</a>
        <Link to={`/messages?tenant=${t.id}`} className="btn btn-outline btn-sm"><MessageSquare className="h-4 w-4" />Message</Link>
      </Title>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6 min-w-0">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-4"><p className="text-sm text-slate">Overdue</p><p className={clsx('num font-display text-2xl font-semibold', bal.overdue && 'text-bad')}>{pkr(bal.overdue, { compact: false })}</p></div>
            <div className="card p-4"><p className="text-sm text-slate">Coming up</p><p className="num font-display text-2xl font-semibold">{pkr(bal.upcoming, { compact: false })}</p></div>
            <div className="card p-4"><p className="text-sm text-slate">Lease</p>{lease ? <p className="mt-1 flex items-center gap-2"><LeaseStatus status={leaseStatus(lease, s.settings)} /><span className="text-sm">to {fmtDate(lease.end)}</span></p> : <p>None</p>}</div>
          </div>
          <Section title="Payments">
            <RTable rows={charges.slice(0, 10)} minWidth={560} empty="No rent charges yet." columns={[
              { h: 'For', cell: (c) => `${new Date(c.due).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}${c.type !== 'Rent' ? `, ${c.type.toLowerCase()}` : ''}` },
              { h: 'Due', cell: (c) => fmtDate(c.due) },
              { h: 'Amount', num: true, cell: (c) => pkr(c.amount, { compact: false }) },
              { h: 'Paid', num: true, cell: (c) => pkr(paidFor(s, c.id), { compact: false }) },
              { h: 'Status', cell: (c) => <RentStatus status={chargeStatus(s, c)} /> },
            ]} />
            <Link to={`/rent?tenant=${t.id}`} className="mt-3 inline-block text-sm font-semibold hover:underline">Record a payment or send a reminder</Link>
          </Section>
          <Section title="Maintenance requests">
            {wos.length ? <ul className="divide-y divide-line">{wos.map((w) => <li key={w.id}><Link to={`/work-orders/${w.id}`} className="flex flex-wrap items-center gap-2 py-2.5 hover:bg-mist/50 -mx-2 px-2 rounded-lg"><Priority p={w.priority} /><span className="flex-1">{w.title}</span><WoStatus w={w} /></Link></li>)}</ul> : <p className="text-slate">No requests.</p>}
          </Section>
          <Section title="Recent messages" action={<Link to={`/messages?tenant=${t.id}`} className="text-sm font-semibold hover:underline">Open conversation</Link>}>
            {thread ? <ul className="space-y-2">{thread.messages.slice(-4).map((m, i) => <li key={i} className="text-[15px]"><span className="font-semibold">{m.from === 'tenant' ? t.name.split(' ')[0] : m.from === 'ai' ? 'AI reminder' : 'You'}:</span> {m.text.length > 160 ? m.text.slice(0, 157) + '…' : m.text} <span className="text-xs text-slate">{fmtDateTime(m.at)}</span></li>)}</ul> : <p className="text-slate">No messages yet.</p>}
          </Section>
        </div>
        <div className="space-y-6">
          <Section title="Contact and household">
            <dl className="space-y-3 text-[15px]">
              {t.contact && <div><dt className="text-sm text-slate">Contact person</dt><dd>{t.contact}</dd></div>}
              <div><dt className="text-sm text-slate">Phone</dt><dd className="num">{t.phone}</dd></div>
              <div><dt className="text-sm text-slate">Email</dt><dd>{t.email || '—'}</dd></div>
              <div><dt className="text-sm text-slate">Prefers</dt><dd>{t.channel}</dd></div>
              <div><dt className="text-sm text-slate">Household</dt><dd>{t.household?.length ? t.household.map((h) => `${h.name} (${h.relation.toLowerCase()})`).join(', ') : 'Lives alone'}</dd></div>
              <div><dt className="text-sm text-slate">Emergency contact</dt><dd>{t.emergency?.name ? `${t.emergency.name}, ${t.emergency.relation?.toLowerCase()}, ${t.emergency.phone}` : 'Not added'}</dd></div>
            </dl>
          </Section>
          <Section title="Move-in checklist">
            <Checklist items={MOVE_IN} state={check} onToggle={(i) => s.toggleChecklist(t.id, i)} />
          </Section>
          <Section title="Screening checklist (optional)">
            <Checklist items={SCREENING} state={check} onToggle={(i) => s.toggleChecklist(t.id, i)} />
          </Section>
          <Section title="Documents">
            <ul className="space-y-1.5 text-[15px]">
              {lease && <li><Link to={`/print/lease/${lease.id}`} target="_blank" className="hover:underline">Lease agreement, {fmtDate(lease.start)}</Link></li>}
              {docs.map((d) => <li key={d.id}>{d.name}</li>)}
              {!lease && !docs.length && <li className="text-slate">No documents.</li>}
            </ul>
          </Section>
        </div>
      </div>
    </>
  )
}

const Checklist = ({ items, state, onToggle }) => (
  <ul className="space-y-1">
    {items.map((i) => (
      <li key={i}><label className="flex items-center gap-2.5 py-1 cursor-pointer text-[15px]">
        <input type="checkbox" className="h-4 w-4 accent-[#2E6F8E]" checked={!!state[i]} onChange={() => onToggle(i)} />
        <span className={clsx(state[i] && 'text-slate')}>{i}</span>
      </label></li>
    ))}
  </ul>
)

export function Owners() {
  const s = useManage()
  const nav = useNavigate()
  const month = monthKey(new Date())
  return (
    <>
      <Title title="Owners" text="Each owner sees only their own properties in the owner portal." />
      <RTable rows={s.owners} onRow={(o) => nav(`/owners/${o.id}`)} columns={[
        { h: 'Owner', cell: (o) => <span className="flex items-center gap-2.5"><Avatar agent={o} size={30} className="hidden md:inline-grid" />{o.name}</span> },
        { h: 'Properties', cell: (o) => ownerProperties(s, o.id).map((p) => `${p.name}${p.owners.length > 1 ? ` (${p.owners.find((x) => x.ownerId === o.id).share}%)` : ''}`).join(', ') },
        { h: 'Fee', cell: (o) => `${o.feePct}% of rent collected` },
        { h: 'Net this month', num: true, cell: (o) => pkr(Math.round(ownerMonth(s, o.id, month).net), { compact: false }) },
        { h: 'Approval limit', num: true, cell: (o) => pkr(o.approvalLimit, { compact: false }), hideMobile: true },
      ]} />
    </>
  )
}

export function OwnerDetail() {
  const { id } = useParams()
  const s = useManage()
  const o = ownerById(s, id)
  if (!o) return <Empty icon={UserRound} title="Owner not found" action={<Link to="/owners" className="btn btn-primary">All owners</Link>} />
  const month = monthKey(new Date())
  const m = ownerMonth(s, o.id, month)
  const thread = s.threads.find((x) => x.kind === 'owner' && x.personId === o.id)
  return (
    <>
      <Title title={o.name} text={`${o.city}. Client since ${fmtDate(o.agreementStart, { month: 'long', year: 'numeric' })}.`} back={{ to: '/owners', label: 'Owners' }}>
        <a href={`tel:${o.phone.replace(/\s/g, '')}`} className="btn btn-outline btn-sm"><Phone className="h-4 w-4" />Call</a>
        <a href={`mailto:${o.email}`} className="btn btn-outline btn-sm"><Mail className="h-4 w-4" />Email</a>
        <Link to={`/print/statement/${o.id}/${month}`} target="_blank" className="btn btn-outline btn-sm">This month’s statement</Link>
      </Title>
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        {[['Collected', m.collected], ['Expenses', m.expenses], ['Management fee', m.fee], ['Net to owner', m.net]].map(([k, v]) => <div key={k} className="card p-4"><p className="text-sm text-slate">{k} this month</p><p className="num font-display text-2xl font-semibold">{pkr(Math.round(v))}</p></div>)}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Section title="Properties and ownership">
          <RTable rows={m.rows} rowKey={(r) => r.property.id} minWidth={560} columns={[
            { h: 'Property', cell: (r) => <Link to={`/properties/${r.property.id}`} className="hover:underline">{r.property.name}</Link> },
            { h: 'Share', num: true, cell: (r) => `${Math.round(r.share * 100)}%` },
            { h: 'Collected', num: true, cell: (r) => pkr(Math.round(r.collected), { compact: false }) },
            { h: 'Expenses', num: true, cell: (r) => pkr(Math.round(r.expenses), { compact: false }) },
            { h: 'Net', num: true, cell: (r) => pkr(Math.round(r.net), { compact: false }) },
          ]} />
        </Section>
        <div className="space-y-6">
          <Section title="Agreement">
            <dl className="space-y-3 text-[15px]">
              <div><dt className="text-sm text-slate">Management fee rule</dt><dd>{o.feePct}% of rent collected each month</dd></div>
              <div><dt className="text-sm text-slate">Repair approval limit</dt><dd className="num">Repairs above {pkr(o.approvalLimit, { compact: false })} need the owner’s approval</dd></div>
              <div><dt className="text-sm text-slate">Payout account</dt><dd>{o.bank} <span className="text-xs text-slate">(placeholder)</span></dd></div>
              <div><dt className="text-sm text-slate">Prefers</dt><dd>{o.channel}</dd></div>
              <div><dt className="text-sm text-slate">Agreement</dt><dd><Link to={`/print/agreement/${o.id}`} target="_blank" className="hover:underline">Management agreement, {fmtDate(o.agreementStart)}</Link></dd></div>
            </dl>
          </Section>
          <Section title="Communication" action={<Link to={`/messages?owner=${o.id}`} className="text-sm font-semibold hover:underline">Open conversation</Link>}>
            {thread ? <ul className="space-y-2">{thread.messages.slice(-4).map((x, i) => <li key={i} className="text-[15px]"><span className="font-semibold">{x.from === 'owner' ? o.name.split(' ')[0] : 'You'}:</span> {x.text} <span className="text-xs text-slate">{fmtDateTime(x.at)}</span></li>)}</ul> : <p className="text-slate">No messages yet.</p>}
          </Section>
        </div>
      </div>
    </>
  )
}
