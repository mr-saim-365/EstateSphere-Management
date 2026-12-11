import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import clsx from 'clsx'

/**
 * Custom select used across the back office.
 *
 * variant "pill"  – looks like the status badge itself (listing status, lead stage)
 * variant "field" – an outlined control for filters and forms, optional `prefix` ("Source")
 *
 * options: [{ value, label, hint?, dot?, pill?, count?, avatar?, disabled? }]
 * The menu is portalled and positioned against the viewport, so it is never clipped by a scrolling table,
 * and it opens upwards when there is no room below.
 */
export default function StatusMenu({ value, options, onChange, label, variant = 'pill', prefix, block = false, size = 'sm', id: fieldId }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [pos, setPos] = useState(null)
  const btn = useRef(null)
  const menu = useRef(null)
  const id = useId()
  const cur = options.find((o) => o.value === value) || options[0]
  const rich = options.some((o) => o.hint)

  const place = () => {
    const r = btn.current.getBoundingClientRect()
    const width = Math.max(r.width, rich ? 288 : 220)
    const h = menu.current?.offsetHeight || options.length * (rich ? 56 : 40) + 16
    const up = window.innerHeight - r.bottom < h + 12 && r.top > h + 12
    setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), top: up ? r.top - h - 6 : r.bottom + 6, width })
  }
  useLayoutEffect(() => { if (open) place() }, [open]) // eslint-disable-line
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!menu.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false) }
    const reflow = () => place()
    document.addEventListener('mousedown', close)
    window.addEventListener('scroll', reflow, true)
    window.addEventListener('resize', reflow)
    return () => { document.removeEventListener('mousedown', close); window.removeEventListener('scroll', reflow, true); window.removeEventListener('resize', reflow) }
  }, [open]) // eslint-disable-line

  const openMenu = () => { setHi(Math.max(0, options.findIndex((o) => o.value === value))); setOpen(true) }
  const pick = (o) => { setOpen(false); btn.current?.focus(); if (!o.disabled && o.value !== value) onChange(o.value) }
  const move = (d) => {
    let i = hi
    for (let n = 0; n < options.length; n++) { i = (i + d + options.length) % options.length; if (!options[i].disabled) break }
    setHi(i)
  }
  const onKey = (e) => {
    if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu(); return }
    if (!open) return
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
    if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(options[hi]) }
    if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
  }

  const trigger = variant === 'pill'
    ? clsx('group inline-flex items-center gap-2 rounded-lg font-semibold transition-colors ring-1 ring-inset ring-transparent hover:ring-current/25 whitespace-nowrap',
      size === 'md' ? 'h-9 pl-3 pr-2.5 text-[15px]' : 'h-8 pl-2.5 pr-2 text-sm', cur.pill, open && 'ring-current/30')
    : clsx('group inline-flex items-center gap-2 rounded-[10px] border bg-white text-ink transition-colors whitespace-nowrap',
      size === 'md' ? 'h-11 px-3.5 text-[15px]' : 'h-9 px-3 text-sm', block && 'w-full',
      open ? 'border-ink' : 'border-line hover:border-ink/30',
      value && prefix ? 'font-semibold' : 'font-medium')

  return (
    <>
      <button ref={btn} id={fieldId} type="button" onClick={() => (open ? setOpen(false) : openMenu())} onKeyDown={onKey}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={`${label}: ${cur.label}`}
        className={trigger}>
        {cur.dot && <span className={clsx('h-2 w-2 rounded-full shrink-0', cur.dot)} aria-hidden />}
        {cur.avatar}
        {prefix && <span className="font-normal text-slate">{prefix}</span>}
        <span className={clsx('truncate', block && 'flex-1 text-left')}>{cur.label}</span>
        <ChevronDown className={clsx('h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:opacity-100', open && 'rotate-180')} aria-hidden />
      </button>
      {open && createPortal(
        <ul ref={menu} id={id} role="listbox" aria-label={label} tabIndex={-1} onKeyDown={onKey}
          style={{ position: 'fixed', left: pos?.left ?? -9999, top: pos?.top ?? -9999, width: pos?.width }}
          className="z-[95] max-h-[min(420px,70vh)] overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-float animate-fade">
          {options.map((o, i) => {
            const selected = o.value === value
            return (
              <li key={String(o.value)} role="option" aria-selected={selected} aria-disabled={o.disabled || undefined}
                onMouseEnter={() => !o.disabled && setHi(i)} onMouseDown={(e) => { e.preventDefault(); pick(o) }}
                className={clsx('flex gap-3 rounded-lg px-2.5', rich ? 'items-start py-2' : 'items-center py-2', o.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer', i === hi && !o.disabled && 'bg-mist')}>
                {o.dot && <span className={clsx('h-2 w-2 rounded-full shrink-0', rich && 'mt-1.5', o.dot)} aria-hidden />}
                {o.avatar}
                <span className="flex-1 min-w-0">
                  <span className={clsx('block text-[15px] text-ink truncate', selected || rich ? 'font-semibold' : 'font-medium')}>{o.label}</span>
                  {o.hint && <span className="block text-[13px] leading-snug text-slate">{o.hint}</span>}
                </span>
                {o.count != null && <span className="num text-sm text-slate">{o.count}</span>}
                {selected && <Check className={clsx('h-4 w-4 text-ink shrink-0', rich && 'mt-0.5')} aria-hidden />}
              </li>
            )
          })}
        </ul>,
        document.body,
      )}
    </>
  )
}
