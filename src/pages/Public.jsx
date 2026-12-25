import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store'

// Photo from public/images/workers/<provider id>.jpg; shows the initial if the file is missing
const Photo = ({ id, name, size = 'size-14' }) => <span className={`${size} relative shrink-0 rounded-full overflow-hidden bg-sun grid place-items-center font-semibold`}>{name[0]}<img src={`/images/workers/${id}.jpg`} alt="" className="absolute inset-0 size-full object-cover object-top" onError={e => e.target.remove()} /></span>

export const Banner = ({ title, sub }) => <section style={{ backgroundImage: 'linear-gradient(#0e5ca6e6, #0e5ca6e6), url(/images/hero.jpg)' }} className="bg-cover bg-center text-white text-center pt-40 pb-24 px-4"><h1 className="!font-semibold !mb-0">{title}</h1>{sub && <p className="max-w-xl mx-auto mt-3">{sub}</p>}</section>

function Stats() {
  const { db } = useStore(), ok = db.providers.filter(p => p.status === 'approved')
  const items = [[ok.length, 'Approved providers'], [db.services.length, 'Services listed'], [db.categories.length, 'Categories'], [new Set(db.services.map(s => s.area)).size, 'Areas covered']]
  return <section className="bg-brand text-white mt-20 py-16"><div className="wrap grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">{items.map(([n, t]) => <div key={t}><b className="text-5xl">{n}</b><p className="mt-2">{t}</p></div>)}</div></section>
}

const Why = () => <section className="bg-white py-20"><div className="wrap">
  <div className="title"><h2>Why choose us</h2></div>
  <div className="grid sm:grid-cols-3 gap-4">{[['Approved providers', 'An admin approves each provider before their services are listed.'], ['Clear prices', 'You see the price before you request a booking.'], ['Pay afterwards', 'You pay the provider after the service is done.']].map(([t, d]) => <div key={t} className="feature"><h3 className="text-xl mb-2">{t}</h3><p>{d}</p></div>)}</div>
</div></section>

export function About() {
  const { db } = useStore()
  return <><Banner title="About Us" />
    <section className="wrap py-20 grid md:grid-cols-2 gap-10 items-center">
      <img src="/images/hero.jpg" alt="" className="rounded-lg shadow-2xl w-full" />
      <div><h2 className="!text-3xl !mt-0">Local services, clear prices</h2>
        <p className="mb-4">ServeEase connects households with local electricians, plumbers, cleaners and other service providers.</p>
        <p className="mb-6">Compare providers, pick a free time slot and request a booking. You can follow its status, leave a review or file a complaint.</p>
        <Link to="/" className="pill">Browse services</Link></div>
    </section>
    <section className="wrap pb-4"><div className="title"><h2>Our providers</h2></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{db.providers.filter(p => p.status === 'approved').slice(0, 8).map(p => <Link key={p.id} to={`/providers/${p.id}`} className="feature flex flex-col items-center gap-3"><Photo id={p.id} name={p.name} size="size-28 text-3xl" /><b>{p.name}</b><span className="text-sm">{db.services.find(s => s.pid === p.id)?.category}</span></Link>)}</div>
    </section>
    <Stats /><Why />
  </>
}

export function Home() {
  const { db } = useStore()
  const [f, setF] = useState({ q: '', cat: '', area: '', max: '' }), [page, setPage] = useState(1)
  const toList = () => document.getElementById('services').scrollIntoView({ behavior: 'smooth' })
  const set = k => e => { setF({ ...f, [k]: e.target.value }); setPage(1) }
  const list = db.services.filter(s => s.active !== false && db.providers.find(p => p.id === s.pid).status === 'approved'
    && `${s.title} ${s.category} ${s.description || ''}`.toLowerCase().includes(f.q.toLowerCase()) && (!f.cat || s.category === f.cat)
    && (!f.area || s.area === f.area) && (!f.max || s.price <= +f.max))
  const pages = Math.max(1, Math.ceil(list.length / 6))
  return <>
    <section style={{ backgroundImage: 'linear-gradient(#0009, #0009), url(/images/hero.jpg)' }} className="min-h-[750px] bg-cover bg-center text-white text-center pt-60 px-4">
      <h1 className="!text-4xl sm:!text-6xl !font-bold uppercase max-w-4xl mx-auto">Home services you can trust</h1>
      <p className="mb-7">Compare approved providers, see prices upfront and book a time that suits you.</p>
      <div className="flex flex-wrap justify-center gap-2 text-ink"><input aria-label="Search services" placeholder="What do you need?" value={f.q} onChange={set('q')} /><button className="pill" onClick={toList}>Find a service</button></div>
    </section>
    <section className="wrap relative -mt-32"><div className="bg-white rounded-lg shadow-2xl p-5 sm:p-14">
      <div className="title"><h2>What we do</h2><p>Choose a category to see providers and prices.</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">{db.categories.map(c => <button key={c} className="feature" onClick={() => { setF({ ...f, cat: c }); setPage(1); toList() }}>{c}</button>)}</div>
    </div></section>
    <Stats />
    <section id="services" className="wrap py-20 scroll-mt-16">
    <div className="title"><h2>Our services</h2><p>Pay the provider after the service.</p></div>
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
      <input aria-label="Search" placeholder="Search a service" value={f.q} onChange={set('q')} />
      <select aria-label="Category" value={f.cat} onChange={set('cat')}><option value="">All services</option>{db.categories.map(c => <option key={c}>{c}</option>)}</select>
      <select aria-label="Area" value={f.area} onChange={set('area')}><option value="">All areas</option>{[...new Set(db.services.map(s => s.area))].map(a => <option key={a}>{a}</option>)}</select>
      <input aria-label="Maximum price" type="number" min="0" placeholder="Max price (Rs)" value={f.max} onChange={set('max')} />
    </div>
    {!list.length && <p>No services match. Try removing a filter.</p>}
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">{list.slice((page - 1) * 6, page * 6).map(s => { const name = db.providers.find(p => p.id === s.pid).name; return <article key={s.id} className="row !flex-col !items-stretch hover:-translate-y-1">
      <span className="badge self-start">{s.category}</span>
      <h3 className="text-xl">{s.title}</h3>
      <div className="flex gap-3 items-center"><Photo id={s.pid} name={name} /><p>{name}<br /><span className="text-sm text-ink/60">{s.area}</span></p></div>
      <b className="text-2xl font-display">Rs {s.price.toLocaleString()}</b>
      <Link className="bg-brand text-white text-center rounded-xl py-2.5 font-semibold" to={`/providers/${s.pid}`}>View and book</Link>
    </article> })}</div>
    <div className="flex gap-3 items-center justify-center"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>Page {page} of {pages}<button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>
    </section>
    <Why />
  </>
}

export function Provider() {
  const { db, role, book } = useStore(), pid = +useParams().id
  const [serviceId, setService] = useState(''), [slotId, setSlot] = useState(null), [address, setAddress] = useState(''), [note, setNote] = useState('')
  const p = db.providers.find(x => x.id === pid && x.status === 'approved')
  if (!p) return <p>Provider not found.</p>
  const services = db.services.filter(s => s.pid === pid && s.active !== false), reviews = db.reviews.filter(r => r.pid === pid)
  const service = services.find(s => s.id === +serviceId) || services[0]
  const slots = db.slots.filter(s => s.pid === pid && !s.booked && new Date(`${s.date}T${s.start}`) > new Date())
  return <><div className="flex gap-4 items-center"><Photo id={p.id} name={p.name} size="size-24 text-3xl" /><h1 className="!mb-0">{p.name}</h1></div>
    {(p.bio || p.city) && <p className="mt-4">{p.bio} {p.experience && `${p.experience} years of experience.`} {p.city}</p>}
    <p className="mt-2">{reviews.length ? `Rating ${(reviews.reduce((t, r) => t + r.rating, 0) / reviews.length).toFixed(1)}/5` : 'No rating yet'}</p>
    <h2>Service</h2>
    <select value={service?.id} onChange={e => setService(e.target.value)}>{services.map(s => <option key={s.id} value={s.id}>{s.title}, Rs {s.price}, {s.area}</option>)}</select>
    {service?.description && <p className="mt-2">{service.description}</p>}{service?.duration && <p>Takes about {service.duration} minutes.</p>}
    <h2>Free slots</h2>
    <div className="flex flex-wrap gap-2">{slots.map(s => <button key={s.id} aria-pressed={slotId === s.id} className={slotId === s.id ? '!bg-sun !text-ink' : ''} onClick={() => setSlot(s.id)}>{s.date}, {s.start}–{s.end}</button>)}{!slots.length && <p>No free slots right now.</p>}</div>
    <div className="flex flex-wrap gap-2 mt-4"><input placeholder="Your address" value={address} onChange={e => setAddress(e.target.value)} />
      <input placeholder="Notes (optional)" value={note} onChange={e => setNote(e.target.value)} />
      <button disabled={role !== 'customer' || !slotId || !address.trim() || !service} onClick={() => { book(service, slotId, address, note); setSlot(null) }}>Request booking</button></div>
    {role !== 'customer' && <p className="mt-2">Log in as a customer to book.</p>}
    <p className="mt-2">Pay the provider after the service.</p>
    <h2>Reviews</h2>{reviews.map(r => <div key={r.id} className="row">{r.rating}/5 {r.comment}</div>)}{!reviews.length && <p>No reviews yet.</p>}
  </>
}
