import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Star, Phone, ClipboardCheck, Receipt } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Section, RTable, Badge, PhotoPicker, Empty } from '../../components/kit'
import { Field, Modal } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { pkr, fmtDate, uid } from '../../lib/format'
import { CATEGORIES, unitById, propertyById, vendorById } from '../../lib/calc'

// ---------------- Vendors (MNG-09)
export function Vendors() {
  const s = useManage()
  const [sp, setSp] = useSearchParams()
  const [add, setAdd] = useState(false)
  const sel = sp.get('v') && vendorById(s, sp.get('v'))
  const stats = (v) => {
    const jobs = s.workOrders.filter((w) => w.vendorId === v.id)
    const done = jobs.filter((w) => w.status === 'Done')
    const rated = done.filter((w) => w.rating)
    return { open: jobs.length - done.length, done: done.length, spend: done.reduce((a, w) => a + (w.finalCost || 0), 0), avg: rated.length ? rated.reduce((a, w) => a + w.rating, 0) / rated.length : null, jobs }
  }
  return (
    <>
      <Title title="Vendors" text="Contractors you send work to. Ratings come from tenants after each job.">
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Add vendor</button>
      </Title>
      <RTable rows={s.vendors} onRow={(v) => setSp({ v: v.id })} columns={[
        { h: 'Vendor', cell: (v) => <span><span className="block">{v.name}</span><span className="block text-sm text-slate font-normal">{v.contact}</span></span> },
        { h: 'Trades', cell: (v) => v.trades.join(', ') },
        { h: 'Cities', cell: (v) => v.cities.join(', ') },
        { h: 'Rating', cell: (v) => <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-brass text-brass" />{v.rating}</span> },
        { h: 'Open jobs', num: true, cell: (v) => stats(v).open },
        { h: 'Emergencies', cell: (v) => (v.emergency ? <Badge tone="green">24 hours</Badge> : '—'), hideMobile: true },
      ]} />
      <Modal open={!!sel} onClose={() => setSp({})} title={sel?.name} wide>
        {sel && (() => { const st = stats(sel); return (
          <div className="grid gap-6 md:grid-cols-[1fr_1.4fr]">
            <dl className="space-y-3 text-[15px]">
              <div><dt className="text-sm text-slate">Contact</dt><dd>{sel.contact}, <a href={`tel:${sel.phone.replace(/\s/g, '')}`} className="underline">{sel.phone}</a></dd></div>
              <div><dt className="text-sm text-slate">Trades</dt><dd>{sel.trades.join(', ')}</dd></div>
              <div><dt className="text-sm text-slate">Areas</dt><dd>{sel.cities.join(', ')}</dd></div>
              <div><dt className="text-sm text-slate">Rates</dt><dd>{sel.rate}</dd></div>
              <div><dt className="text-sm text-slate">Availability</dt><dd>{sel.availability}{sel.emergency ? '. Takes emergency calls.' : ''}</dd></div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div><dt className="text-xs text-slate">Jobs done</dt><dd className="num font-semibold">{st.done}</dd></div>
                <div><dt className="text-xs text-slate">Paid</dt><dd className="num font-semibold">{pkr(st.spend)}</dd></div>
                <div><dt className="text-xs text-slate">Tenant rating</dt><dd className="num font-semibold">{st.avg ? st.avg.toFixed(1) : '—'}</dd></div>
              </div>
            </dl>
            <div>
              <h3 className="font-sans font-semibold mb-2">Job history</h3>
              {st.jobs.length ? <ul className="divide-y divide-line">{st.jobs.map((w) => <li key={w.id}><Link to={`/work-orders/${w.id}`} className="flex justify-between gap-3 py-2 hover:underline"><span>{w.title}<span className="block text-xs text-slate">{w.id}, {unitById(s, w.unitId).label}</span></span><span className="text-sm text-slate shrink-0">{w.status}{w.rating ? `, ${w.rating}★` : ''}</span></Link></li>)}</ul> : <p className="text-slate">No jobs yet.</p>}
            </div>
          </div>
        ) })()}
      </Modal>
      <AddVendor open={add} onClose={() => setAdd(false)} />
    </>
  )
}

function AddVendor({ open, onClose }) {
  const s = useManage()
  const [v, setV] = useState({ name: '', contact: '', phone: '', trades: [], cities: [], rate: '', availability: 'Mon to Sat, 9:00 to 18:00', emergency: false })
  const [err, setErr] = useState('')
  const toggle = (k, x) => setV({ ...v, [k]: v[k].includes(x) ? v[k].filter((y) => y !== x) : [...v[k], x] })
  return (
    <Modal open={open} onClose={onClose} title="Add a vendor">
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!v.name.trim() || !v.phone.trim() || !v.trades.length || !v.cities.length) return setErr('Add a name, phone, at least one trade and one city.'); s.addVendor({ ...v, id: uid('v'), rating: 4.5 }); s.toast(`${v.name} added.`); onClose() }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business name" id="av-n"><input id="av-n" className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
          <Field label="Contact person" id="av-c"><input id="av-c" className="field" value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} /></Field>
          <Field label="Phone" id="av-p"><input id="av-p" className="field" inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
          <Field label="Rates" id="av-r"><input id="av-r" className="field" value={v.rate} onChange={(e) => setV({ ...v, rate: e.target.value })} placeholder="PKR 2,000 call-out" /></Field>
        </div>
        <fieldset><legend className="label">Trades</legend><div className="flex flex-wrap gap-1.5">{CATEGORIES.map((c) => <button type="button" key={c} aria-pressed={v.trades.includes(c)} onClick={() => toggle('trades', c)} className={clsx('chip h-8', v.trades.includes(c) && 'bg-mng text-white')}>{c}</button>)}</div></fieldset>
        <fieldset><legend className="label">Cities</legend><div className="flex flex-wrap gap-1.5">{['Lahore', 'Karachi', 'Islamabad'].map((c) => <button type="button" key={c} aria-pressed={v.cities.includes(c)} onClick={() => toggle('cities', c)} className={clsx('chip h-8', v.cities.includes(c) && 'bg-mng text-white')}>{c}</button>)}</div></fieldset>
        <label className="flex items-center gap-2 text-[15px]"><input type="checkbox" className="h-4 w-4 accent-[#8B5A2B]" checked={v.emergency} onChange={(e) => setV({ ...v, emergency: e.target.checked })} />Takes emergency calls</label>
        {err && <p className="text-sm text-bad" role="alert">{err}</p>}
        <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Add vendor</button>
      </form>
    </Modal>
  )
}

// ---------------- Inspections (MNG-10)
const TEMPLATE = [
  { name: 'Kitchen', items: ['Cabinets', 'Worktop', 'Sink and taps', 'Appliances'] },
  { name: 'Living room', items: ['Walls', 'Floor', 'Windows', 'Lights and switches'] },
  { name: 'Bedrooms', items: ['Walls', 'Wardrobes', 'Windows'] },
  { name: 'Bathrooms', items: ['Toilet and basin', 'Shower', 'Tiles and grout'] },
]
const COND = ['Good', 'Fair', 'Poor']

export function Inspections() {
  const s = useManage()
  const [sp, setSp] = useSearchParams()
  const unitF = sp.get('unit') || ''
  const [view, setView] = useState(null)
  const [compare, setCompare] = useState(false)
  const list = s.inspections.filter((i) => !unitF || i.unitId === unitF)
  const ins = view && s.inspections.find((i) => i.id === view)
  const pair = ins && s.inspections.find((i) => i.unitId === ins.unitId && i.id !== ins.id && i.type !== ins.type)
  return (
    <>
      <Title title="Inspections" text="Move-in, routine and move-out checks with photos, room by room.">
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setSp({ ...(unitF ? { unit: unitF } : {}), new: 'Routine' })}><Plus className="h-4 w-4" />New inspection</button>
      </Title>
      <div className="mb-4"><StatusMenu variant="field" prefix="Unit" label="Unit" value={unitF} onChange={(x) => setSp(x ? { unit: x } : {})} options={[{ value: '', label: 'All units' }, ...s.units.map((u) => ({ value: u.id, label: `${u.label}, ${propertyById(s, u.propertyId).name}` }))]} /></div>
      <RTable rows={list} onRow={(i) => { setView(i.id); setCompare(false) }} empty="No inspections for this unit yet." columns={[
        { h: 'Inspection', cell: (i) => `${i.type} inspection` },
        { h: 'Unit', cell: (i) => { const u = unitById(s, i.unitId); return `${u.label}, ${propertyById(s, u.propertyId).name}` } },
        { h: 'Date', cell: (i) => fmtDate(i.date) },
        { h: 'Issues', cell: (i) => { const n = i.rooms.flatMap((r) => r.items).filter((x) => x.condition !== 'Good').length; return n ? <Badge tone={i.rooms.some((r) => r.items.some((x) => x.condition === 'Poor')) ? 'red' : 'amber'}>{n} to note</Badge> : <Badge tone="green">All good</Badge> } },
        { h: 'By', cell: (i) => i.by, hideMobile: true },
      ]} />
      <Modal open={!!ins} onClose={() => setView(null)} title={ins ? `${ins.type} inspection, ${unitById(s, ins.unitId).label}` : ''} wide>
        {ins && <>
          <p className="text-sm text-slate mb-3">{fmtDate(ins.date)}, by {ins.by}</p>
          {pair && <label className="mb-4 flex items-center gap-2 text-[15px]"><input type="checkbox" className="h-4 w-4 accent-[#8B5A2B]" checked={compare} onChange={(e) => setCompare(e.target.checked)} />Compare with the {pair.type.toLowerCase()} inspection on {fmtDate(pair.date)}</label>}
          <div className="space-y-4">
            {ins.rooms.map((r) => (
              <div key={r.name}>
                <h3 className="font-sans font-semibold">{r.name}</h3>
                <table className="mt-1 w-full text-[15px]"><tbody>
                  {r.items.map((it) => { const before = compare && pair?.rooms.find((x) => x.name === r.name)?.items.find((x) => x.label === it.label); const worse = before && COND.indexOf(it.condition) > COND.indexOf(before.condition); return (
                    <tr key={it.label} className={clsx('border-t border-line', worse && 'bg-bad/5')}>
                      <td className="py-2 pr-3">{it.label}</td>
                      {compare && <td className="py-2 pr-3 text-sm text-slate">{before ? `Before: ${before.condition}` : ''}</td>}
                      <td className="py-2 pr-3"><Badge tone={{ Good: 'green', Fair: 'amber', Poor: 'red' }[it.condition]}>{it.condition}</Badge></td>
                      <td className="py-2 text-sm text-slate">{it.note}{it.photo && <img src={it.photo} alt="" className="mt-1 h-16 w-24 rounded object-cover" />}</td>
                    </tr>
                  ) })}
                </tbody></table>
              </div>
            ))}
          </div>
        </>}
      </Modal>
      <NewInspection type={sp.get('new')} unitPreset={unitF} onClose={() => setSp(unitF ? { unit: unitF } : {})} />
    </>
  )
}

function NewInspection({ type, unitPreset, onClose }) {
  const s = useManage()
  const open = !!type
  const blank = () => TEMPLATE.map((r) => ({ name: r.name, items: r.items.map((l) => ({ label: l, condition: 'Good', note: '', photo: null })) }))
  const [v, setV] = useState({ unitId: '', type: 'Routine', rooms: blank() })
  useMemo(() => { if (open) setV({ unitId: unitPreset || s.units[0].id, type, rooms: blank() }) }, [open]) // eslint-disable-line
  const set = (ri, ii, patch) => setV({ ...v, rooms: v.rooms.map((r, a) => (a !== ri ? r : { ...r, items: r.items.map((x, b) => (b !== ii ? x : { ...x, ...patch })) })) })
  return (
    <Modal open={open} onClose={onClose} title="New inspection" wide>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); s.addInspection({ id: uid('in'), unitId: v.unitId, type: v.type, date: new Date().toISOString(), by: s.settings.managerName, rooms: v.rooms }); s.toast('Inspection saved.'); onClose() }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Unit" id="ni-u"><StatusMenu id="ni-u" variant="field" size="md" block label="Unit" value={v.unitId} onChange={(x) => setV({ ...v, unitId: x })} options={s.units.map((u) => ({ value: u.id, label: `${u.label}, ${propertyById(s, u.propertyId).name}` }))} /></Field>
          <Field label="Type" id="ni-t"><StatusMenu id="ni-t" variant="field" size="md" block label="Type" value={v.type} onChange={(x) => setV({ ...v, type: x })} options={['Move-in', 'Routine', 'Move-out'].map((x) => ({ value: x, label: x }))} /></Field>
        </div>
        {v.rooms.map((r, ri) => (
          <fieldset key={r.name} className="rounded-xl border border-line p-3">
            <legend className="px-1 font-semibold">{r.name}</legend>
            <ul className="space-y-3">
              {r.items.map((it, ii) => (
                <li key={it.label} className="grid gap-2 sm:grid-cols-[140px_auto_1fr_auto] sm:items-center">
                  <span className="text-[15px]">{it.label}</span>
                  <div className="flex gap-1" role="radiogroup" aria-label={`${r.name}, ${it.label}`}>{COND.map((c) => <button type="button" key={c} role="radio" aria-checked={it.condition === c} onClick={() => set(ri, ii, { condition: c })} className={clsx('h-8 px-2.5 rounded-md text-sm font-medium border', it.condition === c ? { Good: 'bg-ok text-white border-ok', Fair: 'bg-brass text-white border-brass', Poor: 'bg-bad text-white border-bad' }[c] : 'border-line hover:bg-mist')}>{c}</button>)}</div>
                  <input aria-label={`Note for ${it.label}`} className="field h-9" placeholder="Note" value={it.note} onChange={(e) => set(ri, ii, { note: e.target.value })} />
                  <PhotoPicker compact photos={it.photo ? [it.photo] : []} max={1} label="Photo" onChange={(ph) => set(ri, ii, { photo: ph[0] || null })} />
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        <button className="btn w-full bg-mng text-white hover:bg-mng-dark"><ClipboardCheck className="h-4 w-4" />Save inspection</button>
      </form>
    </Modal>
  )
}

// ---------------- Expenses (MNG-13)
const EXP_CATS = ['Repairs and maintenance', 'Security and common areas', 'Utilities', 'Cleaning', 'Insurance', 'Taxes and fees', 'Other']
export function Expenses() {
  const s = useManage()
  const [prop, setProp] = useState('')
  const [cat, setCat] = useState('')
  const [add, setAdd] = useState(false)
  const rows = s.expenses.filter((e) => (!prop || e.propertyId === prop) && (!cat || e.category === cat)).sort((a, b) => b.date.localeCompare(a.date))
  const total = rows.reduce((a, e) => a + e.amount, 0)
  return (
    <>
      <Title title="Expenses" text="Costs per property and unit. Closed work orders are added automatically and flow into owner statements.">
        <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setAdd(true)}><Plus className="h-4 w-4" />Add expense</button>
      </Title>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusMenu variant="field" prefix="Property" label="Property" value={prop} onChange={setProp} options={[{ value: '', label: 'All' }, ...s.properties.map((p) => ({ value: p.id, label: p.name }))]} />
        <StatusMenu variant="field" prefix="Category" label="Category" value={cat} onChange={setCat} options={[{ value: '', label: 'All' }, ...EXP_CATS.map((c) => ({ value: c, label: c }))]} />
        <span className="ml-auto num font-semibold">Total {pkr(total, { compact: false })}</span>
      </div>
      <RTable rows={rows} columns={[
        { h: 'Date', cell: (e) => fmtDate(e.date) },
        { h: 'Item', cell: (e) => <span>{e.note}{e.workOrderId && <Link to={`/work-orders/${e.workOrderId}`} className="ml-1.5 text-sm text-mng hover:underline">{e.workOrderId}</Link>}{e.receipt && <a href={e.receipt} target="_blank" rel="noreferrer" className="ml-1.5 inline-flex items-center gap-0.5 text-sm text-mng hover:underline"><Receipt className="h-3.5 w-3.5" />receipt</a>}</span> },
        { h: 'Property', cell: (e) => `${propertyById(s, e.propertyId).name}${e.unitId ? `, ${unitById(s, e.unitId).label}` : ''}` },
        { h: 'Category', cell: (e) => e.category, hideMobile: true },
        { h: 'Amount', num: true, cell: (e) => pkr(e.amount, { compact: false }) },
      ]} />
      <AddExpense open={add} onClose={() => setAdd(false)} />
    </>
  )
}

function AddExpense({ open, onClose }) {
  const s = useManage()
  const [v, setV] = useState({ propertyId: s.properties[0].id, unitId: '', category: EXP_CATS[0], amount: '', date: new Date().toISOString().slice(0, 10), note: '', receipt: [] })
  const [err, setErr] = useState('')
  return (
    <Modal open={open} onClose={onClose} title="Add an expense">
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!Number(v.amount) || !v.note.trim()) return setErr('Add a description and an amount.'); s.addExpense({ propertyId: v.propertyId, unitId: v.unitId || null, category: v.category, amount: Number(v.amount), date: new Date(v.date).toISOString(), note: v.note.trim(), receipt: v.receipt[0] || null }); s.toast('Expense added.'); onClose() }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Property" id="ae-p"><StatusMenu id="ae-p" variant="field" size="md" block label="Property" value={v.propertyId} onChange={(x) => setV({ ...v, propertyId: x, unitId: '' })} options={s.properties.map((p) => ({ value: p.id, label: p.name }))} /></Field>
          <Field label="Unit (optional)" id="ae-u"><StatusMenu id="ae-u" variant="field" size="md" block label="Unit" value={v.unitId} onChange={(x) => setV({ ...v, unitId: x })} options={[{ value: '', label: 'Whole property' }, ...s.units.filter((u) => u.propertyId === v.propertyId).map((u) => ({ value: u.id, label: u.label }))]} /></Field>
          <Field label="Category" id="ae-c"><StatusMenu id="ae-c" variant="field" size="md" block label="Category" value={v.category} onChange={(x) => setV({ ...v, category: x })} options={EXP_CATS.map((c) => ({ value: c, label: c }))} /></Field>
          <Field label="Date" id="ae-d"><input id="ae-d" type="date" className="field" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} /></Field>
        </div>
        <Field label="Description" id="ae-n"><input id="ae-n" className="field" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
        <Field label="Amount (PKR)" id="ae-a"><input id="ae-a" className="field num" inputMode="numeric" value={v.amount} onChange={(e) => setV({ ...v, amount: e.target.value.replace(/\D/g, '') })} /></Field>
        <PhotoPicker photos={v.receipt} max={1} label="Attach receipt photo" onChange={(r) => setV({ ...v, receipt: r })} />
        {err && <p className="text-sm text-bad" role="alert">{err}</p>}
        <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Add expense</button>
      </form>
    </Modal>
  )
}
