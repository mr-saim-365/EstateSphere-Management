import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, useDraggable, useDroppable } from '@dnd-kit/core'
import { Plus, Clock, AlertTriangle, CalendarClock, Wrench, Sparkles, Send, CheckCircle2, Image as ImageIcon, Star, Repeat, Play } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Section, RTable, Priority, WoStatus, Badge, Timeline, AiBox, PhotoPicker, Empty, useTick } from '../../components/kit'
import { Field, Modal } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { pkr, fmtDate, fmtDateTime } from '../../lib/format'
import { WO_COLUMNS, PRIORITIES, CATEGORIES, SLA_HOURS, waitingHours, isOverdue, fmtWait, unitById, propertyById, tenantById, vendorById, woOwners, unitStatus } from '../../lib/calc'
import { triage, suggestVendor } from '../../lib/ai'

const WAIT_REASONS = ['Parts', 'Tenant access', 'Owner approval', 'Vendor quote']

function Card({ w, s, dragging }) {
  const u = unitById(s, w.unitId)
  const h = waitingHours(w)
  const over = isOverdue(w)
  const v = vendorById(s, w.vendorId)
  return (
    <div className={clsx('rounded-xl border bg-white p-3 text-left shadow-sm', over ? 'border-bad/50' : 'border-line', w.priority === 'Emergency' && w.status !== 'Done' && 'ring-2 ring-bad/60', dragging && 'shadow-lift rotate-1')}>
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate">{w.id}</span><Priority p={w.priority} /></div>
      <p className="mt-1.5 font-semibold leading-snug">{w.title}</p>
      <p className="text-sm text-slate">{u.label}, {propertyById(s, u.propertyId).name}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        {w.status !== 'Done' && <span className={clsx('inline-flex items-center gap-1 rounded-md px-1.5 h-6 font-semibold', over ? 'bg-bad/10 text-bad' : 'bg-mist text-slate')}><Clock className="h-3.5 w-3.5" />{fmtWait(h)}{over ? ` (target ${SLA_HOURS[w.priority]} h)` : ''}</span>}
        {w.waitingReason && <Badge tone={w.waitingReason === 'Owner approval' ? 'amber' : 'grey'}>{w.waitingReason}</Badge>}
        {w.approval?.status === 'pending' && w.waitingReason !== 'Owner approval' && <Badge tone="amber">Owner approval</Badge>}
        {w.vendorStatus === 'Completed' && w.status !== 'Done' && <Badge tone="green">Ready to close</Badge>}
        {v && <span className="text-slate truncate max-w-[140px]">{v.name}</span>}
      </div>
    </div>
  )
}

function DraggableCard({ w, s, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: w.id })
  return (
    <li ref={setNodeRef} style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 20, position: 'relative' } : undefined}
      {...listeners} {...attributes} aria-roledescription="Draggable work order" aria-label={`${w.id} ${w.title}. Press space to pick up, arrows to move, space to drop. Press Enter to open.`}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(w.id); listeners?.onKeyDown?.(e) }}
      onClick={() => !isDragging && onOpen(w.id)} className="cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-mng rounded-xl touch-none">
      <Card w={w} s={s} dragging={isDragging} />
    </li>
  )
}

function Column({ status, items, s, onOpen }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  return (
    <section ref={setNodeRef} className={clsx('rounded-2xl bg-mist/60 p-2.5 min-h-[200px] w-[82vw] sm:w-[290px] shrink-0 snap-start lg:w-auto', isOver && 'ring-2 ring-mng bg-mng-light/60')} aria-label={`${status}, ${items.length}`}>
      <h2 className="px-1.5 pb-2 flex items-center justify-between font-sans text-[15px] font-semibold tracking-normal">{status}<span className="text-slate font-normal">{items.length}</span></h2>
      <ul className="space-y-2">{items.map((w) => <DraggableCard key={w.id} w={w} s={s} onOpen={onOpen} />)}</ul>
    </section>
  )
}

export default function WorkOrders() {
  const s = useManage()
  useTick(30000)
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const tab = sp.get('tab') || 'board'
  const [prio, setPrio] = useState('')
  const [prop, setProp] = useState('')
  const [waitFor, setWaitFor] = useState(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))
  const list = s.workOrders.filter((w) => (!prio || w.priority === prio) && (!prop || unitById(s, w.unitId).propertyId === prop))
  const recentDone = (w) => w.status !== 'Done' || Date.now() - new Date(w.closedAt) < 21 * 864e5
  const open = (id) => nav(`/work-orders/${id}`)
  const onDragEnd = ({ active, over }) => {
    if (!over) return
    const w = s.workOrders.find((x) => x.id === active.id)
    const to = over.id
    if (w.status === to) return
    if (to === 'Waiting') return setWaitFor(w.id)
    if (to === 'Done') { if (!w.vendorId) return s.toast('Assign a vendor before closing this work order.', 'warn'); return nav(`/work-orders/${w.id}?close=1`) }
    if (to === 'Assigned' && !w.vendorId) return nav(`/work-orders/${w.id}?assign=1`)
    s.setWoStatus(w.id, to, { waitingReason: null })
  }
  const overdueN = list.filter(isOverdue).length
  return (
    <>
      <Title title="Work orders" text={`${list.filter((w) => w.status !== 'Done').length} open${overdueN ? `, ${overdueN} past their response target` : ''}. Drag a card to change its stage.`}>
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setSp({ tab, new: '1' })}><Plus className="h-4 w-4" />New work order</button>
      </Title>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-[10px] border border-line bg-white p-1" role="tablist">
          {[['board', 'Board'], ['list', 'List'], ['preventive', 'Preventive']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setSp({ tab: k })} className={clsx('px-3 h-8 rounded-md text-sm font-medium', tab === k ? 'bg-mng text-white' : 'hover:bg-mist')}>{l}</button>)}
        </div>
        {tab !== 'preventive' && <>
          <StatusMenu variant="field" prefix="Priority" label="Priority" value={prio} onChange={setPrio} options={[{ value: '', label: 'All' }, ...PRIORITIES.map((p) => ({ value: p, label: p, count: s.workOrders.filter((w) => w.priority === p && w.status !== 'Done').length }))]} />
          <StatusMenu variant="field" prefix="Property" label="Property" value={prop} onChange={setProp} options={[{ value: '', label: 'All' }, ...s.properties.map((p) => ({ value: p.id, label: p.name }))]} />
        </>}
      </div>
      {tab === 'board' && (
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex lg:grid lg:grid-cols-5 gap-3 overflow-x-auto snap-x pb-4">
            {WO_COLUMNS.map((c) => <Column key={c} status={c} s={s} onOpen={open} items={list.filter((w) => w.status === c && recentDone(w)).sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority) || a.createdAt.localeCompare(b.createdAt))} />)}
          </div>
        </DndContext>
      )}
      {tab === 'list' && (
        <RTable rows={[...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))} onRow={(w) => open(w.id)} columns={[
          { h: 'Work order', cell: (w) => <span><span className="block text-xs text-slate font-semibold">{w.id}</span>{w.title}</span> },
          { h: 'Unit', cell: (w) => { const u = unitById(s, w.unitId); return `${u.label}, ${propertyById(s, u.propertyId).name}` } },
          { h: 'Priority', cell: (w) => <Priority p={w.priority} /> },
          { h: 'Status', cell: (w) => <WoStatus w={w} /> },
          { h: 'Waiting', cell: (w) => w.status === 'Done' ? `Closed ${fmtDate(w.closedAt)}` : <span className={clsx(isOverdue(w) && 'text-bad font-semibold')}>{fmtWait(waitingHours(w))}</span> },
          { h: 'Vendor', cell: (w) => vendorById(s, w.vendorId)?.name || '—', hideMobile: true },
          { h: 'Cost', num: true, cell: (w) => (w.finalCost || w.estimate ? pkr(w.finalCost || w.estimate, { compact: false }) : '—') },
        ]} />
      )}
      {tab === 'preventive' && <Preventive />}
      <Modal open={!!waitFor} onClose={() => setWaitFor(null)} title="What is it waiting for?">
        <div className="grid gap-2">{WAIT_REASONS.filter((r) => r !== 'Owner approval').map((r) => <button key={r} className="btn btn-outline justify-start" onClick={() => { s.setWoStatus(waitFor, 'Waiting', { waitingReason: r }); setWaitFor(null) }}>{r}</button>)}</div>
        <p className="mt-3 text-sm text-slate">For owner approval, open the work order and use “Ask owner to approve”.</p>
      </Modal>
      <NewWorkOrder open={sp.get('new') === '1' || !!sp.get('new')} unitPreset={sp.get('new') !== '1' ? sp.get('new') : ''} onClose={() => setSp({ tab })} />
    </>
  )
}

function Preventive() {
  const s = useManage()
  const due = s.preventive.filter((p) => new Date(p.next) <= new Date(Date.now() + 7 * 864e5)).length
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 card p-4">
        <p className="text-[15px]"><Repeat className="inline h-4 w-4 mr-1.5 text-mng" />Planned jobs create a work order automatically 7 days before they are due and assign the usual vendor.</p>
        <button className="btn btn-sm bg-mng text-white hover:bg-mng-dark" disabled={!due} onClick={() => { const n = s.runPreventive(); s.toast(`${n} planned work order${n > 1 ? 's' : ''} created.`) }}><Play className="h-4 w-4" />Create due jobs now ({due})</button>
      </div>
      <RTable rows={s.preventive} columns={[
        { h: 'Job', cell: (p) => p.title },
        { h: 'Property', cell: (p) => propertyById(s, p.propertyId).name },
        { h: 'Every', cell: (p) => `${p.everyMonths} months` },
        { h: 'Next due', cell: (p) => { const d = (new Date(p.next) - Date.now()) / 864e5; return <span className={clsx(d < 0 && 'text-bad font-semibold', d >= 0 && d <= 7 && 'text-brass-dark font-semibold')}>{fmtDate(p.next)}{d < 0 ? ', overdue' : d <= 7 ? ', this week' : ''}</span> } },
        { h: 'Vendor', cell: (p) => vendorById(s, p.vendorId)?.name },
      ]} />
    </>
  )
}

function NewWorkOrder({ open, onClose, unitPreset }) {
  const s = useManage()
  const nav = useNavigate()
  const [v, setV] = useState({ unitId: '', title: '', description: '', category: '', priority: '', photos: [] })
  const [err, setErr] = useState({})
  useMemo(() => { if (open) setV({ unitId: unitPreset || s.units[0].id, title: '', description: '', category: '', priority: '', photos: [] }) }, [open]) // eslint-disable-line
  const tr = v.title || v.description ? triage(`${v.title} ${v.description}`) : null
  const submit = (e) => {
    e.preventDefault()
    if (!v.title.trim()) return setErr({ title: 'Describe the problem in a few words.' })
    const t = unitStatus(s, v.unitId) === 'Occupied' ? s.leases.find((l) => l.unitId === v.unitId && !['Renewed', 'Ended'].includes(l.status))?.tenantId : null
    const pr = v.priority || tr.urgency
    const w = s.createWorkOrder({ unitId: v.unitId, tenantId: t, title: v.title.trim(), description: v.description.trim(), category: v.category || tr.category, emergency: pr === 'Emergency', photos: v.photos, triage: { ...tr, category: v.category || tr.category, urgency: pr } })
    onClose()
    nav(`/work-orders/${w.id}`)
  }
  return (
    <Modal open={open} onClose={onClose} title="New work order">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Unit" id="nw-u"><StatusMenu id="nw-u" variant="field" size="md" block label="Unit" value={v.unitId} onChange={(x) => setV({ ...v, unitId: x })} options={s.units.map((u) => ({ value: u.id, label: `${u.label}, ${propertyById(s, u.propertyId).name}` }))} /></Field>
        <Field label="What needs doing?" id="nw-t" error={err.title}><input id="nw-t" className="field" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="For example: geyser not heating water" /></Field>
        <Field label="Details (optional)" id="nw-d"><textarea id="nw-d" rows={3} className="field" value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} /></Field>
        {tr && <AiBox title="Triage suggestion"><p className="text-sm">{tr.category}, {tr.urgency.toLowerCase()} priority. {tr.reason}</p></AiBox>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" id="nw-c"><StatusMenu id="nw-c" variant="field" size="md" block label="Category" value={v.category} onChange={(x) => setV({ ...v, category: x })} options={[{ value: '', label: tr ? `Suggested: ${tr.category}` : 'Suggested' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} /></Field>
          <Field label="Priority" id="nw-p"><StatusMenu id="nw-p" variant="field" size="md" block label="Priority" value={v.priority} onChange={(x) => setV({ ...v, priority: x })} options={[{ value: '', label: tr ? `Suggested: ${tr.urgency}` : 'Suggested' }, ...PRIORITIES.map((p) => ({ value: p, label: p, hint: `Respond within ${SLA_HOURS[p]} h` }))]} /></Field>
        </div>
        <PhotoPicker photos={v.photos} onChange={(photos) => setV({ ...v, photos })} />
        <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Create work order</button>
      </form>
    </Modal>
  )
}

export function WorkOrderDetail() {
  const { id } = useParams()
  const s = useManage()
  useTick(30000)
  const [sp, setSp] = useSearchParams()
  const w = s.workOrders.find((x) => x.id === id)
  const [note, setNote] = useState('')
  const [lightbox, setLightbox] = useState(null)
  if (!w) return <Empty icon={Wrench} title="Work order not found" action={<Link to="/work-orders" className="btn btn-primary">All work orders</Link>} />
  const u = unitById(s, w.unitId)
  const p = propertyById(s, u.propertyId)
  const t = tenantById(s, w.tenantId)
  const v = vendorById(s, w.vendorId)
  const owners = woOwners(s, w)
  const limit = Math.min(...owners.map((o) => o.approvalLimit))
  const needsApproval = w.estimate > limit && w.approval?.status !== 'approved'
  const over = isOverdue(w)
  const sug = suggestVendor(s, w.category, w.unitId, w.priority === 'Emergency')
  return (
    <>
      <Title title={w.title} text={`${w.id}. ${u.label}, ${p.name}`} back={{ to: '/work-orders', label: 'Work orders' }}>
        {w.status !== 'Done' && <StatusMenu label="Priority" value={w.priority} onChange={(x) => s.updateWo(w.id, { priority: x }, `Priority changed to ${x}`)} options={PRIORITIES.map((x) => ({ value: x, label: x, hint: `Respond within ${SLA_HOURS[x]} h`, pill: { Emergency: 'bg-bad text-white', High: 'bg-bad/10 text-bad', Medium: 'bg-brass/15 text-brass-dark', Low: 'bg-mist text-slate' }[x] }))} />}
        {w.status !== 'Done' && <StatusMenu label="Stage" value={w.status} onChange={(x) => { if (x === 'Done') return setSp({ close: '1' }); if (x === 'Waiting') return s.setWoStatus(w.id, 'Waiting', { waitingReason: 'Parts' }); s.setWoStatus(w.id, x, { waitingReason: null }) }} options={WO_COLUMNS.map((x) => ({ value: x, label: x, disabled: (x === 'Assigned' || x === 'Done') && !w.vendorId }))} />}
      </Title>
      {w.priority === 'Emergency' && w.status !== 'Done' && <div className="mb-5 rounded-xl bg-bad text-white px-4 py-3 flex items-center gap-2 font-semibold"><AlertTriangle className="h-5 w-5" />Emergency. Target response {SLA_HOURS.Emergency} hours. Waiting {fmtWait(waitingHours(w))}.</div>}
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6 min-w-0">
          <Section title="Request">
            <p className="text-[15px] leading-relaxed">{w.description || 'No details given.'}</p>
            <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div><dt className="text-slate">Reported by</dt><dd>{t ? <Link to={`/tenants/${t.id}`} className="hover:underline">{t.name}</Link> : 'Property manager'}</dd></div>
              <div><dt className="text-slate">Category</dt><dd>{w.category}</dd></div>
              <div><dt className="text-slate">Best time</dt><dd>{w.preferredTime}</dd></div>
              <div><dt className="text-slate">{w.status === 'Done' ? 'Took' : 'Waiting'}</dt><dd className={clsx(over && 'text-bad font-semibold')}>{fmtWait(waitingHours(w))}{over ? `, target ${SLA_HOURS[w.priority]} h` : ''}</dd></div>
            </dl>
            {!!w.photos.length && <ul className="mt-4 flex flex-wrap gap-2">{w.photos.map((ph, i) => <li key={i}><button onClick={() => setLightbox(ph)} aria-label={`Open photo ${i + 1}`}><img src={ph} alt="" className="h-24 w-32 rounded-lg object-cover" /></button></li>)}</ul>}
          </Section>
          {w.triage && (
            <AiBox title="Maintenance triage">
              <p className="text-[15px]">Category <b>{w.triage.category}</b>, urgency <b>{w.triage.urgency}</b>. {w.triage.reason}</p>
              {w.triage.answer && <p className="mt-1 text-sm text-slate">Follow-up: “{w.triage.question}” Tenant answered: “{w.triage.answer}”</p>}
              <p className="mt-1 text-sm text-slate">You can change the category or priority at any time.</p>
            </AiBox>
          )}
          {!!w.completionPhotos.length && <Section title="Completion photos"><ul className="flex flex-wrap gap-2">{w.completionPhotos.map((ph, i) => <li key={i}><button onClick={() => setLightbox(ph)} aria-label={`Open completion photo ${i + 1}`}><img src={ph} alt="" className="h-24 w-32 rounded-lg object-cover" /></button></li>)}</ul></Section>}
          <Section title="History">
            <Timeline items={w.timeline} />
            {w.status !== 'Done' && <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; s.addWoNote(w.id, note.trim()); setNote('') }}>
              <label htmlFor="wo-note" className="sr-only">Add a note</label>
              <input id="wo-note" className="field" placeholder="Add an internal note" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn btn-outline">Add</button>
            </form>}
          </Section>
        </div>
        <div className="space-y-6">
          <AssignBox w={w} sug={sug} openInitially={sp.get('assign') === '1'} />
          <Section title="Cost and approval">
            <dl className="space-y-2 text-[15px]">
              <div className="flex justify-between"><dt className="text-slate">Estimate</dt><dd className="num">{w.estimate ? pkr(w.estimate, { compact: false }) : '—'}</dd></div>
              {w.finalCost != null && <div className="flex justify-between"><dt className="text-slate">Final cost</dt><dd className="num font-semibold">{pkr(w.finalCost, { compact: false })}</dd></div>}
              <div className="flex justify-between"><dt className="text-slate">Owner’s limit</dt><dd className="num">{pkr(limit, { compact: false })}</dd></div>
            </dl>
            {w.approval && <div className={clsx('mt-3 rounded-lg px-3 py-2 text-sm', { pending: 'bg-brass/10', approved: 'bg-ok/10', declined: 'bg-bad/10' }[w.approval.status])}>
              {w.approval.status === 'pending' && `Waiting for ${owners.map((o) => o.name).join(' and ')} since ${fmtDate(w.approval.requestedAt)}.`}
              {w.approval.status === 'approved' && `Approved by ${w.approval.by} on ${fmtDate(w.approval.decidedAt)}.`}
              {w.approval.status === 'declined' && `Declined by ${w.approval.by}${w.approval.note ? `: “${w.approval.note}”` : ''}.`}
              {w.approval.quote && <p className="mt-1 text-slate">{w.approval.quote}</p>}
            </div>}
            {needsApproval && w.approval?.status !== 'pending' && w.status !== 'Done' && (
              <button className="btn btn-outline w-full mt-3" onClick={() => { s.requestApproval(w.id, `Estimate from ${v?.name || 'vendor'}: ${pkr(w.estimate, { compact: false })}.`); s.toast(`Sent to ${owners.map((o) => o.name).join(' and ')} for approval.`) }}><Send className="h-4 w-4" />Ask owner to approve</button>
            )}
            {w.estimate > limit && !w.approval && <p className="mt-2 text-sm text-brass-dark">This estimate is above the owner’s limit, so it needs their approval before work starts.</p>}
          </Section>
          {w.status !== 'Done' && w.vendorId && <CloseBox w={w} openInitially={sp.get('close') === '1'} onDone={() => setSp({})} />}
          {w.status === 'Done' && <Section title="Closed"><p className="text-[15px]">Closed {fmtDateTime(w.closedAt)}. Cost added to {u.label} expenses and to {owners.map((o) => o.name).join(' and ')}’s statement.</p>{w.rating ? <p className="mt-2 flex items-center gap-1">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={clsx('h-4 w-4', i < w.rating ? 'fill-brass text-brass' : 'text-line')} />)}<span className="ml-1 text-sm">{w.ratingNote ? `“${w.ratingNote}”` : 'Rated by tenant'}</span></p> : t && <p className="mt-2 text-sm text-slate">Waiting for {t.name.split(' ')[0]} to rate the repair.</p>}</Section>}
        </div>
      </div>
      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title="Photo" wide>{lightbox && <img src={lightbox} alt="" className="w-full rounded-lg" />}</Modal>
    </>
  )
}

function AssignBox({ w, sug, openInitially }) {
  const s = useManage()
  const [edit, setEdit] = useState(openInitially || !w.vendorId)
  const [vid, setVid] = useState(w.vendorId || sug?.vendor.id || '')
  const def = new Date(Date.now() + (w.priority === 'Emergency' ? 2 : 24) * 36e5); def.setMinutes(0, 0, 0)
  const toLocal = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)
  const [when, setWhen] = useState(w.scheduledAt ? toLocal(new Date(w.scheduledAt)) : toLocal(def))
  const [est, setEst] = useState(w.estimate ? String(w.estimate) : '')
  const v = vendorById(s, w.vendorId)
  if (w.status === 'Done') return v ? <Section title="Vendor"><p className="font-semibold">{v.name}</p><p className="text-sm text-slate">{v.phone}</p></Section> : null
  if (!edit && v) return (
    <Section title="Vendor" action={<button className="btn btn-ghost btn-sm" onClick={() => setEdit(true)}>Change</button>}>
      <p className="font-semibold">{v.name}</p><p className="text-sm text-slate">{v.contact}, <a className="underline" href={`tel:${v.phone.replace(/\s/g, '')}`}>{v.phone}</a></p>
      <p className="mt-2 text-[15px] flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-slate" />{w.scheduledAt ? fmtDateTime(w.scheduledAt) : 'Visit time not set'}</p>
      <p className="mt-1 text-sm">{w.vendorStatus ? `Vendor update: ${w.vendorStatus.toLowerCase()}` : 'Waiting for the vendor to accept'}</p>
    </Section>
  )
  return (
    <Section title={w.vendorId ? 'Change vendor' : 'Assign a vendor'}>
      {sug && <AiBox title="Suggested vendor" className="mb-3"><p className="text-sm"><b>{sug.vendor.name}</b>: {sug.reason}</p>{vid !== sug.vendor.id && <button className="mt-2 btn btn-sm btn-ghost" onClick={() => setVid(sug.vendor.id)}><Sparkles className="h-4 w-4" />Use suggestion</button>}</AiBox>}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!vid) return; s.assignVendor(w.id, vid, new Date(when).toISOString(), est ? Number(est) : null); setEdit(false); s.toast(`Assigned to ${vendorById(s, vid).name}.${w.tenantId ? ' The tenant has been told.' : ''}`) }}>
        <Field label="Vendor" id="as-v"><StatusMenu id="as-v" variant="field" size="md" block label="Vendor" value={vid} onChange={setVid} options={s.vendors.map((x) => ({ value: x.id, label: x.name, hint: `${x.trades.join(', ')}. ${x.cities.join(', ')}. Rated ${x.rating}` }))} /></Field>
        <Field label="Visit time" id="as-w"><input id="as-w" type="datetime-local" className="field" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
        <Field label="Estimate (PKR, optional)" id="as-e"><input id="as-e" className="field num" inputMode="numeric" value={est} onChange={(e) => setEst(e.target.value.replace(/\D/g, ''))} /></Field>
        <button className="btn w-full bg-mng text-white hover:bg-mng-dark" disabled={!vid}>Assign and notify</button>
      </form>
    </Section>
  )
}

function CloseBox({ w, openInitially, onDone }) {
  const s = useManage()
  const [cost, setCost] = useState(String(w.finalCost || w.estimate || ''))
  const ready = w.vendorStatus === 'Completed'
  return (
    <Section title="Close work order" className={clsx(openInitially && 'ring-2 ring-mng')}>
      <p className="text-sm text-slate mb-3">{ready ? 'The vendor marked the job complete. Check the photos and invoice, then close it.' : 'The vendor has not marked the job complete yet. You can still close it if you confirmed the work yourself.'}</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!Number(cost)) return s.toast('Enter the final cost.', 'warn'); s.closeWorkOrder(w.id, Number(cost)); s.toast(`${w.id} closed. Cost added to expenses.`); onDone() }}>
        <label htmlFor="cl-c" className="sr-only">Final cost in PKR</label>
        <input id="cl-c" className="field num" inputMode="numeric" placeholder="Final cost, PKR" value={cost} onChange={(e) => setCost(e.target.value.replace(/\D/g, ''))} />
        <button className="btn bg-ok text-white hover:opacity-90 shrink-0"><CheckCircle2 className="h-4 w-4" />Close</button>
      </form>
    </Section>
  )
}
