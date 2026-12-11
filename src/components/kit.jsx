import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { ImagePlus, X, ThumbsUp, ThumbsDown, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react'
import { AiLabel } from './ui'
import { useManage } from '../store'
import { fmtDateTime, ago } from '../lib/format'

// ---------- badges
const TONES = {
  green: 'bg-ok/10 text-ok', amber: 'bg-brass/15 text-brass-dark', red: 'bg-bad/10 text-bad', blue: 'bg-mng-light text-mng-dark', grey: 'bg-mist text-slate', solidRed: 'bg-bad text-white', ink: 'bg-ink/8 text-ink',
}
export const Badge = ({ tone = 'grey', children, dot, className }) => (
  <span className={clsx('inline-flex items-center gap-1.5 rounded-md px-2 h-6 text-xs font-semibold whitespace-nowrap', TONES[tone], className)}>
    {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
  </span>
)
export const UnitStatus = ({ status }) => <Badge dot tone={{ Occupied: 'green', Vacant: 'amber', 'Under maintenance': 'blue' }[status]}>{status}</Badge>
export const RentStatus = ({ status }) => <Badge tone={{ Paid: 'green', Due: 'blue', Partial: 'amber', Overdue: 'red' }[status]}>{status}</Badge>
export const LeaseStatus = ({ status }) => <Badge tone={{ Active: 'green', Expiring: 'amber', Expired: 'red', Renewed: 'grey', Ended: 'grey' }[status]}>{status}</Badge>
export const Priority = ({ p }) => <Badge tone={{ Emergency: 'solidRed', High: 'red', Medium: 'amber', Low: 'grey' }[p]}>{p}</Badge>
export const WoStatus = ({ w }) => <Badge tone={{ New: 'amber', Assigned: 'blue', 'In Progress': 'blue', Waiting: 'grey', Done: 'green' }[w.status]}>{w.status === 'Waiting' ? `Waiting: ${w.waitingReason?.toLowerCase()}` : w.status}</Badge>

// ---------- layout bits
export const Title = ({ title, text, children, back }) => (
  <div className="mb-6">
    {back && <Link to={back.to} className="inline-flex items-center gap-1 text-sm text-slate hover:text-ink mb-2">{back.label}</Link>}
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="min-w-0"><h1 className="text-2xl sm:text-3xl font-semibold">{title}</h1>{text && <p className="mt-1 text-slate">{text}</p>}</div>
      {children && <div className="flex flex-wrap gap-2 shrink-0">{children}</div>}
    </div>
  </div>
)

export const Stat = ({ label, value, sub, tone, to, icon: I }) => {
  const body = (
    <>
      <p className="flex items-center gap-2 text-sm text-slate">{I && <I className="h-4 w-4" />}{label}</p>
      <p className={clsx('num mt-1.5 font-display text-2xl sm:text-3xl font-semibold', tone === 'bad' && 'text-bad', tone === 'warn' && 'text-brass-dark', tone === 'ok' && 'text-ok')}>{value}</p>
      {sub && <p className="mt-0.5 text-sm text-slate">{sub}</p>}
    </>
  )
  return to ? <Link to={to} className="card p-5 hover:shadow-lift transition-shadow">{body}</Link> : <div className="card p-5">{body}</div>
}

export const Section = ({ title, action, children, className, id }) => (
  <section className={clsx('card p-5', className)} aria-labelledby={id}>
    {(title || action) && <div className="mb-3 flex items-center justify-between gap-3"><h2 id={id} className="font-sans text-lg font-semibold tracking-normal">{title}</h2>{action}</div>}
    {children}
  </section>
)

/** Table on desktop, stacked cards on phones (FND-12). */
export function RTable({ columns, rows, rowKey = (r) => r.id, onRow, empty = 'Nothing here yet.', minWidth = 720, rowClass }) {
  if (!rows.length) return <p className="card px-5 py-10 text-center text-slate">{empty}</p>
  return (
    <>
      <div className="hidden md:block card overflow-x-auto">
        <table className="w-full text-[15px]" style={{ minWidth }}>
          <thead className="bg-mist/60 text-left text-sm text-slate"><tr>{columns.map((c) => <th key={c.h} className={clsx('font-medium px-4 py-3', c.right && 'text-right')}>{c.h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined} className={clsx('border-t border-line', onRow && 'cursor-pointer hover:bg-mist/40', rowClass?.(r))}>
                {columns.map((c) => <td key={c.h} className={clsx('px-4 py-3 align-middle', c.right && 'text-right', c.num && 'num')}>{c.cell(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="md:hidden space-y-2">
        {rows.map((r) => (
          <li key={rowKey(r)} onClick={onRow ? () => onRow(r) : undefined} className={clsx('card p-4', onRow && 'cursor-pointer', rowClass?.(r))}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 font-semibold">{columns[0].cell(r)}</div>
              {onRow && <ChevronRight className="h-5 w-5 text-slate shrink-0" />}
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
              {columns.slice(1).filter((c) => !c.hideMobile).map((c) => <div key={c.h} className="min-w-0"><dt className="text-xs text-slate">{c.h}</dt><dd className={clsx(c.num && 'num')}>{c.cell(r)}</dd></div>)}
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}

export function Timeline({ items }) {
  return (
    <ol className="relative border-l border-line ml-2 space-y-4">
      {[...items].reverse().map((e, i) => (
        <li key={i} className="pl-5 relative">
          <span className={clsx('absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full', /^AI/.test(e.who) ? 'bg-brass' : 'bg-mng')} />
          <p className="text-[15px] leading-snug">{e.text}</p>
          <p className="text-xs text-slate mt-0.5">{e.who}, {fmtDateTime(e.at)}</p>
        </li>
      ))}
    </ol>
  )
}

/** Box around anything an AI agent wrote or suggested (FND-10): visible label and quick feedback. */
export function AiBox({ title, children, actions, className }) {
  const [fb, setFb] = useState(null)
  const toast = useManage((s) => s.toast)
  return (
    <div className={clsx('rounded-xl border border-brass/30 bg-brass/8 p-4', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold flex items-center gap-2">{title} <AiLabel /></p>
        <div className="flex gap-1" role="group" aria-label="Was this helpful?">
          {[['up', ThumbsUp, 'Helpful'], ['down', ThumbsDown, 'Not helpful']].map(([k, I, l]) => (
            <button key={k} type="button" aria-pressed={fb === k} aria-label={l} onClick={() => { setFb(k); toast('Thanks. Feedback saved to improve the assistant.') }} className={clsx('grid h-7 w-7 place-items-center rounded-md', fb === k ? 'bg-ink text-white' : 'text-slate hover:bg-white')}><I className="h-3.5 w-3.5" /></button>
          ))}
        </div>
      </div>
      <div className="mt-2">{children}</div>
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

// ---------- photos
export function compressImage(file, max = 1280, q = 0.72) {
  return new Promise((resolve, reject) => {
    if (file.size > 15e6) return reject(new Error(`${file.name} is larger than 15 MB. Choose a smaller photo.`))
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', q))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`${file.name} could not be opened as a photo.`)) }
    img.src = url
  })
}

export function PhotoPicker({ photos, onChange, max = 4, label = 'Add photos', compact = false }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const add = async (files) => {
    setErr('')
    const list = [...files].filter((f) => f.type.startsWith('image/')).slice(0, max - photos.length)
    if (!list.length) return
    setBusy(true)
    try { const out = []; for (const f of list) out.push(await compressImage(f, 1024, 0.7)); onChange([...photos, ...out]) } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {photos.map((p, i) => (
          <div key={i} className={clsx('relative overflow-hidden rounded-lg border border-line', compact ? 'h-9 w-12' : 'h-20 w-24')}>
            <img src={p} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange(photos.filter((_, k) => k !== i))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90" aria-label={`Remove photo ${i + 1}`}><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {photos.length < max && (
          <button type="button" onClick={() => ref.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}
            className={clsx('grid place-items-center rounded-lg border-2 border-dashed border-line text-slate hover:border-ink/40 hover:text-ink', compact ? 'h-9 px-2.5' : 'h-20 w-24')} disabled={busy}>
            <span className={clsx('flex items-center gap-1 text-xs font-medium', !compact && 'flex-col')}><ImagePlus className={compact ? 'h-4 w-4' : 'h-5 w-5'} />{busy ? 'Adding…' : label}</span>
          </button>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = '' }} aria-label={label} />
      {!compact && <p className="mt-1.5 text-xs text-slate">Up to {max} photos. Taking a photo on a phone works too.</p>}
      {err && <p className="mt-1 text-sm text-bad" role="alert">{err}</p>}
    </div>
  )
}

export function Toasts() {
  const toasts = useManage((s) => s.toasts)
  return (
    <div className="fixed z-[90] bottom-6 left-1/2 -translate-x-1/2 flex flex-col gap-2 w-[min(92vw,420px)]" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="flex items-start gap-3 rounded-xl bg-ink text-white px-4 py-3 shadow-float animate-rise">
          {t.tone === 'warn' ? <AlertTriangle className="h-5 w-5 text-brass-light shrink-0" /> : <CheckCircle2 className="h-5 w-5 text-brass-light shrink-0" />}
          <span className="text-[15px] leading-snug">{t.text}</span>
        </div>
      ))}
    </div>
  )
}

export const Ago = ({ at }) => <span title={fmtDateTime(at)}>{ago(at)}</span>

/** Small hook: re-render every minute so waiting timers stay fresh. */
export function useTick(ms = 60000) {
  const [, set] = useState(0)
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t) }, [ms])
}

export const Empty = ({ icon: I, title, text, action }) => (
  <div className="card flex flex-col items-center text-center px-6 py-12">
    {I && <I className="h-9 w-9 text-slate" strokeWidth={1.5} />}
    <h3 className="mt-3 text-lg font-semibold">{title}</h3>
    {text && <p className="mt-1 max-w-sm text-slate">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
)
