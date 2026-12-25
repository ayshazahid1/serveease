import { Component, useEffect, useState } from 'react'
import { Link, NavLink, useLocation, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useStore } from './store'
import { Home, Provider, About, Banner } from './pages/Public'
import { Customer, ProviderDash, Admin } from './pages/Dashboards'

const home = { customer: '/customer', provider: '/provider', admin: '/admin' }
const Guard = ({ is, children }) => useStore().role === is ? children : <Navigate to="/login" />

// Demo accounts live in this browser only. A real site needs a backend for this.
const demo = [{ login: 'customer@serveease.com', password: 'customer123', role: 'customer', id: 1 }, { login: 'admin@serveease.com', password: 'admin123', role: 'admin' }, { login: 'ahmed@serveease.com', password: 'ahmed123', role: 'provider', pid: 1 }]
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('')

function Login({ signup }) {
  const { db, add, setRole, setMsg } = useStore(), go = useNavigate()
  const [busy, setBusy] = useState(false)
  const submit = async e => {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(e.target))
    const login = v.login.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(login)) return setMsg('Enter a valid email address')
    if (signup && !/^\+?\d{10,15}$/.test(v.phone.replace(/[\s-]/g, ''))) return setMsg('Enter a valid phone number')
    const accounts = db.accounts || []
    setBusy(true)
    const password = await hash(v.password).finally(() => setBusy(false))
    let user = accounts.find(a => a.login === login)
    const built = demo.find(a => a.login === login)
    if (signup) {
      if (user || built) return setMsg('This account already exists. Please log in.')
      if (v.password.length < 8) return setMsg('Password must be at least 8 characters')
      const id = Date.now(), name = v.name.trim()
      if (!name) return setMsg('Enter your name')
      user = { id, login, phone: v.phone, password, role: v.role, pid: v.role === 'provider' ? id : undefined }
      add('accounts', user)
      add(v.role === 'provider' ? 'providers' : 'users', v.role === 'provider' ? { id, name, status: 'pending' } : { id, name, active: true })
      setMsg('Your account has been created. Please log in.'); return go('/login')
    } else if (built && v.password === built.password) user = built
    else if (!user || user.password !== password) return setMsg('Wrong email or password')
    if (db.users.some(u => u.id === user.id && !u.active)) return setMsg('This account is deactivated')
    sessionStorage.setItem('se-pid', user.pid || '')
    sessionStorage.setItem('se-uid', user.id || '')
    setRole(user.role); setMsg('Logged in'); go(user.role === 'customer' ? '/' : home[user.role])
  }
  return <form key={signup ? 'up' : 'in'} onSubmit={submit} className="max-w-sm mx-auto flex flex-col gap-4 bg-white rounded-2xl shadow-xl p-8">
    {signup && <label className="flex flex-col gap-1">Full name<input name="name" required autoComplete="name" /></label>}
    <label className="flex flex-col gap-1">Email<input name="login" type="email" required autoComplete="username" /></label>
    {signup && <label className="flex flex-col gap-1">Phone number<input name="phone" type="tel" required autoComplete="tel" /></label>}
    <label className="flex flex-col gap-1">Password<input name="password" type="password" required autoComplete={signup ? 'new-password' : 'current-password'} /></label>
    {signup && <label className="flex flex-col gap-1">Account type<select name="role"><option value="customer">Customer</option><option value="provider">Provider</option></select></label>}
    <button disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
    <p className="text-center">{signup ? 'Already have an account?' : 'No account?'} <Link className="text-brand underline" to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Sign up'}</Link></p>
  </form>
}

class Safe extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <p className="wrap pt-40 pb-20 text-center">Something went wrong. Please refresh the page.</p> : this.props.children }
}
const Page = ({ title, sub, children }) => <><Banner title={title} sub={sub} /><div className="wrap py-16">{children}</div></>

export default function App() {
  const { role, setRole, msg, setMsg } = useStore(), { pathname } = useLocation(), go = useNavigate()
  const [solid, setSolid] = useState(false)
  useEffect(() => { const f = () => setSolid(window.scrollY > 40); f(); addEventListener('scroll', f); return () => removeEventListener('scroll', f) }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    if (!msg) return
    const timer = setTimeout(() => setMsg(''), 6000) // hide after 6 seconds
    return () => clearTimeout(timer)
  }, [msg])
  const link = ({ isActive }) => `border-b-4 pb-1 transition hover:text-sun ${isActive ? 'text-sun border-sun' : 'border-transparent'}`
  return <>
    <header className={`fixed inset-x-0 top-0 z-10 transition ${solid ? 'bg-white text-ink shadow-lg' : 'text-white border-b border-white/10'}`}><nav className="wrap py-4 flex flex-wrap gap-x-6 gap-y-2 items-center font-nav text-lg">
      <Link to="/" className="font-display font-extrabold text-2xl mr-auto">Serve<span className="text-sun">Ease</span></Link>
      {role && <><NavLink end className={link} to="/">Home</NavLink><NavLink end className={link} to="/about">About Us</NavLink></>}
      {role ? <><NavLink end className={link} to={home[role]}>Dashboard</NavLink><button onClick={() => { go('/login'); setRole(null); setMsg('') }}>Log out</button></> : <NavLink end className={link} to="/login">Log in</NavLink>}
    </nav></header>
    <main><Safe key={pathname}>
      {msg && <div role="status" className={`fixed bottom-4 inset-x-4 sm:left-auto z-20 ${/^(Enter|Wrong|This|Password|Choose|409)/.test(msg) ? 'border-red-500' : 'border-sun'} border-l-8 bg-ink text-white p-3 pl-5 rounded-2xl shadow-lg flex gap-4 items-center justify-between`}>{msg}<button onClick={() => setMsg('')}>Close</button></div>}
      {!role && !['/login', '/signup'].includes(pathname) ? <Navigate to="/login" replace /> :
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/providers/:id" element={<Page title="Book a service"><Provider /></Page>} />
        <Route path="/login" element={<Page title="Welcome to ServeEase" sub="Trusted home services at clear prices. Log in to book your next service."><Login /></Page>} />
        <Route path="/signup" element={<Page title="Join ServeEase" sub="Create your account to book services or to offer your own."><Login signup /></Page>} />
        <Route path="/customer" element={<Guard is="customer"><Page title="My bookings"><Customer /></Page></Guard>} />
        <Route path="/provider" element={<Guard is="provider"><Page title="Provider dashboard"><ProviderDash /></Page></Guard>} />
        <Route path="/admin" element={<Guard is="admin"><Page title="Admin dashboard"><Admin /></Page></Guard>} />
        <Route path="*" element={<Page title="Page not found"><Link className="pill" to="/">Go home</Link></Page>} />
      </Routes>}
    </Safe></main>
    <footer className="bg-ink text-white/70 pt-16 pb-6"><div className="wrap grid sm:grid-cols-3 gap-8">
      <div><b className="text-2xl text-white">Serve<span className="text-sun">Ease</span></b><p className="mt-3">Local services, clear prices.</p></div>
      <div className="flex flex-col gap-2"><b className="text-white">Company</b><Link to="/about">About Us</Link><Link to="/">Services</Link><Link to="/login">Log in</Link></div>
      <div><b className="text-white">How payment works</b><p className="mt-2">Pay the provider after the service.</p></div>
    </div><p className="wrap mt-10 pt-4 border-t border-white/10 text-center text-sm">ServeEase</p></footer></>
}
