import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Avatar, Logo } from '../components/ui'
import { useManage } from '../store'
import { ManageBanner } from '../components/Shell'
import { Toasts } from '../components/kit'

const DEMO = [
  { role: 'manager', id: null, name: 'Sadia Karim', email: 'sadia@estatesphere.demo', tone: '#2E6F8E', what: 'Property manager. Runs the whole portfolio.', short: 'Property manager' },
  { role: 'tenant', id: 't-hira', name: 'Hira Shahid', email: 'hira.shahid@example.com', tone: '#4F6D74', what: 'Tenant, Apartment 3B, Gulberg Heights. Sees only her own home.', short: 'Tenant, Apartment 3B' },
  { role: 'owner', id: 'o-nadeem', name: 'Nadeem Akhtar', email: 'nadeem.akhtar@example.com', tone: '#4F6D74', what: 'Owner of Gulberg Heights and 40% of House 14-C.', short: 'Owner' },
  { role: 'vendor', id: 'v-rafiq', name: 'Rafiq Plumbing Services', email: 'rafiq@example.com', tone: '#85601F', what: 'Plumber. Sees only the jobs assigned to him.', short: 'Vendor, plumber' },
]

export default function ManageLogin() {
  const s = useManage()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState(DEMO[0].email)
  const [pw, setPw] = useState('demo1234')
  const [err, setErr] = useState('')
  const home = (se) => (se.role === 'manager' ? '/' : `/${se.role}`)
  const go = (se) => {
    s.login(se)
    const from = loc.state?.from
    nav(from && (se.role === 'manager' ? !/^\/(tenant|owner|vendor)/.test(from) : from.startsWith(home(se))) ? from : home(se), { replace: true })
  }
  const submit = (e) => {
    e.preventDefault()
    const m = email.trim().toLowerCase()
    if (!m || !pw) return setErr('Enter your email and password.')
    const d = DEMO.find((x) => x.email === m)
    const t = s.tenants.find((x) => x.email === m)
    const o = s.owners.find((x) => x.email === m)
    if (d) return go({ role: d.role, id: d.id })
    if (t) return go({ role: 'tenant', id: t.id })
    if (o) return go({ role: 'owner', id: o.id })
    setErr('We could not find that email in the demo. Use one of the quick demo accounts.')
  }
  return (
    <div className="min-h-screen flex flex-col bg-stone">
      <ManageBanner />
      <div className="flex-1 grid lg:grid-cols-2">
        <div className="hidden lg:flex relative bg-mng-dark overflow-hidden">
          <img src="/media/t-city/ext-building.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-mng-dark via-mng-dark/80 to-mng-dark/10" />
          <div className="relative mt-auto w-full p-10 xl:p-12 text-white">
            <Logo light />
            <p className="mt-4 max-w-md font-display text-2xl xl:text-3xl font-semibold leading-tight">Repairs, rent and owner reports, all in one place.</p>
            <p className="mt-8 text-sm font-semibold text-white/80">Quick demo sign-in</p>
            <ul className="mt-3 grid grid-cols-2 gap-2.5 max-w-xl">
              {DEMO.map((d) => (
                <li key={d.role}><button onClick={() => go({ role: d.role, id: d.id })} title={d.what} className="w-full flex items-center gap-3 rounded-xl bg-white/10 border border-white/15 px-3 py-2.5 text-left backdrop-blur-sm hover:bg-white/20 transition-colors">
                  <Avatar agent={d} size={34} className="ring-2 ring-white/30" />
                  <span className="min-w-0"><span className="block font-semibold truncate">{d.name}</span><span className="block text-xs text-white/70 truncate">{d.short}</span></span>
                </button></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex items-center justify-center p-6 lg:p-10">
          <div className="w-full max-w-md">
            <div className="lg:hidden mb-6"><Logo /></div>
            <h1 className="text-2xl xl:text-3xl font-semibold">Sign in to EstateSphere Manage</h1>
            <p className="mt-2 text-slate">Managers, tenants, owners and vendors all sign in here. Each person sees only what belongs to them.</p>
            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <div><label htmlFor="m-em" className="label">Email</label><input id="m-em" className="field" value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} autoComplete="username" /></div>
              <div><label htmlFor="m-pw" className="label">Password</label><input id="m-pw" type="password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
              {err && <p className="text-sm text-bad" role="alert">{err}</p>}
              <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Sign in</button>
              <div className="flex justify-between text-sm">
                <button type="button" onClick={() => s.toast('Password reset link sent to your email (demo).')} className="text-slate hover:text-ink underline underline-offset-2">Forgot password?</button>
                <button type="button" onClick={() => s.toast('Invitations arrive by email. Open the link to set your password (demo).')} className="text-slate hover:text-ink underline underline-offset-2">I have an invitation</button>
              </div>
            </form>
            <div className="lg:hidden mt-8 border-t border-line pt-6">
              <p className="text-sm font-semibold">Quick demo sign-in</p>
              <ul className="mt-3 space-y-2">
                {DEMO.map((d) => (
                  <li key={d.role}><button onClick={() => go({ role: d.role, id: d.id })} className="w-full card flex items-center gap-3 p-3 text-left hover:shadow-lift">
                    <Avatar agent={d} size={38} />
                    <span className="min-w-0"><span className="block font-semibold">{d.name}</span><span className="block text-sm text-slate">{d.what}</span></span>
                  </button></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
      <Toasts />
    </div>
  )
}
