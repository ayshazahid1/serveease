// Mock backend: business rules from the report. Replace with REST API calls later.
import { createContext, useContext, useEffect, useState } from 'react'

const day = n => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('en-CA') }
// New providers: [name, category, service title, price, area]. Add more rows here.
const extra = [['Ali Hassan','Electrician','UPS and inverter repair',1500,'DHA'],['Zain Abbas','Plumber','Water motor repair',1800,'Gulberg'],['Nadia Hussain','Cleaner','Sofa and carpet cleaning',2500,'Model Town'],['Rizwan Akram','Appliance technician','Fridge repair',2000,'Johar Town'],['Shahid Iqbal','Carpenter','Door and lock fitting',1200,'DHA'],['Waqas Ahmed','Painter','Wall putty and paint',8000,'Gulberg'],['Asif Javed','Gardener','Plant care visit',1500,'Johar Town'],['Noman Saeed','Pest control','Mosquito spray',2500,'DHA'],['Hina Farooq','Beautician','Bridal makeup at home',12000,'Model Town'],['Adnan Butt','Car mechanic','Battery and oil change',1800,'Gulberg']]

const seed = {
  categories: ['Electrician', 'Plumber', 'Cleaner', 'Appliance technician', 'Carpenter', 'Painter', 'Gardener', 'Pest control', 'Beautician', 'Car mechanic'],
  providers: [
    { id: 1, name: 'Ahmed Raza', status: 'approved' }, { id: 2, name: 'Bilal Khan', status: 'approved' },
    { id: 3, name: 'Sana Tariq', status: 'approved' }, { id: 4, name: 'Usman Ali', status: 'approved' },
    ...['Hamza Sheikh', 'Faisal Mehmood', 'Imran Yousaf', 'Kashif Nadeem', 'Ayesha Malik', 'Tariq Aziz'].map((name, i) => ({ id: i + 5, name, status: 'approved' })),
    ...extra.map(([name], i) => ({ id: i + 11, name, status: 'approved' }))],
  services: [
    { id: 1, pid: 1, category: 'Electrician', title: 'Fan and wiring repair', price: 1200, area: 'Gulberg' },
    { id: 2, pid: 2, category: 'Plumber', title: 'Leak fixing', price: 1000, area: 'Johar Town' },
    { id: 3, pid: 3, category: 'Cleaner', title: 'Home deep cleaning', price: 4500, area: 'DHA' },
    { id: 4, pid: 1, category: 'Appliance technician', title: 'AC service', price: 2500, area: 'Model Town' },
    ...[['Carpenter', 'Furniture repair', 1500, 'Gulberg'], ['Painter', 'Room painting', 6000, 'DHA'], ['Gardener', 'Lawn care', 1800, 'Model Town'], ['Pest control', 'Termite and pest spray', 3500, 'Johar Town'], ['Beautician', 'Home salon visit', 2000, 'Gulberg'], ['Car mechanic', 'Car check-up at home', 2200, 'DHA']]
      .map(([category, title, price, area], i) => ({ id: i + 5, pid: i + 5, category, title, price, area })),
    ...extra.map(([, category, title, price, area], i) => ({ id: i + 11, pid: i + 11, category, title, price, area })),
    { id: 30, pid: 4, category: 'Electrician', title: 'Switchboard and light fitting', price: 1300, area: 'Johar Town' }],
  slots: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, ...extra.map((_, i) => i + 11)].flatMap(pid => [1, 2].map(n => ({ id: pid * 10 + n, pid, date: day(n), start: '10:00', end: '11:00', booked: false }))),
  users: [{ id: 1, name: 'Demo Customer', active: true }],
  bookings: [], reviews: [], complaints: [], notes: []
}
const next = {
  customer: { Requested: ['Cancelled'], Accepted: ['Cancelled'] },
  provider: { Requested: ['Accepted', 'Rejected'], Accepted: ['In Progress', 'Cancelled'], 'In Progress': ['Completed'] }
}
const overlap = (a, b) => a.date === b.date && a.start < b.end && b.start < a.end
const Ctx = createContext()
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [db, setDb] = useState(() => {
    const d = JSON.parse(localStorage.getItem('se-db-2')) || seed, used = new Set(d.bookings.map(b => b.slotId))
    // demo only: move old, unused sample slots to the coming days
    return { ...d, slots: d.slots.map(s => s.id < 1000 && !used.has(s.id) && s.date < day(1) ? { ...s, date: day(s.id % 10 || 1) } : s) }
  })
  const [role, setRole] = useState(() => sessionStorage.getItem('se-role'))
  useEffect(() => { localStorage.setItem('se-db-2', JSON.stringify(db)) }, [db])
  useEffect(() => { role ? sessionStorage.setItem('se-role', role) : sessionStorage.removeItem('se-role') }, [role])
  const [msg, setMsg] = useState('')
  const add = (key, item) => setDb(d => ({ ...d, [key]: [...(d[key] || []), { id: Date.now(), ...item }] }))
  const patch = (key, id, data) => setDb(d => ({ ...d, [key]: d[key].map(x => x.id === id ? { ...x, ...data } : x) }))
  const remove = (key, id) => setDb(d => ({ ...d, [key]: d[key].filter(x => x.id !== id) }))
  const stamp = what => `${what} by ${role}, ${new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`
  const addCategory = name => setDb(d => ({ ...d, categories: [...d.categories, name] }))
  const slotOf = id => db.slots.find(s => s.id === id)
  const allowed = b => (next[role]?.[b.status] || []).filter(to => {
    if (to !== 'Cancelled' || b.status !== 'Accepted') return true
    const s = slotOf(b.slotId)
    return new Date(`${s.date}T${s.start}`) - Date.now() >= (role === 'customer' ? 2 : 4) * 36e5
  })
  const book = (service, slotId, address, extraNote) => {
    add('notes', { for: 'provider', pid: service.pid, text: `New booking request: ${service.title}, ${slotOf(slotId).date}` })
    add('bookings', { cid: +sessionStorage.getItem('se-uid') || 1, serviceId: service.id, pid: service.pid, slotId, address, note: extraNote, status: 'Requested', history: [stamp('Requested')] })
    setMsg('Booking requested')
  }
  const move = (b, to) => {
    if (!allowed(b).includes(to)) return setMsg('This change is not allowed')
    const slot = slotOf(b.slotId)
    if (to === 'Accepted' && (slot.booked || db.bookings.some(x => x.id !== b.id && x.pid === b.pid && ['Accepted', 'In Progress'].includes(x.status) && overlap(slot, slotOf(x.slotId)))))
      return setMsg('409: this time is already booked')
    patch('bookings', b.id, { status: to, history: [...b.history, stamp(to)] })
    if (to === 'Accepted') patch('slots', slot.id, { booked: true })
    if (to === 'Cancelled') patch('slots', slot.id, { booked: false })
    add('notes', { pid: b.pid, cid: b.cid || 1, for: role === 'customer' ? 'provider' : 'customer', text: `${slot.date} booking is now ${to}` })
    setMsg(`Booking ${to.toLowerCase()}`)
  }
  const addSlot = s => {
    if (s.date < day(0) || s.end <= s.start) return setMsg('Choose a future date and an end time after the start')
    if (db.slots.some(x => x.pid === s.pid && overlap(x, s))) return setMsg('This slot overlaps another slot')
    add('slots', { ...s, booked: false }); setMsg('Slot added')
  }
  return <Ctx.Provider value={{ db, role, setRole, msg, setMsg, add, remove, addCategory, patch, slotOf, allowed, book, move, addSlot }}>{children}</Ctx.Provider>
}
