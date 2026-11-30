// Modo demo: la misma API que Supabase pero guardada en localStorage de
// este navegador. Sirve para probar la app sin backend (todos los
// participantes en el mismo dispositivo). Replica las reglas del SQL.
import { drawAssignments } from '../lib/draw.js'

const KEY = 'sorteo-secreto-demo-db'
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { groups: {} }
  } catch {
    return { groups: {} }
  }
}
function save(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* sin almacenamiento: la demo no persistirá */
  }
}
const randCode = (n) => Array.from({ length: n }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('')
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : randCode(32))
const fail = (msg) => {
  throw new Error(msg)
}
const wait = () => new Promise((r) => setTimeout(r, 120))

function getGroup(db, code) {
  const g = db.groups[String(code || '').trim().toUpperCase()]
  if (!g) fail('No existe ningún grupo con ese código')
  return g
}
function getAdmin(db, code, token) {
  const g = getGroup(db, code)
  if (g.admin_token !== token) fail('Enlace de organizador no válido')
  return g
}
function auth(db, code, pid, pin) {
  const g = getGroup(db, code)
  const p = g.participants.find((x) => x.id === pid)
  if (!p) fail('Participante no encontrado en este grupo')
  if (p.failed_attempts >= 10) fail('Cuenta bloqueada por demasiados intentos. Pide al organizador que restablezca tu PIN')
  if (p.pin !== pin) {
    p.failed_attempts++
    save(db)
    fail('PIN incorrecto')
  }
  p.failed_attempts = 0
  return { g, p }
}
const checkPin = (pin) => {
  if (!/^\d{4}$/.test(pin || '')) fail('El PIN debe tener exactamente 4 dígitos')
}
const groupJson = (g) => ({
  code: g.code,
  name: g.name,
  mode: g.mode || 'draw',
  budget: g.budget,
  event_date: g.event_date,
  location: g.location,
  status: g.status,
  participants: g.participants.map((p) => ({ id: p.id, name: p.name })),
})
function cleanWishlist(items) {
  if (!Array.isArray(items)) return []
  return items
    .map((i) => {
      const title = String(i?.title || '').trim().slice(0, 120)
      let url = String(i?.url || '').trim().slice(0, 500)
      if (url && !/^https?:\/\//i.test(url)) url = ''
      return { title, url }
    })
    .filter((i) => i.title)
    .slice(0, 5)
}
// Modo manual: devuelve un texto de error o null
function setReceiver(g, giver, receiver) {
  if (!receiver) {
    g.assignments = g.assignments.filter((a) => a.giver_id !== giver)
    return null
  }
  if (receiver === giver) return 'No puedes ser tu propio amigo invisible'
  if (!g.participants.some((p) => p.id === receiver)) return 'Esa persona no está en el grupo'
  if (g.assignments.some((a) => a.receiver_id === receiver && a.giver_id !== giver))
    return 'Esa persona ya la ha indicado otro participante. Revisad vuestro sorteo o avisad al organizador'
  g.assignments = g.assignments.filter((a) => a.giver_id !== giver)
  g.assignments.push({ giver_id: giver, receiver_id: receiver })
  return null
}

function doDraw(g) {
  const r = drawAssignments(
    g.participants.map((p) => p.id),
    g.exclusions.map((e) => ({ giver: e.giver_id, receiver: e.receiver_id })),
  )
  if (!r) return false
  g.assignments = Object.entries(r).map(([giver_id, receiver_id]) => ({ giver_id, receiver_id }))
  g.messages = []
  g.participants.forEach((p) => Object.assign(p, { viewed: false, bought: false, redraw_ok: false }))
  return true
}
const name = (g, id) => g.participants.find((p) => p.id === id)?.name

// Envuelve cada operación: carga la BD, ejecuta, guarda.
const op = (fn) => async (...args) => {
  await wait()
  const db = load()
  const out = fn(db, ...args)
  save(db)
  return structuredClone(out)
}

export function createLocalApi() {
  return {
    mode: 'demo',
    createGroup: op((db, f) => {
      let prev = null
      if (f.prevCode) prev = getAdmin(db, f.prevCode, f.prevToken)
      let code
      do code = randCode(6)
      while (db.groups[code])
      if (f.mode && !['draw', 'manual'].includes(f.mode)) fail('Modo de grupo no válido')
      const g = {
        code,
        mode: f.mode || 'draw',
        admin_token: randCode(24),
        name: String(f.name || '').trim(),
        budget: f.budget ?? null,
        event_date: f.eventDate || null,
        location: (f.location || '').trim() || null,
        status: 'open',
        has_previous: !!prev,
        participants: [],
        exclusions: [],
        assignments: [],
        messages: [],
      }
      if (!g.name) fail('Ponle un nombre al grupo')
      if (prev) {
        const map = {}
        for (const p of prev.participants) {
          map[p.id] = uuid()
          g.participants.push({ id: map[p.id], name: p.name, pin: p.pin, failed_attempts: 0, wishlist: [], viewed: false, bought: false, redraw_ok: false })
        }
        const seen = new Set()
        for (const e of [...prev.assignments, ...prev.exclusions]) {
          const k = `${map[e.giver_id]}>${map[e.receiver_id]}`
          if (map[e.giver_id] && map[e.receiver_id] && !seen.has(k)) {
            seen.add(k)
            g.exclusions.push({ giver_id: map[e.giver_id], receiver_id: map[e.receiver_id] })
          }
        }
      }
      db.groups[code] = g
      return { code, admin_token: g.admin_token }
    }),

    groupInfo: op((db, code) => groupJson(getGroup(db, code))),

    joinGroup: op((db, code, nm, pin, receiver) => {
      const g = getGroup(db, code)
      if (g.status !== 'open') fail('El grupo ya está cerrado; ya no se puede entrar')
      checkPin(pin)
      nm = String(nm || '').trim()
      if (!nm) fail('Escribe tu nombre')
      if (g.participants.some((p) => p.name.toLowerCase() === nm.toLowerCase()))
        fail('Ya hay alguien con ese nombre en el grupo')
      const id = uuid()
      g.participants.push({ id, name: nm.slice(0, 40), pin, failed_attempts: 0, wishlist: [], viewed: false, bought: false, redraw_ok: false })
      const warning = g.mode === 'manual' && receiver ? setReceiver(g, id, receiver) : null
      return { participant_id: id, warning }
    }),

    setMyReceiver: op((db, code, pid, pin, receiver) => {
      const { g, p } = auth(db, code, pid, pin)
      if (g.mode !== 'manual') fail('En este grupo el sorteo lo hace la app')
      if (g.status !== 'open') fail('El organizador ya ha cerrado el grupo; pídele que lo reabra para cambiarlo')
      const err = setReceiver(g, p.id, receiver)
      if (err) fail(err)
      return { ok: true }
    }),

    participantView: op((db, code, pid, pin) => {
      const { g, p } = auth(db, code, pid, pin)
      let target = null
      if (g.status === 'drawn' || g.status === 'revealed' || g.mode === 'manual') {
        const a = g.assignments.find((x) => x.giver_id === p.id)
        const t = a && g.participants.find((x) => x.id === a.receiver_id)
        if (t) target = { id: t.id, name: t.name, wishlist: t.wishlist }
      }
      const reveal =
        g.status === 'revealed'
          ? g.participants
              .map((pp) => {
                const a = g.assignments.find((x) => x.giver_id === pp.id)
                return a && { giver: pp.name, receiver: name(g, a.receiver_id), bought: pp.bought }
              })
              .filter(Boolean)
          : null
      const redraw =
        g.status === 'redraw'
          ? { approved: g.participants.filter((x) => x.redraw_ok).length, total: g.participants.length }
          : null
      return {
        group: groupJson(g),
        me: { id: p.id, name: p.name, wishlist: p.wishlist, viewed: p.viewed, bought: p.bought, redraw_ok: p.redraw_ok },
        target,
        reveal,
        redraw,
      }
    }),

    markViewed: op((db, code, pid, pin) => {
      auth(db, code, pid, pin).p.viewed = true
      return { ok: true }
    }),
    updateWishlist: op((db, code, pid, pin, items) => {
      auth(db, code, pid, pin).p.wishlist = cleanWishlist(items)
      return { ok: true }
    }),
    setBought: op((db, code, pid, pin, bought) => {
      auth(db, code, pid, pin).p.bought = !!bought
      return { ok: true }
    }),

    getMessages: op((db, code, pid, pin) => {
      const { g, p } = auth(db, code, pid, pin)
      const mine = g.assignments.find((a) => a.giver_id === p.id)
      const santa = g.assignments.find((a) => a.receiver_id === p.id)
      const thread = (a, iAmGiver) =>
        a
          ? g.messages
              .filter((m) => m.giver_id === a.giver_id && m.receiver_id === a.receiver_id)
              .map((m) => ({ id: m.id, body: m.body, created_at: m.created_at, mine: iAmGiver ? m.from_giver : !m.from_giver }))
          : []
      return { target: thread(mine, true), santa: thread(santa, false) }
    }),
    sendMessage: op((db, code, pid, pin, threadName, body) => {
      const { g, p } = auth(db, code, pid, pin)
      body = String(body || '').trim()
      if (!body) fail('El mensaje está vacío')
      const a =
        threadName === 'target'
          ? g.assignments.find((x) => x.giver_id === p.id)
          : threadName === 'santa'
            ? g.assignments.find((x) => x.receiver_id === p.id)
            : fail('Conversación no válida')
      if (!a) fail('Todavía no se ha hecho el sorteo')
      g.messages.push({
        id: Date.now() + Math.random(),
        giver_id: a.giver_id,
        receiver_id: a.receiver_id,
        from_giver: threadName === 'target',
        body: body.slice(0, 1000),
        created_at: new Date().toISOString(),
      })
      return { ok: true }
    }),

    approveRedraw: op((db, code, pid, pin) => {
      const { g, p } = auth(db, code, pid, pin)
      if (g.status !== 'redraw') fail('No hay ningún re-sorteo pendiente')
      p.redraw_ok = true
      if (g.participants.every((x) => x.redraw_ok)) {
        if (g.participants.length >= 3 && doDraw(g)) {
          g.status = 'drawn'
          return { ok: true, redrawn: true }
        }
        return { ok: true, redrawn: false, warning: 'Todos aceptaron, pero las exclusiones hacen imposible el sorteo. El organizador debe quitar alguna.' }
      }
      return { ok: true, redrawn: false }
    }),

    adminView: op((db, code, token) => {
      const g = getAdmin(db, code, token)
      return {
        group: { ...groupJson(g), has_previous: !!g.has_previous },
        participants: g.participants.map((p) => ({
          id: p.id,
          name: p.name,
          viewed: p.viewed,
          bought: p.bought,
          redraw_ok: p.redraw_ok,
          locked: p.failed_attempts >= 10,
          has_target: g.assignments.some((a) => a.giver_id === p.id),
          wishlist_count: p.wishlist.length,
        })),
        exclusions: g.exclusions,
      }
    }),
    adminUpdateGroup: op((db, code, token, f) => {
      const g = getAdmin(db, code, token)
      Object.assign(g, {
        name: String(f.name || '').trim() || g.name,
        budget: f.budget ?? null,
        event_date: f.eventDate || null,
        location: (f.location || '').trim() || null,
      })
      return { ok: true }
    }),
    adminAddExclusion: op((db, code, token, giver, receiver, both) => {
      const g = getAdmin(db, code, token)
      if (!['open', 'redraw'].includes(g.status)) fail('Las exclusiones solo se pueden cambiar antes del sorteo')
      if (giver === receiver) fail('Elige dos personas distintas')
      const add = (a, b) => {
        if (!g.exclusions.some((e) => e.giver_id === a && e.receiver_id === b)) g.exclusions.push({ giver_id: a, receiver_id: b })
      }
      add(giver, receiver)
      if (both) add(receiver, giver)
      return { ok: true }
    }),
    adminRemoveExclusion: op((db, code, token, giver, receiver) => {
      const g = getAdmin(db, code, token)
      if (!['open', 'redraw'].includes(g.status)) fail('Las exclusiones solo se pueden cambiar antes del sorteo')
      g.exclusions = g.exclusions.filter((e) => !(e.giver_id === giver && e.receiver_id === receiver))
      return { ok: true }
    }),
    adminRemoveParticipant: op((db, code, token, pid) => {
      const g = getAdmin(db, code, token)
      if (g.status === 'revealed') fail('El grupo ya está revelado')
      if (!g.participants.some((p) => p.id === pid)) fail('Participante no encontrado')
      g.participants = g.participants.filter((p) => p.id !== pid)
      g.exclusions = g.exclusions.filter((e) => e.giver_id !== pid && e.receiver_id !== pid)
      if (g.mode === 'manual') {
        g.assignments = g.assignments.filter((a) => a.giver_id !== pid && a.receiver_id !== pid)
        g.messages = g.messages.filter((m) => m.giver_id !== pid && m.receiver_id !== pid)
        g.status = 'open'
      } else if (g.status === 'drawn' || g.status === 'redraw') {
        g.assignments = []
        g.messages = []
        g.participants.forEach((p) => (p.redraw_ok = false))
        g.status = 'redraw'
      }
      return { ok: true }
    }),
    adminResetPin: op((db, code, token, pid, pin) => {
      const g = getAdmin(db, code, token)
      checkPin(pin)
      const p = g.participants.find((x) => x.id === pid) || fail('Participante no encontrado')
      p.pin = pin
      p.failed_attempts = 0
      return { ok: true }
    }),
    adminDraw: op((db, code, token) => {
      const g = getAdmin(db, code, token)
      if (g.mode === 'manual') fail('Este grupo ya tiene el sorteo hecho; cada participante indica su amigo invisible')
      if (g.status === 'redraw') {
        if (g.participants.some((p) => !p.redraw_ok)) fail('Todavía no han aceptado todos el re-sorteo')
      } else if (g.status !== 'open') fail('El sorteo ya se ha hecho')
      if (!doDraw(g)) fail('Con estas exclusiones no hay ningún sorteo posible. Quita alguna e inténtalo de nuevo')
      g.status = 'drawn'
      return { ok: true }
    }),
    adminSetMode: op((db, code, token, mode) => {
      const g = getAdmin(db, code, token)
      if (!['draw', 'manual'].includes(mode)) fail('Modo de grupo no válido')
      if (g.status !== 'open') fail('Solo se puede cambiar el modo antes de cerrar el sorteo')
      if ((g.mode || 'draw') !== mode) {
        g.assignments = []
        g.messages = []
        g.mode = mode
      }
      return { ok: true }
    }),
    adminCloseManual: op((db, code, token) => {
      const g = getAdmin(db, code, token)
      if (g.mode !== 'manual') fail('Este grupo usa el sorteo de la app')
      if (g.status !== 'open') fail('El grupo ya está cerrado')
      if (g.participants.length < 3) fail('Hacen falta al menos 3 participantes')
      const pending = g.participants.filter((p) => !g.assignments.some((a) => a.giver_id === p.id)).length
      if (pending) fail(`Faltan ${pending} persona(s) por indicar a quién regalan`)
      g.status = 'drawn'
      return { ok: true }
    }),
    adminReopen: op((db, code, token) => {
      const g = getAdmin(db, code, token)
      if (g.mode !== 'manual') fail('Solo se pueden reabrir grupos con el sorteo ya hecho fuera de la app')
      if (g.status !== 'drawn') fail('El grupo no está cerrado')
      g.status = 'open'
      return { ok: true }
    }),
    adminReveal: op((db, code, token) => {
      const g = getAdmin(db, code, token)
      if (g.status !== 'drawn') fail('Solo se puede revelar un sorteo ya hecho')
      g.status = 'revealed'
      return { ok: true }
    }),
  }
}
