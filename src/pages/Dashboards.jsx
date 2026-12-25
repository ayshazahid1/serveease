import { Children, useEffect, useState } from 'react'
import { useStore } from '../store'

// every <h2> starts a new tab. data-keys = items to watch for changes, data-new = unread count
function Tabs({ children }) {
  const store = `se-seen-${useStore().role}-${sessionStorage.getItem('se-uid') || sessionStorage.getItem('se-pid') || ''}`
  const tabs = [], [open, setOpen] = useState(0)
  const [seen, setSeen] = useState(() => JSON.parse(localStorage.getItem(store)) || {})
  Children.toArray(children).forEach(c => c.type === 'h2' ? tabs.push({ name: c.props.children, keys: c.props['data-keys'], count: c.props['data-new'], body: [] }) : tabs.at(-1).body.push(c))
  const current = tabs[open], signature = JSON.stringify(current.keys || [])
  useEffect(() => { // opening a tab marks its items as seen
    if (!current.keys) return
    setSeen(old => { const next = { ...old, [current.name]: current.keys }; localStorage.setItem(store, JSON.stringify(next)); return next })
  }, [open, signature])
  return <><div role="tablist" className="flex flex-wrap gap-3 mb-6 border-b border-ink/10 pb-4">{tabs.map((t, i) => {
    const n = t.count ?? (i === open ? 0 : (t.keys || []).filter(k => !seen[t.name]?.includes(k)).length)
    return <button type="button" role="tab" aria-selected={i === open} key={t.name} className={`relative ${i === open ? '!bg-sun !text-ink' : ''}`} onClick={() => setOpen(i)}>{t.name}{n > 0 && <span aria-label="new" className="absolute -top-1 -right-1 size-3 rounded-full bg-red-600 ring-2 ring-white" />}</button>
  })}</div>{current.body}</>
}

function Bookings({ list, children }) {
  const { db, slotOf, allowed, move } = useStore()
  if (!list.length) return <p>No bookings yet.</p>
  return list.map(b => { const s = slotOf(b.slotId); return <div key={b.id} className="row">
    <div><h3>{db.services.find(x => x.id === b.serviceId).title}</h3><p>{s.date}, {s.start}, {b.address}{b.note && `. Note: ${b.note}`}</p><p className="text-sm">History: {b.history.join(', then ')}</p></div>
    <b className="badge" data-s={b.status}>{b.status}</b>
    <div className="flex flex-wrap gap-2">{allowed(b).map(to => <button key={to} onClick={() => move(b, to)}>{{ Accepted: 'Accept', Rejected: 'Reject', Cancelled: 'Cancel', 'In Progress': 'Start work', Completed: 'Complete' }[to]}</button>)}{children?.(b)}</div>
  </div> })
}
function Notes({ who }) {
  const { db, patch } = useStore(), me = +sessionStorage.getItem(who === 'provider' ? 'se-pid' : 'se-uid') || 1
  const n = db.notes.filter(x => x.for === who && (who === 'provider' ? x.pid : x.cid || 1) === me)
  return <><p className="mb-3">{n.filter(x => !x.read).length} new</p>{n.length ? n.map(x => <div key={x.id} className="row">{x.read ? x.text : <b>{x.text}</b>}{!x.read && <button onClick={() => patch('notes', x.id, { read: true })}>Mark as read</button>}</div>) : <p>Nothing new.</p>}</>
}
const submit = fn => e => { e.preventDefault(); fn(Object.fromEntries(new FormData(e.target))); e.target.reset() }

export function Customer() {
  const { db, add, setMsg } = useStore()
  const uid = (+sessionStorage.getItem('se-uid') || 1), mine = db.bookings.filter(b => (b.cid || 1) === uid)
  return <Tabs><h2 data-keys={mine.map(b => `${b.id}:${b.status}`)}>My bookings</h2><Bookings list={db.bookings.filter(b => (b.cid || 1) === (+sessionStorage.getItem('se-uid') || 1))}>{b => <>
    {b.status === 'Completed' && !db.reviews.some(r => r.bookingId === b.id) &&
      <form className="flex gap-2" onSubmit={submit(v => add('reviews', { bookingId: b.id, pid: b.pid, rating: +v.rating, comment: v.comment }))}>
        <select name="rating" aria-label="Rating">{[5, 4, 3, 2, 1].map(n => <option key={n}>{n}</option>)}</select><input name="comment" placeholder="Comment (optional)" /><button>Post review</button></form>}
    {(b.history.some(h => h.startsWith('Accepted')) || (b.status === 'Requested' && Date.now() - b.id > 24 * 60 * 60 * 1000)) && <form className="flex gap-2" onSubmit={submit(v => { add('complaints', { bookingId: b.id, text: v.text, status: 'open' }); setMsg('Complaint filed') })}><input name="text" required placeholder="Describe a problem" /><button>File complaint</button></form>}
  </>}</Bookings><h2 data-keys={db.complaints.filter(c => (c.status !== 'open' || c.adminNote) && mine.some(b => b.id === c.bookingId)).map(c => `${c.id}:${c.status}:${c.adminNote || ''}`)}>My complaints</h2>{db.complaints.filter(c => db.bookings.some(b => b.id === c.bookingId && (b.cid || 1) === (+sessionStorage.getItem('se-uid') || 1))).map(c => <div key={c.id} className="row">{c.text}<b>{c.status}</b>{c.adminNote && <p>Admin: {c.adminNote}</p>}</div>)}<h2 data-new={db.notes.filter(x => x.for === 'customer' && (x.cid || 1) === uid && !x.read).length}>Notifications</h2><Notes who="customer" /></Tabs>
}

export function ProviderDash() {
  const { db, add, patch, remove, addSlot, setMsg } = useStore()
  const ME = +sessionStorage.getItem('se-pid') || 1 // logged-in provider
  const status = db.providers.find(p => p.id === ME)?.status
  if (status !== 'approved') return <p>{status === 'deactivated' ? 'Your account is deactivated.' : status === 'rejected' ? 'Your account was rejected by the admin.' : 'Your account is waiting for admin approval.'}</p>
  return <Tabs><h2 data-keys={db.bookings.filter(b => b.pid === ME).map(b => `${b.id}:${b.status}`)}>Requests and jobs</h2><Bookings list={db.bookings.filter(b => b.pid === ME)} />
    <h2>Time slots</h2>{db.slots.filter(s => s.pid === ME).map(s => <div key={s.id} className="row">{s.date}, {s.start}–{s.end}<b>{s.booked ? 'Booked' : 'Free'}</b>{!db.bookings.some(b => b.slotId === s.id) && <button onClick={() => confirm('Delete this time slot?') && remove('slots', s.id)}>Delete</button>}</div>)}
    <form className="flex flex-wrap gap-2" onSubmit={submit(v => addSlot({ ...v, pid: ME }))}><input type="date" name="date" required /><input type="time" name="start" required /><input type="time" name="end" required /><button>Add slot</button></form>
    <h2>My services</h2>{db.services.filter(s => s.pid === ME && s.active !== false).map(s => <form key={s.id} className="row" onSubmit={e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); patch('services', s.id, { ...v, price: +v.price }); setMsg('Service updated') }}>
      <input name="title" required defaultValue={s.title} aria-label="Title" /><input name="price" type="number" min="1" required defaultValue={s.price} aria-label="Price" /><input name="area" required defaultValue={s.area} aria-label="Area" />
      <span className="flex gap-2"><button>Save</button><button type="button" onClick={() => confirm('Delete this service?') && patch('services', s.id, { active: false })}>Delete</button></span></form>)}
    <form className="flex flex-wrap gap-2" onSubmit={submit(v => { add('services', { ...v, price: +v.price, pid: ME }); setMsg('Service added') })}><input name="title" required placeholder="Service title" /><select name="category">{db.categories.map(c => <option key={c}>{c}</option>)}</select><input name="price" type="number" min="1" required placeholder="Price" /><input name="area" required placeholder="Area" /><input name="duration" type="number" min="1" placeholder="Minutes" /><input name="description" placeholder="Description" /><button>Add service</button></form>
    <h2>My profile</h2><form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); patch('providers', ME, Object.fromEntries(new FormData(e.target))); setMsg('Profile saved') }}>{[['bio', 'About you'], ['experience', 'Years of experience'], ['city', 'City']].map(([k, t]) => <input key={k} name={k} placeholder={t} aria-label={t} defaultValue={db.providers.find(p => p.id === ME)[k]} />)}<button>Save profile</button></form>
    <h2 data-new={db.notes.filter(x => x.for === 'provider' && x.pid === ME && !x.read).length}>Notifications</h2><Notes who="provider" /></Tabs>
}

export function Admin() {
  const { db, patch, addCategory } = useStore()
  return <Tabs>
    <h2 data-keys={db.providers.filter(p => p.status === 'pending').map(p => p.id)}>Providers</h2>{db.providers.map(p => <div key={p.id} className="row">{p.name}<b>{p.status}</b>{p.status === 'pending' && <span className="flex gap-2"><button onClick={() => patch('providers', p.id, { status: 'approved' })}>Approve</button><button onClick={() => patch('providers', p.id, { status: 'rejected' })}>Reject</button></span>}{['approved', 'deactivated'].includes(p.status) && <button onClick={() => patch('providers', p.id, { status: p.status === 'approved' ? 'deactivated' : 'approved' })}>{p.status === 'approved' ? 'Deactivate' : 'Activate'}</button>}</div>)}
    <h2 data-keys={db.users.map(u => u.id)}>Users</h2>{db.users.map(u => <div key={u.id} className="row">{u.name}<button onClick={() => patch('users', u.id, { active: !u.active })}>{u.active ? 'Deactivate' : 'Activate'}</button></div>)}
    <h2>Categories</h2><p className="mb-3">{db.categories.join(', ')}</p>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const name = e.target.name_.value.trim(); if (name && !db.categories.includes(name)) addCategory(name); e.target.reset() }}><input name="name_" required placeholder="New category" /><button>Add category</button></form>
    <h2 data-keys={db.bookings.map(b => `${b.id}:${b.status}`)}>All bookings</h2>{db.bookings.map(b => <div key={b.id} className="row"><div>{db.services.find(x => x.id === b.serviceId)?.title}, {db.providers.find(p => p.id === b.pid)?.name}, {b.address}<p className="text-sm">{b.history.join(', then ')}</p></div><b>{b.status}</b></div>)}{!db.bookings.length && <p>No bookings yet.</p>}
    <h2 data-keys={db.complaints.filter(c => c.status === 'open').map(c => c.id)}>Complaints</h2>{db.complaints.map(c => <div key={c.id} className="row">{(() => { const bk = db.bookings.find(x => x.id === c.bookingId); return <div><b>{db.users.find(u => u.id === (bk?.cid || 1))?.name}</b> complained about <b>{db.providers.find(p => p.id === bk?.pid)?.name}</b> ({db.services.find(x => x.id === bk?.serviceId)?.title})<p>{c.text}</p></div> })()}<select value={c.status} onChange={e => patch('complaints', c.id, { status: e.target.value })}><option>open</option><option>in review</option><option>resolved</option></select><input placeholder="Admin note" aria-label="Admin note" defaultValue={c.adminNote} onBlur={e => patch('complaints', c.id, { adminNote: e.target.value })} /></div>)}{!db.complaints.length && <p>No complaints.</p>}
  </Tabs>
}
