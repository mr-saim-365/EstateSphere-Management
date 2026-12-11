import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Wallet, AlertTriangle, Wrench, FileSignature, Send, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Stat, Section, Priority, AiBox, Ago, useTick } from '../../components/kit'
import StatusMenu from '../../components/StatusMenu'
import { pkr } from '../../lib/format'
import { monthKey, addMonths } from '../../data/seed'
import {
  occupancy, propertyMonth, arrearsAgeing, unitById, propertyById, leaseStatus, leaseDaysLeft, tenantById, isOverdue, PRIORITIES, waitingHours, fmtWait,
} from '../../lib/calc'
import { insight, INSIGHT_QUESTIONS } from '../../lib/ai'

export default function Dashboard() {
  useTick()
  const s = useManage()
  const [prop, setProp] = useState('')
  const [city, setCity] = useState('')
  const [owner, setOwner] = useState('')
  const props = useMemo(() => s.properties.filter((p) => (!prop || p.id === prop) && (!city || p.city === city) && (!owner || p.owners.some((o) => o.ownerId === owner))).map((p) => p.id), [s.properties, prop, city, owner])
  const inScope = (unitId) => props.includes(unitById(s, unitId)?.propertyId)
  const month = monthKey(new Date())
  const occ = occupancy(s, props)
  const money = props.map((id) => propertyMonth(s, id, month)).reduce((a, m) => ({ collected: a.collected + m.collected, due: a.due + m.due, expenses: a.expenses + m.expenses }), { collected: 0, due: 0, expenses: 0 })
  const arrears = arrearsAgeing(s, inScope)
  const overdueTotal = arrears.rows.reduce((a, r) => a + r.outstanding, 0)
  const openWo = s.workOrders.filter((w) => w.status !== 'Done' && inScope(w.unitId))
  const expiring = s.leases.filter((l) => leaseStatus(l, s.settings) === 'Expiring' && inScope(l.unitId))
  const months = [-5, -4, -3, -2, -1, 0].map((k) => monthKey(addMonths(new Date(), k)))
  const series = months.map((m) => props.map((id) => propertyMonth(s, id, m)).reduce((a, x) => ({ collected: a.collected + x.collected, due: a.due + x.due }), { collected: 0, due: 0 }))
  const maxBar = Math.max(1, ...series.map((x) => Math.max(x.collected, x.due)))

  const alerts = [
    ...openWo.filter((w) => w.priority === 'Emergency').map((w) => ({ tone: 'bad', text: `Emergency: ${w.title} at ${unitById(s, w.unitId).label}, waiting ${fmtWait(waitingHours(w))}`, to: `/work-orders/${w.id}` })),
    ...openWo.filter((w) => w.priority !== 'Emergency' && isOverdue(w)).map((w) => ({ tone: 'warn', text: `Work order ${w.id} is past its ${w.priority.toLowerCase()} priority target: ${w.title}`, to: `/work-orders/${w.id}` })),
    ...arrears.rows.filter((r) => r.days > s.settings.lateFee.graceDays).map((r) => ({ tone: 'warn', text: `${tenantById(s, r.tenantId).name} owes ${pkr(r.outstanding, { compact: false })} for ${unitById(s, r.unitId).label}, ${r.days} days overdue`, to: '/rent' })),
    ...expiring.map((l) => { const d = leaseDaysLeft(l); const mark = s.settings.leaseAlerts.find((x) => d <= x); return { tone: d <= 60 ? 'warn' : 'info', text: `${tenantById(s, l.tenantId).name}'s lease ends in ${d} days (${mark}-day alert)${l.renewal?.stage === 'sent' ? '. Renewal offer sent' : ''}`, to: '/leases' } }),
    ...s.workOrders.filter((w) => w.approval?.status === 'pending' && inScope(w.unitId)).map((w) => ({ tone: 'info', text: `Waiting for owner approval: ${w.title} (${pkr(w.estimate, { compact: false })})`, to: `/work-orders/${w.id}` })),
    ...s.documents.filter((d) => d.expiry && new Date(d.expiry) < new Date(Date.now() + 30 * 864e5) && (!d.propertyId || props.includes(d.propertyId))).map((d) => ({ tone: new Date(d.expiry) < new Date() ? 'bad' : 'warn', text: `${d.name} ${new Date(d.expiry) < new Date() ? 'has expired' : `expires in ${Math.ceil((new Date(d.expiry) - Date.now()) / 864e5)} days`}`, to: '/documents' })),
    ...s.preventive.filter((p) => new Date(p.next) < new Date(Date.now() + 7 * 864e5) && props.includes(p.propertyId)).map((p) => ({ tone: 'info', text: `Planned maintenance due: ${p.title}, ${propertyById(s, p.propertyId).name}`, to: '/work-orders?tab=preventive' })),
  ]

  return (
    <>
      <Title title="Portfolio dashboard" text={`${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}. Everything that needs attention today.`} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusMenu variant="field" prefix="Property" label="Filter by property" value={prop} onChange={setProp} options={[{ value: '', label: 'All' }, ...s.properties.map((p) => ({ value: p.id, label: p.name }))]} />
        <StatusMenu variant="field" prefix="Area" label="Filter by area" value={city} onChange={setCity} options={[{ value: '', label: 'All' }, ...['Lahore', 'Karachi', 'Islamabad'].map((c) => ({ value: c, label: c }))]} />
        <StatusMenu variant="field" prefix="Owner" label="Filter by owner" value={owner} onChange={setOwner} options={[{ value: '', label: 'All' }, ...s.owners.map((o) => ({ value: o.id, label: o.name }))]} />
        {(prop || city || owner) && <button className="text-sm text-slate underline underline-offset-2" onClick={() => { setProp(''); setCity(''); setOwner('') }}>Clear filters</button>}
      </div>

      <div className="grid gap-4 grid-cols-2 xl:grid-cols-5">
        <Stat icon={Building2} label="Properties and units" value={`${props.length} / ${occ.total}`} sub={`${Math.round(occ.rate * 100)}% occupied, ${occ.vacant} vacant`} to="/properties" />
        <Stat icon={Wallet} label="Rent collected this month" value={pkr(money.collected)} sub={`of ${pkr(money.due)} due`} to="/rent" tone="ok" />
        <Stat icon={AlertTriangle} label="Overdue rent" value={pkr(overdueTotal)} sub={`${arrears.rows.length} payment${arrears.rows.length === 1 ? '' : 's'}`} to="/rent" tone={overdueTotal ? 'bad' : ''} />
        <Stat icon={Wrench} label="Open work orders" value={openWo.length} sub={PRIORITIES.map((p) => `${openWo.filter((w) => w.priority === p).length} ${p.toLowerCase()}`).join(', ')} to="/work-orders" tone={openWo.some((w) => w.priority === 'Emergency') ? 'bad' : ''} />
        <Stat icon={FileSignature} label="Leases ending in 90 days" value={expiring.length} sub={expiring.length ? `Next in ${Math.min(...expiring.map(leaseDaysLeft))} days` : 'None'} to="/leases" tone={expiring.length ? 'warn' : ''} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr] [&>*]:min-w-0">
        <Section title={`Alerts (${alerts.length})`} id="alerts-h">
          {alerts.length ? (
            <ul className="divide-y divide-line">
              {alerts.map((a, i) => (
                <li key={i}><Link to={a.to} className="flex items-start gap-3 py-2.5 hover:bg-mist/50 -mx-2 px-2 rounded-lg">
                  <span className={clsx('mt-1.5 h-2.5 w-2.5 rounded-full shrink-0', a.tone === 'bad' ? 'bg-bad' : a.tone === 'warn' ? 'bg-brass' : 'bg-mng')} />
                  <span className="text-[15px] leading-snug">{a.text}</span>
                </Link></li>
              ))}
            </ul>
          ) : <p className="text-slate">Nothing needs attention right now.</p>}
        </Section>

        <div className="space-y-6">
          <Section title="Rent collected vs due, last 6 months" id="rent-h">
            <div className="flex items-end gap-3 h-40" role="img" aria-label="Bar chart of rent collected against rent due for the last six months">
              {series.map((x, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="flex items-end gap-1 h-32 w-full justify-center">
                    <div className="w-1/3 rounded-t bg-line" style={{ height: `${(x.due / maxBar) * 100}%` }} title={`Due ${pkr(x.due)}`} />
                    <div className="w-1/3 rounded-t bg-mng" style={{ height: `${(x.collected / maxBar) * 100}%` }} title={`Collected ${pkr(x.collected)}`} />
                  </div>
                  <span className="text-xs text-slate">{new Date(`${months[i]}-01`).toLocaleDateString('en-GB', { month: 'short' })}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 flex gap-4 text-xs text-slate"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-line" />Due</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-mng" />Collected</span></p>
          </Section>
          <Section title="Open work orders" action={<Link to="/work-orders" className="text-sm font-semibold hover:underline">Board</Link>} id="wo-h">
            <ul className="space-y-2">
              {openWo.sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority)).slice(0, 5).map((w) => (
                <li key={w.id}><Link to={`/work-orders/${w.id}`} className="flex items-center gap-3 hover:bg-mist/50 -mx-2 px-2 py-1 rounded-lg">
                  <Priority p={w.priority} /><span className="flex-1 min-w-0 truncate text-[15px]">{w.title}</span><span className={clsx('text-sm shrink-0', isOverdue(w) ? 'text-bad font-semibold' : 'text-slate')}>{fmtWait(waitingHours(w))}</span>
                </Link></li>
              ))}
            </ul>
          </Section>
        </div>

        <Insights />

        <Section title="Recent activity" id="act-h">
          <ul className="space-y-2.5">
            {s.activity.slice(0, 8).map((a, i) => <li key={i} className="text-[14px] leading-snug"><span className="font-semibold">{a.who}</span> <span className="text-slate">{a.text.charAt(0).toLowerCase() + a.text.slice(1)}, <Ago at={a.at} /></span></li>)}
          </ul>
        </Section>
      </div>
    </>
  )
}

function Insights() {
  const s = useManage()
  const [q, setQ] = useState('')
  const [ans, setAns] = useState(null)
  const ask = (question) => { setQ(question); setAns({ q: question, ...insight(s, question) }) }
  return (
    <AiBox title={<span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-brass-dark" />Portfolio insights</span>}>
      <p className="text-sm text-slate">Ask about your portfolio. Answers come only from the records in EstateSphere and are read-only.</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{INSIGHT_QUESTIONS.map((x) => <button key={x} onClick={() => ask(x)} className="chip h-auto py-1.5 bg-white hover:bg-mist text-sm">{x}</button>)}</div>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); q.trim() && ask(q) }}>
        <label htmlFor="ins-q" className="sr-only">Your question</label>
        <input id="ins-q" className="field h-10 bg-white" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Which tenants pay late most often?" />
        <button className="btn btn-primary btn-sm h-10" aria-label="Ask"><Send className="h-4 w-4" /></button>
      </form>
      {ans && (
        <div className="mt-3 rounded-lg bg-white p-3 animate-fade" aria-live="polite">
          <p className="text-sm text-slate">{ans.q}</p>
          <p className="mt-1 text-[15px] leading-relaxed">{ans.text}</p>
          {ans.rows?.length > 0 && <table className="mt-2 w-full text-sm"><tbody>{ans.rows.map(([a, b]) => <tr key={a} className="border-t border-line"><td className="py-1.5">{a}</td><td className="num py-1.5 text-right">{b}</td></tr>)}</tbody></table>}
        </div>
      )}
    </AiBox>
  )
}
