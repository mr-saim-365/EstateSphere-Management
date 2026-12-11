import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Building2, MapPin, Megaphone, Wrench, ClipboardCheck, BedDouble, Bath, Ruler } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { writeListing } from '../../lib/listingWriter'
import { Title, Section, RTable, UnitStatus, RentStatus, LeaseStatus, WoStatus, Priority, Badge, Timeline, Empty, AiBox } from '../../components/kit'
import StatusMenu from '../../components/StatusMenu'
import { Avatar, Modal, Icon360 } from '../../components/ui'
import { pkr, fmtDate } from '../../lib/format'
import { monthKey } from '../../data/seed'
import {
  unitStatus, tenantOfUnit, activeLease, propertyById, ownerById, unitById, occupancy, propertyMonth, chargeStatus, paidFor, leaseStatus, vendorById,
} from '../../lib/calc'

export function PropertiesList() {
  const s = useManage()
  const nav = useNavigate()
  const [status, setStatus] = useState('')
  const [city, setCity] = useState('')
  const [view, setView] = useState('units')
  const month = monthKey(new Date())
  const units = s.units.filter((u) => (!status || unitStatus(s, u.id) === status) && (!city || propertyById(s, u.propertyId).city === city))
  return (
    <>
      <Title title="Properties and units" text={`${s.properties.length} properties, ${s.units.length} units across Lahore, Karachi and Islamabad.`} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-[10px] border border-line bg-white p-1" role="group" aria-label="View">
          {[['units', 'All units'], ['properties', 'By property']].map(([k, l]) => <button key={k} onClick={() => setView(k)} aria-pressed={view === k} className={clsx('px-3 h-8 rounded-md text-sm font-medium', view === k ? 'bg-mng text-white' : 'hover:bg-mist')}>{l}</button>)}
        </div>
        <StatusMenu variant="field" prefix="Status" label="Filter by status" value={status} onChange={setStatus} options={[{ value: '', label: 'All' }, ...['Occupied', 'Vacant', 'Under maintenance'].map((x) => ({ value: x, label: x, count: s.units.filter((u) => unitStatus(s, u.id) === x).length }))]} />
        <StatusMenu variant="field" prefix="City" label="Filter by city" value={city} onChange={setCity} options={[{ value: '', label: 'All' }, ...['Lahore', 'Karachi', 'Islamabad'].map((c) => ({ value: c, label: c }))]} />
      </div>
      {view === 'properties' ? (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {s.properties.filter((p) => !city || p.city === city).map((p) => {
            const occ = occupancy(s, [p.id]); const m = propertyMonth(s, p.id, month)
            return (
              <li key={p.id}><Link to={`/properties/${p.id}`} className="card block overflow-hidden hover:shadow-lift transition-shadow">
                <img src={p.image} alt="" className="aspect-[16/9] w-full object-cover" />
                <div className="p-4">
                  <h2 className="font-sans text-lg font-semibold tracking-normal">{p.name}</h2>
                  <p className="text-sm text-slate flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.area}, {p.city}</p>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <div><dt className="text-xs text-slate">Units</dt><dd className="num font-semibold">{occ.total}</dd></div>
                    <div><dt className="text-xs text-slate">Occupied</dt><dd className="num font-semibold">{Math.round(occ.rate * 100)}%</dd></div>
                    <div><dt className="text-xs text-slate">This month</dt><dd className="num font-semibold">{pkr(m.collected)}</dd></div>
                  </dl>
                </div>
              </Link></li>
            )
          })}
        </ul>
      ) : (
        <RTable rows={units} onRow={(u) => nav(`/units/${u.id}`)} columns={[
          { h: 'Unit', cell: (u) => <span className="flex items-center gap-3"><img src={u.photos[0]} alt="" className="hidden md:block h-10 w-14 rounded-md object-cover" /><span><span className="block font-semibold">{u.label}</span><span className="block text-sm text-slate font-normal">{propertyById(s, u.propertyId).name}</span></span></span> },
          { h: 'Type', cell: (u) => u.type },
          { h: 'Status', cell: (u) => <UnitStatus status={unitStatus(s, u.id)} /> },
          { h: 'Tenant', cell: (u) => tenantOfUnit(s, u.id)?.name || '—' },
          { h: 'Rent', num: true, cell: (u) => pkr(activeLease(s, u.id)?.rent || u.rent, { compact: false }) },
          { h: 'Lease ends', cell: (u) => { const l = activeLease(s, u.id); return l ? fmtDate(l.end) : '—' } },
        ]} />
      )}
    </>
  )
}

export function PropertyDetail() {
  const { id } = useParams()
  const s = useManage()
  const nav = useNavigate()
  const p = propertyById(s, id)
  if (!p) return <Empty icon={Building2} title="Property not found" action={<Link to="/properties" className="btn btn-primary">All properties</Link>} />
  const units = s.units.filter((u) => u.propertyId === id)
  const occ = occupancy(s, [id])
  const m = propertyMonth(s, id, monthKey(new Date()))
  return (
    <>
      <Title title={p.name} text={`${p.type}, ${p.address}`} back={{ to: '/properties', label: 'Properties and units' }} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <img src={p.image} alt={p.name} className="w-full aspect-[16/9] object-cover rounded-2xl" />
        <Section title="Summary">
          <dl className="grid grid-cols-2 gap-4 text-[15px]">
            <div><dt className="text-sm text-slate">Units</dt><dd className="num font-semibold">{occ.total} ({occ.occupied} let, {occ.vacant} vacant{occ.maintenance ? `, ${occ.maintenance} in maintenance` : ''})</dd></div>
            <div><dt className="text-sm text-slate">Built</dt><dd>{p.yearBuilt}</dd></div>
            <div><dt className="text-sm text-slate">Collected this month</dt><dd className="num font-semibold">{pkr(m.collected, { compact: false })}</dd></div>
            <div><dt className="text-sm text-slate">Expenses this month</dt><dd className="num font-semibold">{pkr(m.expenses, { compact: false })}</dd></div>
            <div className="col-span-2"><dt className="text-sm text-slate">Owners</dt><dd className="mt-1 flex flex-wrap gap-2">{p.owners.map((o) => <Link key={o.ownerId} to={`/owners/${o.ownerId}`} className="chip hover:bg-line"><Avatar agent={ownerById(s, o.ownerId)} size={20} />{ownerById(s, o.ownerId).name}, {o.share}%</Link>)}</dd></div>
            <div className="col-span-2"><dt className="text-sm text-slate">Amenities</dt><dd className="mt-1 flex flex-wrap gap-1.5">{p.amenities.map((a) => <span key={a} className="chip h-7">{a}</span>)}</dd></div>
          </dl>
        </Section>
      </div>
      <h2 className="mt-8 mb-3 text-xl font-semibold">Units</h2>
      <RTable rows={units} onRow={(u) => nav(`/units/${u.id}`)} columns={[
        { h: 'Unit', cell: (u) => u.label },
        { h: 'Type', cell: (u) => u.type },
        { h: 'Status', cell: (u) => <UnitStatus status={unitStatus(s, u.id)} /> },
        { h: 'Tenant', cell: (u) => tenantOfUnit(s, u.id)?.name || '—' },
        { h: 'Rent', num: true, cell: (u) => pkr(activeLease(s, u.id)?.rent || u.rent, { compact: false }) },
      ]} />
    </>
  )
}


export function UnitDetail() {
  const { id } = useParams()
  const s = useManage()
  const [publish, setPublish] = useState(false)
  const u = unitById(s, id)
  if (!u) return <Empty icon={Building2} title="Unit not found" action={<Link to="/properties" className="btn btn-primary">All units</Link>} />
  const p = propertyById(s, u.propertyId)
  const status = unitStatus(s, u.id)
  const lease = activeLease(s, u.id)
  const tenant = tenantOfUnit(s, u.id)
  const charges = s.charges.filter((c) => c.unitId === u.id).sort((a, b) => b.due.localeCompare(a.due))
  const wos = s.workOrders.filter((w) => w.unitId === u.id)
  const exps = s.expenses.filter((e) => e.unitId === u.id)
  const docs = s.documents.filter((d) => d.unitId === u.id || (d.propertyId === p.id && !d.unitId))
  const insp = s.inspections.filter((i) => i.unitId === u.id)
  const listed = u.listingId
  const history = s.activity.filter((a) => a.ref?.id === u.id || wos.some((w) => w.id === a.ref?.id))

  // MNG-14: the unit's details go to the EstateSphere Sales team as a rent listing. Sales is a separate system,
  // so in this demo the hand-off is recorded here with a listing reference.
  const doPublish = () => {
    const listingId = `ES-${{ Lahore: 'LHR', Karachi: 'KHI', Islamabad: 'ISB' }[p.city]}-${Math.floor(5000 + Math.random() * 4999)}`
    s.markListed(u.id, listingId)
    setPublish(false)
    s.toast(`${u.label} sent to EstateSphere Sales as listing ${listingId}.`)
  }

  return (
    <>
      <Title title={`${u.label}, ${p.name}`} text={`${u.type}, ${p.area}, ${p.city}`} back={{ to: `/properties/${p.id}`, label: p.name }}>
        <StatusMenu label="Unit status" value={s.unitStatus[u.id] ? 'Under maintenance' : ''} onChange={(v) => s.setUnitStatus(u.id, v || null)}
          options={[{ value: '', label: lease ? 'Occupied' : 'Vacant', hint: lease ? 'Has an active lease' : 'Ready to let', dot: lease ? 'bg-ok' : 'bg-brass', pill: lease ? 'bg-ok/10 text-ok' : 'bg-brass/15 text-brass-dark' }, { value: 'Under maintenance', label: 'Under maintenance', hint: 'Not available while work is done', dot: 'bg-mng', pill: 'bg-mng-light text-mng-dark' }]} size="md" />
        {status === 'Vacant' && (listed
          ? <Badge tone="green">Listed on Sales, {listed}</Badge>
          : <button className="btn bg-mng text-white hover:bg-mng-dark" onClick={() => setPublish(true)}><Megaphone className="h-4 w-4" />Send to Sales website</button>)}
      </Title>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6 min-w-0">
          <div className="grid grid-cols-3 gap-2">{u.photos.slice(0, 3).map((ph, i) => <img key={i} src={ph} alt={`${u.label} photo ${i + 1}`} className={clsx('w-full object-cover rounded-xl', i === 0 ? 'col-span-2 row-span-2 aspect-[4/3]' : 'aspect-[4/3]')} />)}</div>
          <Section title="Rent ledger">
            <RTable rows={charges.slice(0, 8)} empty="No rent charges for this unit." minWidth={560} columns={[
              { h: 'Month', cell: (c) => `${new Date(c.due).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}${c.type !== 'Rent' ? ` (${c.type.toLowerCase()})` : ''}` },
              { h: 'Due', cell: (c) => fmtDate(c.due) },
              { h: 'Amount', num: true, cell: (c) => pkr(c.amount, { compact: false }) },
              { h: 'Paid', num: true, cell: (c) => pkr(paidFor(s, c.id), { compact: false }) },
              { h: 'Status', cell: (c) => <RentStatus status={chargeStatus(s, c)} /> },
            ]} />
          </Section>
          <Section title="Work orders" action={<Link to={`/work-orders?new=${u.id}`} className="btn btn-outline btn-sm"><Wrench className="h-4 w-4" />New work order</Link>}>
            {wos.length ? <ul className="divide-y divide-line">{wos.map((w) => <li key={w.id}><Link to={`/work-orders/${w.id}`} className="flex flex-wrap items-center gap-2 py-2.5 hover:bg-mist/50 -mx-2 px-2 rounded-lg"><Priority p={w.priority} /><span className="flex-1 min-w-0">{w.title}</span><WoStatus w={w} /></Link></li>)}</ul> : <p className="text-slate">No work orders for this unit.</p>}
          </Section>
          <Section title="Expenses">
            {exps.length ? <ul className="divide-y divide-line">{exps.map((e) => <li key={e.id} className="flex justify-between gap-3 py-2 text-[15px]"><span>{e.note} <span className="text-sm text-slate">({fmtDate(e.date)})</span></span><span className="num">{pkr(e.amount, { compact: false })}</span></li>)}</ul> : <p className="text-slate">No expenses recorded for this unit.</p>}
          </Section>
          <Section title="History"><Timeline items={history.map((a) => ({ at: a.at, who: a.who, text: a.text })).reverse()} /></Section>
        </div>
        <div className="space-y-6">
          <Section title="Details">
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
              {u.beds > 0 && <li className="inline-flex items-center gap-1.5"><BedDouble className="h-4 w-4 text-slate" />{u.beds} bed</li>}
              <li className="inline-flex items-center gap-1.5"><Bath className="h-4 w-4 text-slate" />{u.baths} bath</li>
              <li className="inline-flex items-center gap-1.5"><Ruler className="h-4 w-4 text-slate" />{u.sizeSqft.toLocaleString('en-PK')} sq ft</li>
              {u.tourId && <li className="inline-flex items-center gap-1.5 text-brass-dark font-semibold"><Icon360 className="h-4 w-4" />3D tour</li>}
            </ul>
            <p className="mt-3 text-sm text-slate">Market rent {pkr(u.rent, { compact: false })} a month.</p>
          </Section>
          <Section title="Tenant and lease">
            {tenant && lease ? (
              <div className="space-y-2 text-[15px]">
                <Link to={`/tenants/${tenant.id}`} className="font-semibold hover:underline">{tenant.name}</Link>
                <p className="text-slate">{tenant.phone}</p>
                <p className="flex items-center gap-2"><LeaseStatus status={leaseStatus(lease, s.settings)} />{fmtDate(lease.start)} to {fmtDate(lease.end)}</p>
                <p className="num">Rent {pkr(lease.rent, { compact: false })}, deposit {pkr(lease.deposit, { compact: false })}, due on day {lease.dueDay}</p>
              </div>
            ) : <p className="text-slate">No tenant. <Link to="/leases?new=1" className="underline">Create a lease</Link> when someone moves in.</p>}
          </Section>
          <Section title="Inspections" action={<Link to={`/inspections?unit=${u.id}`} className="btn btn-ghost btn-sm"><ClipboardCheck className="h-4 w-4" />All</Link>}>
            {insp.length ? <ul className="space-y-1.5">{insp.map((i) => <li key={i.id}><Link to={`/inspections?unit=${u.id}`} className="hover:underline">{i.type} inspection</Link> <span className="text-sm text-slate">{fmtDate(i.date)}</span></li>)}</ul> : <p className="text-slate">No inspections yet.</p>}
          </Section>
          <Section title="Documents">
            {docs.length ? <ul className="space-y-1.5 text-[15px]">{docs.map((d) => <li key={d.id}>{d.name}</li>)}</ul> : <p className="text-slate">No documents.</p>}
          </Section>
        </div>
      </div>

      <Modal open={publish} onClose={() => setPublish(false)} title="Send this unit to the Sales website">
        <p className="text-[15px]">The unit’s photos, details{u.tourId ? ', 3D tour' : ''} and the description below are sent to EstateSphere Sales, where the agency publishes it as a rent listing. Enquiries go to the local Sales agent.</p>
        <AiBox title="Listing preview" className="mt-4">
          <p className="font-semibold">{u.type.charAt(0).toUpperCase() + u.type.slice(1)} for rent, {p.name}</p>
          <p className="num text-sm text-slate">{pkr(u.rent, { compact: false })} a month, {u.photos.length} photo{u.photos.length > 1 ? 's' : ''}{u.tourId ? ', 3D tour linked' : ''}</p>
          <p className="mt-2 text-sm leading-relaxed">{writeListing({ type: u.beds === 0 ? 'Commercial' : 'Apartment', purpose: 'rent', area: p.area, city: p.city, sizeLabel: `${u.sizeSqft.toLocaleString('en-PK')} sq ft`, beds: u.beds, baths: u.baths, parking: 1, amenities: p.amenities, yearBuilt: p.yearBuilt }).description}</p>
        </AiBox>
        <div className="mt-5 flex gap-2"><button className="btn btn-outline flex-1" onClick={() => setPublish(false)}>Cancel</button><button className="btn flex-1 bg-mng text-white hover:bg-mng-dark" onClick={doPublish}><Megaphone className="h-4 w-4" />Send to Sales</button></div>
      </Modal>
    </>
  )
}
