import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Printer, RotateCcw } from 'lucide-react'
import clsx from 'clsx'
import { useManage } from '../../store'
import { Title, Section, RTable } from '../../components/kit'
import { Field, Modal } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { pkr, fmtDate } from '../../lib/format'
import { buildXlsx } from '../../lib/xlsx'
import { monthKey, addMonths } from '../../data/seed'
import { rentRoll, arrearsAgeing, unitStatus, unitById, propertyById, tenantById, vendorById, leaseStatus, leaseDaysLeft, ownerMonth, activeLease, tenantOfUnit } from '../../lib/calc'

const monthName = (m) => new Date(`${m}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const uname = (s, id) => { const u = unitById(s, id); return `${u.label}, ${propertyById(s, u.propertyId).name}` }

export function buildReport(s, key, month) {
  if (key === 'rentroll') {
    const rows = rentRoll(s, month)
    return { title: `Rent roll, ${monthName(month)}`, cols: [['Unit', 30], ['Tenant', 24], ['Due', 14], ['Amount (PKR)', 16, 'number'], ['Paid (PKR)', 16, 'number'], ['Status', 12]],
      rows: rows.map((r) => [uname(s, r.unitId), r.tenant.name, fmtDate(r.due), r.amount, r.paid, r.status]) }
  }
  if (key === 'vacancy') return { title: 'Vacancy and occupancy', cols: [['Unit', 30], ['Type', 20], ['Status', 18], ['Tenant', 24], ['Market rent (PKR)', 18, 'number']],
    rows: s.units.map((u) => [uname(s, u.id), u.type, unitStatus(s, u.id), tenantOfUnit(s, u.id)?.name || '', u.rent]) }
  if (key === 'arrears') return { title: 'Arrears', cols: [['Tenant', 24], ['Unit', 30], ['For', 18], ['Days overdue', 14, 'number'], ['Owed (PKR)', 16, 'number']],
    rows: arrearsAgeing(s).rows.sort((a, b) => b.days - a.days).map((r) => [tenantById(s, r.tenantId).name, uname(s, r.unitId), r.type === 'Rent' ? monthName(r.month) : r.type, r.days, r.outstanding]) }
  if (key === 'maintenance') return { title: 'Maintenance cost', cols: [['Work order', 12], ['Job', 40], ['Unit', 30], ['Vendor', 26], ['Closed', 14], ['Cost (PKR)', 14, 'number']],
    rows: s.workOrders.filter((w) => w.status === 'Done').map((w) => [w.id, w.title, uname(s, w.unitId), vendorById(s, w.vendorId)?.name || '', fmtDate(w.closedAt), w.finalCost]) }
  if (key === 'expiry') return { title: 'Lease expiry', cols: [['Tenant', 24], ['Unit', 30], ['Ends', 14], ['Days left', 12, 'number'], ['Status', 12], ['Rent (PKR)', 14, 'number']],
    rows: s.leases.filter((l) => ['Active', 'Expiring', 'Expired'].includes(leaseStatus(l, s.settings))).sort((a, b) => a.end.localeCompare(b.end)).map((l) => [tenantById(s, l.tenantId).name, uname(s, l.unitId), fmtDate(l.end), leaseDaysLeft(l), leaseStatus(l, s.settings), l.rent]) }
  if (key === 'owners') return { title: `Owner statements, ${monthName(month)}`, cols: [['Owner', 28], ['Collected (PKR)', 18, 'number'], ['Expenses (PKR)', 18, 'number'], ['Fee (PKR)', 14, 'number'], ['Net (PKR)', 16, 'number']],
    rows: s.owners.map((o) => { const m = ownerMonth(s, o.id, month); return [o.name, Math.round(m.collected), Math.round(m.expenses), Math.round(m.fee), Math.round(m.net)] }) }
  return null
}
const REPORTS = [['rentroll', 'Rent roll', true], ['vacancy', 'Vacancy'], ['arrears', 'Arrears'], ['maintenance', 'Maintenance cost'], ['expiry', 'Lease expiry'], ['owners', 'Owner statements', true]]

export function Reports() {
  const s = useManage()
  const [key, setKey] = useState('rentroll')
  const [month, setMonth] = useState(monthKey(new Date()))
  const r = buildReport(s, key, month)
  const monthly = REPORTS.find((x) => x[0] === key)[2]
  const download = () => {
    const blob = buildXlsx({ sheetName: r.title, columns: r.cols.map(([h, width, type]) => ({ header: h, width, type })), rows: r.rows })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `estatesphere-${key}-${month}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <>
      <Title title="Reports" text="Every report downloads as an Excel file or prints as a PDF.">
        <button className="btn btn-outline" onClick={download}><Download className="h-4 w-4" />Download Excel</button>
        <Link to={`/print/report/${key}/${month}`} target="_blank" className="btn btn-outline"><Printer className="h-4 w-4" />Print or PDF</Link>
      </Title>
      <div className="mb-4 flex flex-wrap gap-2 items-center">
        <div className="flex flex-wrap rounded-[10px] border border-line bg-white p-1" role="tablist">
          {REPORTS.map(([k, l]) => <button key={k} role="tab" aria-selected={key === k} onClick={() => setKey(k)} className={clsx('px-3 h-8 rounded-md text-sm font-medium', key === k ? 'bg-mng text-white' : 'hover:bg-mist')}>{l}</button>)}
        </div>
        {monthly && <StatusMenu variant="field" prefix="Month" label="Month" value={month} onChange={setMonth} options={Array.from({ length: 7 }, (_, i) => monthKey(addMonths(new Date(), -i))).map((m) => ({ value: m, label: monthName(m) }))} />}
      </div>
      <ReportTable r={r} />
    </>
  )
}

export function ReportTable({ r, print }) {
  const totals = r.cols.map(([h, , t], i) => (t === 'number' && /PKR/.test(h) ? r.rows.reduce((a, x) => a + (x[i] || 0), 0) : null))
  return (
    <div className={clsx('overflow-x-auto', !print && 'card')}>
      <table className="w-full text-[15px] min-w-[640px]">
        <thead className={clsx('text-left text-sm', print ? 'border-b-2 border-ink' : 'bg-mist/60 text-slate')}><tr>{r.cols.map(([h, , t]) => <th key={h} className={clsx('font-medium px-3 py-2.5', t === 'number' && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {r.rows.map((row, i) => <tr key={i} className="border-t border-line">{row.map((c, j) => <td key={j} className={clsx('px-3 py-2', r.cols[j][2] === 'number' && 'text-right num')}>{typeof c === 'number' ? c.toLocaleString('en-PK') : c}</td>)}</tr>)}
          {!r.rows.length && <tr><td colSpan={r.cols.length} className="px-3 py-8 text-center text-slate">Nothing to report.</td></tr>}
        </tbody>
        {totals.some((x) => x != null) && <tfoot><tr className="border-t-2 border-ink font-semibold">{totals.map((t, i) => <td key={i} className={clsx('px-3 py-2', t != null && 'text-right num')}>{i === 0 ? 'Total' : t != null ? t.toLocaleString('en-PK') : ''}</td>)}</tr></tfoot>}
      </table>
    </div>
  )
}

export function Settings() {
  const s = useManage()
  const [reset, setReset] = useState(false)
  const st = s.settings
  const num = (v) => Number(String(v).replace(/\D/g, '')) || 0
  return (
    <>
      <Title title="Settings" text="Rules the assistants and reminders follow." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Late fees">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Grace period (days)" id="st-g"><input id="st-g" className="field num" inputMode="numeric" value={st.lateFee.graceDays} onChange={(e) => s.updateSettings({ lateFee: { ...st.lateFee, graceDays: num(e.target.value) } })} /></Field>
            <Field label="Late fee (PKR)" id="st-a"><input id="st-a" className="field num" inputMode="numeric" value={st.lateFee.amount} onChange={(e) => s.updateSettings({ lateFee: { ...st.lateFee, amount: num(e.target.value) } })} /></Field>
          </div>
        </Section>
        <Section title="Rent reminders">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Remind before due (days)" id="st-b"><input id="st-b" className="field num" inputMode="numeric" value={st.reminders.daysBefore} onChange={(e) => s.updateSettings({ reminders: { ...st.reminders, daysBefore: num(e.target.value) } })} /></Field>
            <Field label="Ask me to call after (days)" id="st-x"><input id="st-x" className="field num" inputMode="numeric" value={st.reminders.escalateAfterDays} onChange={(e) => s.updateSettings({ reminders: { ...st.reminders, escalateAfterDays: num(e.target.value) } })} /></Field>
          </div>
          <p className="mt-3 text-sm text-slate">Reminders are always drafted for your approval before they are sent.</p>
        </Section>
        <Section title="Lease alerts">
          <p className="text-[15px]">Alert me {st.leaseAlerts.join(', ')} days before a lease ends.</p>
          <div className="mt-2 flex gap-2">{[[120, 90, 60], [90, 60, 30], [60, 30, 14]].map((x) => <button key={x.join()} aria-pressed={x.join() === st.leaseAlerts.join()} className={clsx('chip h-8', x.join() === st.leaseAlerts.join() && 'bg-mng text-white')} onClick={() => s.updateSettings({ leaseAlerts: x })}>{x.join(', ')}</button>)}</div>
        </Section>
        <Section title="Company">
          <div className="space-y-3">
            <Field label="Company name" id="st-c"><input id="st-c" className="field" value={st.companyName} onChange={(e) => s.updateSettings({ companyName: e.target.value })} /></Field>
            <Field label="Manager name" id="st-m"><input id="st-m" className="field" value={st.managerName} onChange={(e) => s.updateSettings({ managerName: e.target.value })} /></Field>
          </div>
        </Section>
        <Section title="Demo data" className="lg:col-span-2">
          <p className="text-[15px]">Everything here is fictional demo data kept in this browser. Reset to start the demo story again.</p>
          <button className="btn btn-outline mt-3" onClick={() => setReset(true)}><RotateCcw className="h-4 w-4" />Reset demo</button>
        </Section>
      </div>
      <Modal open={reset} onClose={() => setReset(false)} title="Reset the demo?">
        <p className="text-[15px]">All changes made in EstateSphere Manage go back to the starting data. You stay signed in.</p>
        <div className="mt-5 flex gap-2"><button className="btn btn-outline flex-1" onClick={() => setReset(false)}>Cancel</button><button className="btn btn-primary flex-1" onClick={() => { s.resetDemo(); setReset(false) }}>Reset demo</button></div>
      </Modal>
    </>
  )
}
