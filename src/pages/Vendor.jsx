import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Briefcase, MapPin, Phone, CalendarClock, CheckCircle2, Navigation } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../store'
import { Title, Section, Priority, Badge, PhotoPicker, Empty, Timeline } from '../components/kit'
import { Field } from '../components/ui'
import { pkr, fmtDateTime } from '../lib/format'
import { unitById, propertyById, tenantById } from '../lib/calc'

const useVendor = () => { const s = useManage(); return { s, v: s.vendors.find((x) => x.id === s.session?.id) } }

export function VendorJobs() {
  const { s, v } = useVendor()
  const [tab, setTab] = useState('open')
  const jobs = s.workOrders.filter((w) => w.vendorId === v.id)
  const list = jobs.filter((w) => (tab === 'open' ? w.status !== 'Done' : w.status === 'Done')).sort((a, b) => String(a.scheduledAt || a.createdAt).localeCompare(String(b.scheduledAt || b.createdAt)))
  return (
    <>
      <Title title="My jobs" text={`${v.name}. ${jobs.filter((w) => w.status !== 'Done').length} open.`} />
      <div className="mb-4 flex rounded-[10px] border border-line bg-white p-1 w-fit" role="tablist">
        {[['open', 'Open'], ['done', 'Completed']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={clsx('px-3 h-8 rounded-md text-sm font-medium', tab === k ? 'bg-mng text-white' : 'hover:bg-mist')}>{l}</button>)}
      </div>
      {list.length ? <ul className="space-y-3">{list.map((w) => { const u = unitById(s, w.unitId); const p = propertyById(s, u.propertyId); return (
        <li key={w.id}><Link to={`/vendor/jobs/${w.id}`} className="card block p-4 hover:shadow-lift">
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-slate">{w.id}</p><p className="font-semibold">{w.title}</p></div><Priority p={w.priority} /></div>
          <p className="mt-1 text-sm text-slate flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{u.label}, {p.name}, {p.area}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><CalendarClock className="h-4 w-4 text-slate" />{w.scheduledAt ? fmtDateTime(w.scheduledAt) : 'Time not set'}<Badge tone={w.vendorStatus ? 'blue' : 'amber'}>{w.status === 'Done' ? 'Closed' : w.vendorStatus || 'New, please accept'}</Badge>{w.rating && <Badge tone="green">Rated {w.rating}/5</Badge>}</p>
        </Link></li>
      ) })}</ul> : <Empty icon={Briefcase} title={tab === 'open' ? 'No open jobs' : 'No completed jobs yet'} />}
    </>
  )
}

export function VendorJob() {
  const { id } = useParams()
  const { s, v } = useVendor()
  const w = s.workOrders.find((x) => x.id === id && x.vendorId === v.id)
  const toLocal = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)
  const [when, setWhen] = useState(w?.scheduledAt ? toLocal(new Date(w.scheduledAt)) : toLocal(new Date(Date.now() + 864e5)))
  const [done, setDone] = useState({ invoice: w?.estimate ? String(w.estimate) : '', photos: [], note: '' })
  const [err, setErr] = useState('')
  if (!w) return <Empty icon={Briefcase} title="Job not found" action={<Link to="/vendor" className="btn btn-primary">My jobs</Link>} />
  const u = unitById(s, w.unitId); const p = propertyById(s, u.propertyId); const t = tenantById(s, w.tenantId)
  const stage = w.status === 'Done' ? 'closed' : w.vendorStatus === 'Completed' ? 'completed' : w.vendorStatus === 'Arrived' ? 'arrived' : w.vendorStatus === 'Accepted' ? 'accepted' : 'new'
  const blocked = w.approval?.status === 'pending'
  return (
    <>
      <Title title={w.title} text={`${w.id}, ${w.category}`} back={{ to: '/vendor', label: 'My jobs' }} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6 min-w-0">
          <Section>
            {blocked && <p className="mb-3 rounded-lg bg-brass/10 px-3 py-2 text-[15px]">Waiting for the owner to approve the quote. Please don’t start yet.</p>}
            {stage === 'new' && !blocked && (
              <form onSubmit={(e) => { e.preventDefault(); s.vendorUpdate(w.id, 'Accepted', { scheduledAt: new Date(when).toISOString() }); s.toast('Job accepted. The manager and tenant can see your visit time.') }} className="space-y-3">
                <Field label="When will you visit?" id="vj-w"><input id="vj-w" type="datetime-local" className="field" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
                <button className="btn w-full bg-mng text-white hover:bg-mng-dark h-12 text-base">Accept job</button>
              </form>
            )}
            {stage === 'accepted' && <><p className="text-[15px] mb-3">Visit booked for <b>{fmtDateTime(w.scheduledAt)}</b>.</p><button className="btn w-full bg-mng text-white hover:bg-mng-dark h-12 text-base" onClick={() => { s.vendorUpdate(w.id, 'Arrived'); s.toast('Marked as arrived.') }}><Navigation className="h-5 w-5" />I have arrived</button></>}
            {stage === 'arrived' && (
              <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!Number(done.invoice)) return setErr('Enter the invoice amount.'); if (!done.photos.length) return setErr('Add at least one photo of the finished work.'); s.vendorUpdate(w.id, 'Completed', { invoice: Number(done.invoice), completionPhotos: done.photos, note: done.note.trim() }); s.toast('Marked complete. The manager will check and close it.') }}>
                <p className="font-semibold">Finish the job</p>
                <div><p className="label">Photos of the finished work</p><PhotoPicker photos={done.photos} onChange={(photos) => setDone({ ...done, photos })} max={3} label="Add photo" /></div>
                <Field label="Invoice amount (PKR)" id="vj-i"><input id="vj-i" className="field num" inputMode="numeric" value={done.invoice} onChange={(e) => setDone({ ...done, invoice: e.target.value.replace(/\D/g, '') })} /></Field>
                <Field label="What did you do? (optional)" id="vj-n"><input id="vj-n" className="field" value={done.note} onChange={(e) => setDone({ ...done, note: e.target.value })} /></Field>
                {err && <p className="text-sm text-bad" role="alert">{err}</p>}
                <button className="btn w-full bg-ok text-white h-12 text-base"><CheckCircle2 className="h-5 w-5" />Mark complete</button>
              </form>
            )}
            {stage === 'completed' && <p className="text-[15px] flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-ok" />You marked this complete with an invoice of {pkr(w.finalCost, { compact: false })}. Waiting for the manager to close it.</p>}
            {stage === 'closed' && <p className="text-[15px] flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-ok" />Closed. Invoice of {pkr(w.finalCost, { compact: false })} approved for payment.{w.rating ? ` Tenant rated you ${w.rating} of 5.` : ''}</p>}
          </Section>
          <Section title="Job details">
            <p className="text-[15px]">{w.description}</p>
            {!!w.photos.length && <ul className="mt-3 flex flex-wrap gap-2">{w.photos.map((ph, i) => <li key={i}><img src={ph} alt={`Photo ${i + 1} from the report`} className="h-24 w-32 rounded-lg object-cover" /></li>)}</ul>}
            {w.estimate && <p className="mt-3 text-sm text-slate">Agreed estimate {pkr(w.estimate, { compact: false })}.</p>}
          </Section>
        </div>
        <div className="space-y-6">
          <Section title="Where">
            <p className="font-semibold">{u.label}, {p.name}</p>
            <p className="text-[15px] text-slate">{p.address}</p>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address)}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm mt-3"><MapPin className="h-4 w-4" />Open in Maps</a>
            {t && <div className="mt-4 text-[15px]"><p className="text-sm text-slate">Tenant</p><p>{t.name}, best time: {w.preferredTime}</p><a href={`tel:${t.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 underline"><Phone className="h-4 w-4" />{t.phone}</a></div>}
          </Section>
          <Section title="History"><Timeline items={w.timeline.filter((e) => !/^Note:/.test(e.text) && !/approval|limit|owner/i.test(e.text))} /></Section>
        </div>
      </div>
    </>
  )
}
