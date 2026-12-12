import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '../components/ui'
import { useManage } from '../store'
import { Toasts } from '../components/kit'
import { findAccount } from '../data/credentials'

export default function ManageLogin() {
  const s = useManage()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const home = (se) => (se.role === 'manager' ? '/' : `/${se.role}`)
  const go = (se) => {
    s.login(se)
    const from = loc.state?.from
    nav(from && (se.role === 'manager' ? !/^\/(tenant|owner|vendor)/.test(from) : from.startsWith(home(se))) ? from : home(se), { replace: true })
  }
  const submit = (e) => {
    e.preventDefault()
    if (!email.trim() || !pw) return setErr('Enter your email and password.')
    const a = findAccount(email, pw)
    if (!a) return setErr('That email and password do not match an account.')
    go({ role: a.role, id: a.id })
  }
  return (
    <div className="min-h-screen flex flex-col bg-stone">
      <div className="flex-1 grid lg:grid-cols-2">
        <div className="hidden lg:flex relative bg-mng-dark overflow-hidden">
          <img src="/media/t-city/ext-building.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-t from-mng-dark via-mng-dark/85 to-mng-dark/20" />
          <div className="relative mt-auto w-full p-10 xl:p-12 text-white">
            <Logo light />
            <p className="mt-4 max-w-md font-display text-2xl xl:text-3xl font-semibold leading-tight">Repairs, rent and owner reports, <span className="text-brass-light">all in one place.</span></p>
            <p className="mt-3 max-w-md text-white/70">One sign-in for managers, tenants, owners and vendors.</p>
          </div>
        </div>
        <div className="flex items-center justify-center p-6 lg:p-10 bg-white">
          <div className="w-full max-w-md">
            <div className="lg:hidden mb-6"><Logo /></div>
            <h1 className="text-2xl xl:text-3xl font-semibold">Sign in to EstateSphere Manage</h1>
            <p className="mt-2 text-slate">Managers, tenants, owners and vendors all sign in here. Each person sees only what belongs to them.</p>
            <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
              <div><label htmlFor="m-em" className="label">Email</label><input id="m-em" type="email" className="field" value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} autoComplete="username" placeholder="you@example.com" /></div>
              <div><label htmlFor="m-pw" className="label">Password</label><input id="m-pw" type="password" className="field" value={pw} onChange={(e) => { setPw(e.target.value); setErr('') }} autoComplete="current-password" /></div>
              {err && <p className="text-sm text-bad" role="alert">{err}</p>}
              <button className="btn w-full bg-mng text-white hover:bg-mng-dark">Sign in</button>
              <div className="flex justify-between text-sm">
                <button type="button" onClick={() => s.toast('Ask your property manager to reset your password.')} className="text-slate hover:text-ink underline underline-offset-2">Forgot password?</button>
                <button type="button" onClick={() => s.toast('Invitations arrive by email. Open the link to set your password.')} className="text-slate hover:text-ink underline underline-offset-2">I have an invitation</button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <Toasts />
    </div>
  )
}
