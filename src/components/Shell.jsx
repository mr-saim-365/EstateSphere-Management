import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Building2, Users, UserRound, FileSignature, Wallet, Wrench, HardHat, ClipboardCheck, Receipt, MessageSquare, FolderOpen,
  BarChart3, Settings, Bell, LogOut, Menu, X, Search, RotateCcw, Home, PlusCircle, ListChecks, LifeBuoy, FileText, BadgeCheck, Briefcase,
} from 'lucide-react'
import clsx from 'clsx'
import { Avatar, Logo } from './ui'
import { useManage } from '../store'
import { Toasts } from './kit'
import { unitById, propertyById, tenantById, ownerById, vendorById } from '../lib/calc'
import { ago } from '../lib/format'

const NAV = {
  manager: [
    ['/', 'Dashboard', LayoutDashboard, true], ['/properties', 'Properties and units', Building2], ['/tenants', 'Tenants', Users],
    ['/owners', 'Owners', UserRound], ['/leases', 'Leases', FileSignature], ['/rent', 'Rent and payments', Wallet],
    ['/work-orders', 'Work orders', Wrench], ['/vendors', 'Vendors', HardHat], ['/inspections', 'Inspections', ClipboardCheck],
    ['/expenses', 'Expenses', Receipt], ['/messages', 'Messages', MessageSquare], ['/documents', 'Documents', FolderOpen],
    ['/reports', 'Reports', BarChart3], ['/settings', 'Settings', Settings],
  ],
  tenant: [
    ['/tenant', 'Home', Home, true], ['/tenant/rent', 'Rent', Wallet], ['/tenant/requests/new', 'New request', PlusCircle],
    ['/tenant/requests', 'My requests', ListChecks, true], ['/tenant/messages', 'Messages and notices', MessageSquare],
    ['/tenant/documents', 'My documents', FolderOpen], ['/tenant/lease', 'Lease', FileSignature], ['/tenant/help', 'Ask a question', LifeBuoy],
  ],
  owner: [
    ['/owner', 'Home', Home, true], ['/owner/properties', 'Property performance', Building2], ['/owner/statements', 'Monthly statements', FileText],
    ['/owner/approvals', 'Approvals', BadgeCheck], ['/owner/documents', 'Documents and messages', FolderOpen],
  ],
  vendor: [['/vendor', 'My jobs', Briefcase, true]],
}
const ROLE_LABEL = { manager: 'Property manager', tenant: 'Tenant', owner: 'Owner', vendor: 'Vendor' }

export function useMe() {
  const s = useManage()
  const se = s.session
  if (!se) return null
  if (se.role === 'manager') return { name: s.settings.managerName, tone: '#2E6F8E', key: 'manager', sub: s.settings.companyName }
  if (se.role === 'tenant') { const t = tenantById(s, se.id); return { name: t.name, tone: '#4F6D74', key: `tenant:${t.id}`, sub: `${unitById(s, t.unitId).label}, ${propertyById(s, unitById(s, t.unitId).propertyId).name}` } }
  if (se.role === 'owner') { const o = ownerById(s, se.id); return { name: o.name, tone: o.tone, key: `owner:${o.id}`, sub: 'Owner' } }
  const v = vendorById(s, se.id); return { name: v.name, tone: '#85601F', key: `vendor:${v.id}`, sub: v.trades.join(', ') }
}

export default function Shell({ role }) {
  const session = useManage((s) => s.session)
  const threads = useManage((s) => s.threads)
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  useEffect(() => { setMenu(false) }, [loc.pathname])
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (session.role !== role) return <Navigate to={session.role === 'manager' ? '/' : `/${session.role}`} replace />
  const unread = role === 'manager' ? threads.reduce((a, t) => a + (t.unread || 0), 0) : 0
  const Nav = () => (
    <nav className="flex flex-col gap-0.5" aria-label="Manage">
      {NAV[role].map(([to, label, I, end]) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => clsx('flex items-center gap-3 rounded-lg px-3 h-10 text-[15px] font-medium transition-colors', isActive ? 'bg-white/14 text-white' : 'text-white/70 hover:text-white hover:bg-white/6')}>
          <I className="h-[18px] w-[18px]" />{label}
          {to === '/messages' && unread > 0 && <span className="num ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1.5 text-xs font-bold text-ink">{unread}</span>}
        </NavLink>
      ))}
    </nav>
  )
  return (
    <div className="min-h-screen bg-stone">
      <ManageBanner />
      <div className="flex">
        <aside className="hidden lg:flex sticky top-0 h-screen w-64 shrink-0 flex-col bg-mng-dark px-3 py-5 overflow-y-auto">
          <Link to={role === 'manager' ? '/' : `/${role}`} className="px-3"><Logo light small /></Link>
          <p className="px-3 mt-1 text-xs text-white/60">{ROLE_LABEL[role]} {role === "manager" ? "workspace" : "portal"}</p>
          <div className="mt-6"><Nav /></div>
        </aside>
        {menu && (
          <div className="lg:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="absolute inset-0 bg-ink/50" onClick={() => setMenu(false)} />
            <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-mng-dark px-3 py-5 animate-fade">
              <div className="flex items-center justify-between px-3"><Logo light small /><button onClick={() => setMenu(false)} className="text-white" aria-label="Close menu"><X /></button></div>
              <div className="mt-6"><Nav /></div>
            </aside>
          </div>
        )}
        <div className="flex-1 min-w-0">
          <TopBar role={role} onMenu={() => setMenu(true)} />
          <main className={clsx('px-4 sm:px-6 lg:px-8 py-6', role === 'manager' ? 'max-w-[1500px]' : 'max-w-5xl')}><Outlet /></main>
        </div>
      </div>
      {/* phone tab bar for portals */}
      {role !== 'manager' && role !== 'vendor' && (
        <nav className="lg:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]" aria-label="Quick links">
          {NAV[role].slice(0, 4).map(([to, label, I, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => clsx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', isActive ? 'text-mng' : 'text-slate')}><I className="h-5 w-5" />{label.split(' ')[0]}</NavLink>
          ))}
        </nav>
      )}
      {role !== 'manager' && role !== 'vendor' && <div className="lg:hidden h-16" />}
      <Toasts />
    </div>
  )
}

export function ManageBanner() {
  const reset = useManage((s) => s.resetDemo)
  return (
    <div className="bg-[#123a4c] text-white/80 text-[13px]">
      <div className="flex items-center justify-between gap-3 h-9 px-4 sm:px-6 lg:px-8">
        <p className="truncate">EstateSphere Manage demonstration. People, units and money are sample data; no real payments are made.</p>
        <button onClick={reset} className="shrink-0 underline underline-offset-2 hover:text-white">Reset demo</button>
      </div>
    </div>
  )
}

function TopBar({ role, onMenu }) {
  const s = useManage()
  const me = useMe()
  const nav = useNavigate()
  const [open, setOpen] = useState(null)
  const [q, setQ] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    const h = (e) => !ref.current?.contains(e.target) && setOpen(null)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const mine = s.notifications.filter((n) => n.for === me.key)
  const unread = mine.filter((n) => !n.read).length
  const results = useMemo(() => (role === 'manager' ? globalSearch(s, q) : []), [q, s, role])
  return (
    <header ref={ref} className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-white/95 backdrop-blur px-4 sm:px-6 lg:px-8">
      <button className="lg:hidden btn btn-ghost btn-sm" onClick={onMenu} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
      {role === 'manager' ? (
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate" />
          <input className="field h-10 pl-9" placeholder="Search units, tenants, owners, work orders" value={q} onChange={(e) => { setQ(e.target.value); setOpen('search') }} onFocus={() => setOpen('search')} aria-label="Search everything" />
          {open === 'search' && q.length > 1 && (
            <div className="absolute mt-1.5 w-full max-h-[70vh] overflow-y-auto rounded-xl border border-line bg-white py-2 shadow-float">
              {results.length === 0 && <p className="px-4 py-3 text-sm text-slate">Nothing matches “{q}”.</p>}
              {results.map((g) => (
                <div key={g.group} className="py-1">
                  <p className="px-4 py-1 text-xs font-semibold text-slate">{g.group}</p>
                  {g.items.map((it) => <button key={it.to + it.label} onClick={() => { nav(it.to); setQ(''); setOpen(null) }} className="w-full text-left px-4 py-2 hover:bg-mist"><span className="font-medium">{it.label}</span>{it.sub && <span className="block text-sm text-slate">{it.sub}</span>}</button>)}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : <p className="font-display text-lg font-semibold truncate">{me.sub}</p>}
      <div className="ml-auto flex items-center gap-1.5">
        <div className="relative">
          <button className="btn btn-ghost btn-sm relative" onClick={() => setOpen(open === 'bell' ? null : 'bell')} aria-label={`Notifications, ${unread} unread`} aria-expanded={open === 'bell'}>
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="num absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white">{unread}</span>}
          </button>
          {open === 'bell' && (
            <div className="absolute right-0 mt-2 w-[min(92vw,370px)] rounded-xl border border-line bg-white shadow-float">
              <div className="flex items-center justify-between px-4 py-3 border-b border-line"><p className="font-semibold">Notifications</p><button onClick={() => s.markAllRead(me.key)} className="text-sm text-slate hover:text-ink">Mark all read</button></div>
              <ul className="max-h-96 overflow-y-auto">
                {mine.length === 0 && <li className="px-4 py-6 text-center text-slate">You are all caught up.</li>}
                {mine.slice(0, 15).map((n) => (
                  <li key={n.id}><button onClick={() => { s.markRead(n.id); setOpen(null); n.link && nav(n.link) }} className={clsx('w-full text-left px-4 py-3 hover:bg-mist flex gap-3', !n.read && 'bg-mng-light/40')}>
                    <span className={clsx('mt-1.5 h-2 w-2 rounded-full shrink-0', n.read ? 'bg-transparent' : 'bg-mng')} />
                    <span><span className="block text-[15px] leading-snug">{n.text}</span><span className="text-xs text-slate">{ago(n.at)}</span></span>
                  </button></li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => setOpen(open === 'me' ? null : 'me')} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-mist" aria-expanded={open === 'me'} aria-label="Account menu">
            <Avatar agent={me} size={34} />
            <span className="hidden sm:block text-left leading-tight"><span className="block text-sm font-semibold">{me.name}</span><span className="block text-xs text-slate">{ROLE_LABEL[role]}</span></span>
          </button>
          {open === 'me' && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-line bg-white py-1.5 shadow-float">
              <button onClick={() => { s.logout(); nav('/login') }} className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-mist text-left"><Users className="h-4 w-4" />Switch demo user</button>
              <button onClick={() => { s.resetDemo(); setOpen(null) }} className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-mist text-left"><RotateCcw className="h-4 w-4" />Reset demo data</button>
              <button onClick={() => { s.logout(); nav('/login') }} className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-mist text-left"><LogOut className="h-4 w-4" />Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

/** FND-06: one search across everything the manager can see, grouped by type. */
function globalSearch(s, q) {
  const n = q.toLowerCase().trim()
  if (n.length < 2) return []
  const has = (...xs) => xs.filter(Boolean).join(' ').toLowerCase().includes(n)
  const groups = [
    { group: 'Properties', items: s.properties.filter((p) => has(p.name, p.area, p.city, p.address)).map((p) => ({ label: p.name, sub: `${p.area}, ${p.city}`, to: `/properties/${p.id}` })) },
    { group: 'Units', items: s.units.filter((u) => has(u.label, u.type, propertyById(s, u.propertyId).name)).map((u) => ({ label: `${u.label}, ${propertyById(s, u.propertyId).name}`, sub: u.type, to: `/units/${u.id}` })) },
    { group: 'Tenants', items: s.tenants.filter((t) => has(t.name, t.phone, t.email, t.contact)).map((t) => ({ label: t.name, sub: unitById(s, t.unitId)?.label, to: `/tenants/${t.id}` })) },
    { group: 'Owners', items: s.owners.filter((o) => has(o.name, o.email, o.phone)).map((o) => ({ label: o.name, sub: o.city, to: `/owners/${o.id}` })) },
    { group: 'Work orders', items: s.workOrders.filter((w) => has(w.id, w.title, w.category)).map((w) => ({ label: `${w.id}: ${w.title}`, sub: `${w.status}, ${unitById(s, w.unitId)?.label}`, to: `/work-orders/${w.id}` })) },
    { group: 'Vendors', items: s.vendors.filter((v) => has(v.name, v.contact, ...v.trades)).map((v) => ({ label: v.name, sub: v.trades.join(', '), to: `/vendors?v=${v.id}` })) },
    { group: 'Documents', items: s.documents.filter((d) => has(d.name, d.category)).map((d) => ({ label: d.name, sub: d.category, to: '/documents' })) },
  ]
  return groups.map((g) => ({ ...g, items: g.items.slice(0, 5) })).filter((g) => g.items.length)
}
