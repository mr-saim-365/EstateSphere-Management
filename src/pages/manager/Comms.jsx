import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Send, Megaphone, MessageSquare, Upload, FileText, Pencil, Trash2, Eye, AlertTriangle } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Section, RTable, Badge, Empty } from '../../components/kit'
import { Avatar, Field, Modal } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { fmtDate, fmtDateTime, ago } from '../../lib/format'
import { unitById, propertyById, tenantById, ownerById } from '../../lib/calc'

export const TEMPLATES = [
  { k: 'Visit', text: (n) => `Hi ${n}, our technician will visit tomorrow between 10:00 and 12:00. Please make sure someone is home. Thank you.` },
  { k: 'Rent received', text: (n) => `Hi ${n}, we have received your rent payment. Your receipt is in the tenant portal. Thank you!` },
  { k: 'Water cut', text: (n) => `Hi ${n}, water supply will be off on Saturday from 10:00 to 13:00 for tank cleaning. Please store water the night before.` },
  { k: 'Inspection', text: (n) => `Hi ${n}, we would like to do a routine inspection next week. Please reply with a day and time that suits you.` },
]

function personOf(s, th) { return th.kind === 'tenant' ? tenantById(s, th.personId) : ownerById(s, th.personId) }

export function Messages() {
  const s = useManage()
  const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState('inbox')
  const presetId = sp.get('tenant') || sp.get('owner')
  const presetKind = sp.get('tenant') ? 'tenant' : sp.get('owner') ? 'owner' : null
  const threads = [...s.threads].sort((a, b) => (b.messages.at(-1)?.at || '').localeCompare(a.messages.at(-1)?.at || ''))
  const [sel, setSel] = useState(null)
  useEffect(() => {
    if (presetId) { const ex = s.threads.find((t) => t.kind === presetKind && t.personId === presetId); setSel(ex ? ex.id : `new:${presetKind}:${presetId}`) }
    else if (!sel && threads[0] && window.innerWidth >= 1024) setSel(threads[0].id)
  }, [presetId]) // eslint-disable-line
  const [newTo, setNewTo] = useState('')
  return (
    <>
      <Title title="Messages" text="Conversations with tenants and owners, plus notices to whole buildings." />
      <div className="mb-4 flex rounded-[10px] border border-line bg-white p-1 w-fit" role="tablist">
        {[['inbox', 'Conversations'], ['announce', 'Notices']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={clsx('px-3 h-8 rounded-md text-sm font-medium', tab === k ? 'bg-mng text-white' : 'hover:bg-mist')}>{l}</button>)}
      </div>
      {tab === 'announce' ? <Announcements /> : (
        <div className="card grid lg:grid-cols-[320px_1fr] overflow-hidden min-h-[560px]">
          <aside className={clsx('border-r border-line', sel && 'hidden lg:block')}>
            <div className="p-3 border-b border-line">
              <StatusMenu variant="field" block size="md" label="Start a conversation" value={newTo} onChange={(x) => { setNewTo(''); const [k, id] = x.split(':'); const ex = s.threads.find((t) => t.kind === k && t.personId === id); setSel(ex ? ex.id : `new:${k}:${id}`) }} options={[{ value: '', label: 'New message to…' }, ...s.tenants.map((t) => ({ value: `tenant:${t.id}`, label: t.name, hint: `Tenant, ${unitById(s, t.unitId)?.label}` })), ...s.owners.map((o) => ({ value: `owner:${o.id}`, label: o.name, hint: 'Owner' }))]} />
            </div>
            <ul className="divide-y divide-line max-h-[620px] overflow-y-auto">
              {threads.map((th) => { const p = personOf(s, th); const last = th.messages.at(-1); return (
                <li key={th.id}><button onClick={() => { setSel(th.id); s.readThread(th.id) }} className={clsx('w-full text-left flex gap-3 px-4 py-3 hover:bg-mist/60', sel === th.id && 'bg-mng-light/60')}>
                  <Avatar agent={{ name: p.name, tone: p.tone || '#6B5444' }} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2"><span className="font-semibold truncate">{p.name}</span><span className="text-xs text-slate shrink-0">{ago(last.at)}</span></span>
                    <span className="block text-sm text-slate truncate">{last.from === 'manager' ? 'You: ' : last.from === 'ai' ? 'AI reminder: ' : ''}{last.text}</span>
                  </span>
                  {th.unread > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1.5 text-xs font-bold self-center">{th.unread}</span>}
                </button></li>
              ) })}
            </ul>
          </aside>
          {sel ? <Thread id={sel} onBack={() => { setSel(null); setSp({}) }} /> : <div className="hidden lg:grid place-items-center text-slate">Choose a conversation</div>}
        </div>
      )}
    </>
  )
}

function Thread({ id, onBack }) {
  const s = useManage()
  const isNew = id.startsWith('new:')
  const [, kind0, pid0] = isNew ? id.split(':') : []
  const th = isNew ? s.threads.find((t) => t.kind === kind0 && t.personId === pid0) : s.threads.find((t) => t.id === id)
  const kind = th?.kind || kind0
  const pid = th?.personId || pid0
  const p = kind === 'tenant' ? tenantById(s, pid) : ownerById(s, pid)
  const [text, setText] = useState('')
  const [channel, setChannel] = useState(p?.channel || 'WhatsApp')
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [th?.messages.length])
  useEffect(() => { if (th?.unread) s.readThread(th.id) }, [th?.id]) // eslint-disable-line
  if (!p) return null
  const first = (p.contact || p.name).split(/[ ,]/)[0]
  const send = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    s.addMessage(kind, pid, { from: 'manager', text: text.trim(), channel })
    setText('')
  }
  return (
    <section className="flex flex-col min-w-0" aria-label={`Conversation with ${p.name}`}>
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <button className="lg:hidden btn btn-ghost btn-sm -ml-2" onClick={onBack}>Back</button>
        <div className="min-w-0 flex-1"><p className="font-semibold">{p.name}</p><p className="text-sm text-slate truncate">{kind === 'tenant' ? `Tenant, ${unitById(s, p.unitId)?.label}` : 'Owner'}. Prefers {p.channel}.</p></div>
        <Link to={kind === 'tenant' ? `/tenants/${p.id}` : `/owners/${p.id}`} className="btn btn-ghost btn-sm">Profile</Link>
      </header>
      <ol className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[480px] bg-stone/50">
        {(th?.messages || []).map((m, i) => {
          const mine = m.from === 'manager' || m.from === 'ai'
          return (
            <li key={i} className={clsx('flex', mine ? 'justify-end' : 'justify-start')}>
              <div className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-line', mine ? 'bg-mng text-white rounded-br-md' : 'bg-white border border-line rounded-bl-md')}>
                {m.from === 'ai' && <p className="text-xs font-semibold text-white/80 mb-0.5">AI rent reminder, approved by {s.settings.managerName}</p>}
                {m.from === 'tenant-ai' && <p className="text-xs font-semibold text-slate mb-0.5">Handed over by the tenant assistant</p>}
                {m.text}
                <p className={clsx('mt-1 text-[11px]', mine ? 'text-white/70' : 'text-slate')}>{fmtDateTime(m.at)}{m.channel ? `, ${m.channel}` : ''}</p>
              </div>
            </li>
          )
        })}
        {!th && <li className="text-center text-slate text-sm">No messages yet. Say hello.</li>}
        <li ref={end} />
      </ol>
      <form onSubmit={send} className="border-t border-line p-3 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate mr-1">Templates:</span>
          {TEMPLATES.map((t) => <button type="button" key={t.k} className="chip h-7 text-xs hover:bg-line" onClick={() => setText(t.text(first))}>{t.k}</button>)}
        </div>
        <div className="flex gap-2">
          <label htmlFor="msg-in" className="sr-only">Message</label>
          <textarea id="msg-in" rows={2} className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${first}`} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(e) }} />
          <div className="flex flex-col gap-1.5 shrink-0">
            <StatusMenu label="Send by" value={channel} onChange={setChannel} options={['WhatsApp', 'SMS', 'Email', 'Portal'].map((c) => ({ value: c, label: c }))} />
            <button className="btn btn-sm bg-mng text-white hover:bg-mng-dark" disabled={!text.trim()}><Send className="h-4 w-4" />Send</button>
          </div>
        </div>
        <p className="text-xs text-slate">Demo: messages appear in the tenant or owner portal. WhatsApp, SMS and email are simulated.</p>
      </form>
    </section>
  )
}

function Announcements() {
  const s = useManage()
  const [v, setV] = useState({ target: 'all', title: '', body: '' })
  const [err, setErr] = useState('')
  const targetObj = (t) => (t === 'all' ? { type: 'all' } : t.startsWith('p-') ? { type: 'property', id: t } : { type: 'unit', id: t })
  const reach = (t) => s.tenants.filter((x) => { const u = unitById(s, x.unitId); const o = targetObj(t); return o.type === 'all' || (o.type === 'property' && u?.propertyId === o.id) || (o.type === 'unit' && u?.id === o.id) }).length
  const label = (a) => (a.target.type === 'all' ? 'All tenants' : a.target.type === 'property' ? propertyById(s, a.target.id)?.name : unitById(s, a.target.id)?.label)
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <Section title="New notice">
        <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!v.title.trim() || !v.body.trim()) return setErr('Add a title and the notice text.'); s.announce({ target: targetObj(v.target), title: v.title.trim(), body: v.body.trim() }); s.toast(`Notice sent to ${reach(v.target)} tenants.`); setV({ ...v, title: '', body: '' }); setErr('') }}>
          <Field label="Send to" id="an-t" hint={`Reaches ${reach(v.target)} tenant${reach(v.target) === 1 ? '' : 's'}.`}><StatusMenu id="an-t" variant="field" size="md" block label="Send to" value={v.target} onChange={(x) => setV({ ...v, target: x })} options={[{ value: 'all', label: 'All tenants' }, ...s.properties.map((p) => ({ value: p.id, label: `Everyone at ${p.name}` })), ...s.units.filter((u) => s.tenants.some((t) => t.unitId === u.id)).map((u) => ({ value: u.id, label: `${u.label}, ${propertyById(s, u.propertyId).name}` }))]} /></Field>
          <Field label="Title" id="an-ti"><input id="an-ti" className="field" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="Lift maintenance on Tuesday" /></Field>
          <Field label="Notice" id="an-b"><textarea id="an-b" rows={5} className="field" value={v.body} onChange={(e) => setV({ ...v, body: e.target.value })} /></Field>
          {err && <p className="text-sm text-bad" role="alert">{err}</p>}
          <button className="btn w-full bg-mng text-white hover:bg-mng-dark"><Megaphone className="h-4 w-4" />Send notice</button>
        </form>
      </Section>
      <Section title="Sent notices">
        <ul className="divide-y divide-line">
          {s.announcements.map((a) => <li key={a.id} className="py-3"><p className="font-semibold">{a.title}</p><p className="text-sm text-slate">{label(a)}, {fmtDate(a.at)}</p><p className="mt-1 text-[15px]">{a.body}</p></li>)}
        </ul>
      </Section>
    </div>
  )
}

// ---------------- Documents (MNG-12)
const DOC_CATS = ['Lease', 'Agreement', 'Certificate', 'Insurance', 'House rules', 'Invoice', 'Other']
export const docHref = (d) => (d.generated === 'houseRules' ? `/print/rules/${d.propertyId}` : d.generated === 'agreement' ? `/print/agreement/${d.ownerId}` : d.data || null)

export function Documents() {
  const s = useManage()
  const [cat, setCat] = useState('')
  const [up, setUp] = useState(false)
  const [ren, setRen] = useState(null)
  const [del, setDel] = useState(null)
  const [prev, setPrev] = useState(null)
  const leaseDocs = s.leases.map((l) => ({ id: `lease-${l.id}`, name: `Lease, ${tenantById(s, l.tenantId)?.name}, ${unitById(s, l.unitId).label}.pdf`, category: 'Lease', unitId: l.unitId, visibleTo: ['tenant', 'owner'], uploadedAt: l.start, href: `/print/lease/${l.id}`, system: true }))
  const rows = [...s.documents, ...leaseDocs].filter((d) => !cat || d.category === cat).sort((a, b) => String(b.uploadedAt).localeCompare(String(a.uploadedAt)))
  const soon = s.documents.filter((d) => d.expiry && new Date(d.expiry) < new Date(Date.now() + 60 * 864e5))
  const where = (d) => (d.unitId ? `${unitById(s, d.unitId)?.label}, ${propertyById(s, unitById(s, d.unitId)?.propertyId)?.name}` : d.propertyId ? propertyById(s, d.propertyId)?.name : d.ownerId ? ownerById(s, d.ownerId)?.name : d.tenantId ? tenantById(s, d.tenantId)?.name : '—')
  return (
    <>
      <Title title="Documents" text="Leases, agreements, certificates and notices, with who can see each one.">
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setUp(true)}><Upload className="h-4 w-4" />Upload</button>
      </Title>
      {!!soon.length && <div className="mb-4 card p-4 border-brass/40 bg-brass/5"><p className="font-semibold flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-brass-dark" />Expiry reminders</p><ul className="mt-1 text-[15px]">{soon.map((d) => <li key={d.id}>{d.name}: {new Date(d.expiry) < new Date() ? <b className="text-bad">expired {fmtDate(d.expiry)}</b> : `expires ${fmtDate(d.expiry)}`}</li>)}</ul></div>}
      <div className="mb-4"><StatusMenu variant="field" prefix="Type" label="Type" value={cat} onChange={setCat} options={[{ value: '', label: 'All' }, ...DOC_CATS.map((c) => ({ value: c, label: c }))]} /></div>
      <RTable rows={rows} columns={[
        { h: 'Document', cell: (d) => <span className="flex items-center gap-2"><FileText className="h-4 w-4 text-slate shrink-0" />{d.name}</span> },
        { h: 'For', cell: where },
        { h: 'Visible to', cell: (d) => <span className="flex flex-wrap gap-1">{(d.visibleTo || []).map((x) => <Badge key={x}>{x === 'tenant' ? 'Tenant' : 'Owner'}</Badge>)}{!d.visibleTo?.length && <Badge>Staff only</Badge>}</span> },
        { h: 'Expiry', cell: (d) => (d.expiry ? <span className={clsx(new Date(d.expiry) < new Date() && 'text-bad font-semibold')}>{fmtDate(d.expiry)}</span> : '—'), hideMobile: true },
        { h: '', cell: (d) => (
          <span className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            {(d.href || docHref(d)) ? (d.data && !d.href ? <button className="btn btn-ghost btn-sm" onClick={() => setPrev(d)} aria-label={`Preview ${d.name}`}><Eye className="h-4 w-4" /></button> : <a href={d.href || docHref(d)} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" aria-label={`Open ${d.name}`}><Eye className="h-4 w-4" /></a>) : <span className="btn btn-ghost btn-sm opacity-40" title="Demo file, no preview">—</span>}
            {!d.system && <><button className="btn btn-ghost btn-sm" onClick={() => setRen({ id: d.id, name: d.name })} aria-label={`Rename ${d.name}`}><Pencil className="h-4 w-4" /></button>
            <button className="btn btn-ghost btn-sm text-bad" onClick={() => setDel(d)} aria-label={`Delete ${d.name}`}><Trash2 className="h-4 w-4" /></button></>}
          </span>
        ) },
      ]} />
      <UploadDoc open={up} onClose={() => setUp(false)} />
      <Modal open={!!ren} onClose={() => setRen(null)} title="Rename document">
        {ren && <form onSubmit={(e) => { e.preventDefault(); if (!ren.name.trim()) return; s.renameDocument(ren.id, ren.name.trim()); setRen(null) }} className="space-y-4"><label htmlFor="rn-n" className="sr-only">Name</label><input id="rn-n" className="field" value={ren.name} onChange={(e) => setRen({ ...ren, name: e.target.value })} /><button className="btn w-full btn-primary">Save name</button></form>}
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete this document?">
        {del && <><p className="text-[15px]">{del.name} will be removed for everyone who can see it. This can’t be undone, except by using Reset demo.</p><div className="mt-5 flex gap-2"><button className="btn btn-outline flex-1" onClick={() => setDel(null)}>Keep it</button><button className="btn flex-1 bg-bad text-white" onClick={() => { s.deleteDocument(del.id); setDel(null) }}>Delete</button></div></>}
      </Modal>
      <Modal open={!!prev} onClose={() => setPrev(null)} title={prev?.name} wide>
        {prev && (prev.data.startsWith('data:image') ? <img src={prev.data} alt="" className="w-full rounded-lg" /> : <iframe title={prev.name} src={prev.data} className="w-full h-[70vh] rounded-lg border border-line" />)}
      </Modal>
    </>
  )
}

export function UploadDoc({ open, onClose, preset = {} }) {
  const s = useManage()
  const [v, setV] = useState({ file: null, name: '', category: 'Other', scope: '', visibleTo: [], expiry: '' })
  const [err, setErr] = useState('')
  useMemo(() => { if (open) { setV({ file: null, name: '', category: 'Other', scope: preset.scope || s.properties[0].id, visibleTo: [], expiry: '' }); setErr('') } }, [open]) // eslint-disable-line
  const pick = (f) => {
    if (!f) return
    if (f.size > 8e5) return setErr('That file is larger than 800 KB. In this demo, choose a smaller file.')
    if (!/pdf|image/.test(f.type)) return setErr('Choose a PDF or an image.')
    setErr('')
    const r = new FileReader(); r.onload = () => setV((x) => ({ ...x, file: { data: r.result, size: f.size }, name: x.name || f.name })); r.readAsDataURL(f)
  }
  const submit = (e) => {
    e.preventDefault()
    if (!v.file) return setErr('Choose a file first.')
    const scope = v.scope.startsWith('p-') ? { propertyId: v.scope } : v.scope.startsWith('u-') ? { unitId: v.scope, propertyId: unitById(s, v.scope).propertyId } : v.scope.startsWith('o-') ? { ownerId: v.scope } : { tenantId: v.scope }
    s.addDocument({ name: v.name, category: v.category, ...scope, visibleTo: v.visibleTo, expiry: v.expiry ? new Date(v.expiry).toISOString() : null, size: v.file.size, data: v.file.data })
    s.toast(`${v.name} uploaded.`)
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Upload a document">
      <form noValidate onSubmit={submit} className="space-y-4">
        <label className="flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line p-6 text-center cursor-pointer hover:border-ink/40" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}>
          <Upload className="h-6 w-6 text-slate" /><span className="font-medium">{v.file ? v.name : 'Choose a PDF or photo, or drop it here'}</span><span className="text-xs text-slate">Up to 800 KB in this demo</span>
          <input type="file" accept="application/pdf,image/*" className="sr-only" onChange={(e) => pick(e.target.files[0])} />
        </label>
        <Field label="Name" id="ud-n"><input id="ud-n" className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type" id="ud-c"><StatusMenu id="ud-c" variant="field" size="md" block label="Type" value={v.category} onChange={(x) => setV({ ...v, category: x })} options={DOC_CATS.map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Expiry date (optional)" id="ud-e"><input id="ud-e" type="date" className="field" value={v.expiry} onChange={(e) => setV({ ...v, expiry: e.target.value })} /></Field>
        </div>
        <Field label="Belongs to" id="ud-s"><StatusMenu id="ud-s" variant="field" size="md" block label="Belongs to" value={v.scope} onChange={(x) => setV({ ...v, scope: x })} options={[...s.properties.map((p) => ({ value: p.id, label: p.name, hint: 'Property' })), ...s.units.map((u) => ({ value: u.id, label: `${u.label}, ${propertyById(s, u.propertyId).name}`, hint: 'Unit' })), ...s.owners.map((o) => ({ value: o.id, label: o.name, hint: 'Owner' })), ...s.tenants.map((t) => ({ value: t.id, label: t.name, hint: 'Tenant' }))]} /></Field>
        <fieldset><legend className="label">Who can see it</legend>
          <div className="flex gap-4">{['tenant', 'owner'].map((x) => <label key={x} className="flex items-center gap-2 text-[15px]"><input type="checkbox" className="h-4 w-4 accent-[#8B5A2B]" checked={v.visibleTo.includes(x)} onChange={() => setV({ ...v, visibleTo: v.visibleTo.includes(x) ? v.visibleTo.filter((y) => y !== x) : [...v.visibleTo, x] })} />{x === 'tenant' ? 'Tenant' : 'Owner'}</label>)}</div>
          <p className="text-xs text-slate mt-1">Leave both unticked for staff only.</p>
        </fieldset>
        {err && <p className="text-sm text-bad" role="alert">{err}</p>}
        <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Upload</button>
      </form>
    </Modal>
  )
}
