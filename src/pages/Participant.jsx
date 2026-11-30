import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/index.js'
import { clearSession, getSession, rememberGroup } from '../lib/session.js'
import { ErrorBox, GroupFacts, Spinner, Tabs, confetti } from '../components/ui.jsx'
import GiftReveal from '../components/GiftReveal.jsx'
import Chat from '../components/Chat.jsx'
import { WishlistEditor, WishlistView } from '../components/Wishlist.jsx'
import { inviteUrl } from '../components/ShareBox.jsx'

const seenKey = (code) => `ss:seen:${code}`
const readSeen = (code) => {
  try {
    return Number(localStorage.getItem(seenKey(code))) || 0
  } catch {
    return 0
  }
}
const writeSeen = (code, n) => {
  try {
    localStorage.setItem(seenKey(code), String(n))
  } catch {
    /* ignorar */
  }
}

export default function Participant() {
  const { code: rawCode } = useParams()
  const code = rawCode.toUpperCase()
  const nav = useNavigate()
  const session = getSession(code)
  const [view, setView] = useState(null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('draw')
  const [messages, setMessages] = useState({ target: [], santa: [] })
  const [seen, setSeen] = useState(() => readSeen(code))

  const pid = session?.pid
  const pin = session?.pin

  const load = useCallback(async () => {
    try {
      const v = await api.participantView(code, pid, pin)
      setView(v)
      setError(null)
      rememberGroup(code, { name: v.group.name })
    } catch (err) {
      if (/PIN incorrecto|no encontrado|No existe/i.test(err.message)) {
        clearSession(code)
        nav(`/g/${code}`, { replace: true })
      } else setError(err)
    }
  }, [code, pid, pin, nav])

  const loadMessages = useCallback(async () => {
    try {
      setMessages(await api.getMessages(code, pid, pin))
    } catch {
      /* se reintenta en el siguiente ciclo */
    }
  }, [code, pid, pin])

  useEffect(() => {
    if (!pid) return
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [load, pid])

  const drawn = view && ['drawn', 'revealed'].includes(view.group.status)
  useEffect(() => {
    if (!drawn) return
    loadMessages()
    const t = setInterval(loadMessages, tab === 'chat' ? 4000 : 15000)
    return () => clearInterval(t)
  }, [drawn, tab, loadMessages])

  const incoming = messages.target.filter((m) => !m.mine).length + messages.santa.filter((m) => !m.mine).length
  useEffect(() => {
    if (tab === 'chat' && incoming !== seen) {
      setSeen(incoming)
      writeSeen(code, incoming)
    }
  }, [tab, incoming, seen, code])

  if (!session) return <Navigate to={`/g/${code}`} replace />
  if (!view) return error ? <ErrorBox error={error} /> : <Spinner />

  const { group, me, target, reveal, redraw } = view
  const act = (fn) => async (...a) => {
    await fn(...a)
    await load()
  }
  const logout = () => {
    clearSession(code)
    nav('/')
  }

  const tabs = [
    { id: 'draw', label: '🎁 Mi sorteo' },
    { id: 'wish', label: '⭐ Mi lista' },
    ...(drawn ? [{ id: 'chat', label: '💬 Chat', badge: incoming > seen }] : []),
    { id: 'group', label: '👥 Grupo' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display truncate text-2xl font-extrabold">{group.name}</h1>
          <p className="text-sm text-stone-500">Hola, <strong>{me.name}</strong></p>
        </div>
        <button className="btn-ghost shrink-0" onClick={logout}>Salir</button>
      </div>
      <ErrorBox error={error} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'draw' && (
        <div className="stagger space-y-4">
          {group.status === 'open' && (
            <div className="card text-center">
              <p className="float inline-block text-6xl">⏳</p>
              <h2 className="font-display mt-2 text-xl font-bold">Esperando el sorteo</h2>
              <p className="mt-1 text-sm text-stone-500">
                Sois {group.participants.length}. Cuando el organizador haga el sorteo, aquí verás a quién te toca.
              </p>
              <p className="mt-4 text-sm">Mientras tanto, <button className="font-semibold text-berry-600 underline" onClick={() => setTab('wish')}>rellena tu lista de deseos</button> para ponérselo fácil a quien te toque.</p>
            </div>
          )}

          {group.status === 'redraw' && redraw && (
            <RedrawCard redraw={redraw} me={me} onApprove={act(() => api.approveRedraw(code, pid, pin))} />
          )}

          {drawn && target && (
            <>
              <div className="card">
                <GiftReveal name={target.name} alreadySeen={me.viewed} onOpen={() => api.markViewed(code, pid, pin).catch(() => {})} />
              </div>
              {(me.viewed || group.status === 'revealed') && (
                <TargetDetails group={group} target={target} me={me} onBought={act((b) => api.setBought(code, pid, pin, b))} onChat={() => setTab('chat')} />
              )}
            </>
          )}

          {group.status === 'revealed' && reveal && <RevealList reveal={reveal} />}
        </div>
      )}

      {tab === 'wish' && (
        <div className="card space-y-3">
          <div>
            <h2 className="font-display text-xl font-bold">Tu lista de deseos</h2>
            <p className="text-sm text-stone-500">Solo la verá la persona a la que le toque regalarte.</p>
          </div>
          <WishlistEditor initial={me.wishlist} onSave={act((items) => api.updateWishlist(code, pid, pin, items))} />
        </div>
      )}

      {tab === 'chat' && drawn && target && (
        <Chat
          targetName={target.name}
          messages={messages}
          onSend={async (thread, body) => {
            await api.sendMessage(code, pid, pin, thread, body)
            await loadMessages()
          }}
        />
      )}

      {tab === 'group' && (
        <div className="card space-y-4">
          <GroupFacts group={group} />
          <div>
            <h3 className="label">Participantes ({group.participants.length})</h3>
            <ul className="flex flex-wrap gap-2">
              {group.participants.map((p) => (
                <li key={p.id} className={`chip px-3 py-1 text-sm ${p.id === me.id ? 'bg-berry-100 text-berry-700' : 'bg-stone-100 dark:bg-stone-800'}`}>
                  {p.name}
                </li>
              ))}
            </ul>
          </div>
          {group.status === 'open' && (
            <div>
              <h3 className="label">Invita a más gente</h3>
              <input readOnly className="input text-sm" value={inviteUrl(code)} onFocus={(e) => e.target.select()} />
            </div>
          )}
          <p className="text-xs text-stone-400">
            Código del grupo: <span className="font-mono">{code}</span>. Para entrar desde otro dispositivo necesitarás tu PIN.
          </p>
          <Link to="/" className="btn-ghost">← Inicio</Link>
        </div>
      )}
    </div>
  )
}

function TargetDetails({ group, target, me, onBought, onChat }) {
  const [busy, setBusy] = useState(false)
  const toggle = async () => {
    setBusy(true)
    try {
      await onBought(!me.bought)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="card space-y-4">
      <GroupFacts group={group} />
      <div>
        <h3 className="font-display text-lg font-bold">Lo que le gustaría a {target.name}</h3>
        <WishlistView items={target.wishlist} emptyText={`${target.name} todavía no ha rellenado su lista. ¡Pregúntale por el chat anónimo!`} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={toggle} disabled={busy} className={me.bought ? 'btn pop-in bg-gradient-to-b from-pine-400 to-pine-600 text-white shadow-[0_6px_16px_-6px_rgba(35,100,74,.7)]' : 'btn-secondary'}>
          {me.bought ? '✓ Regalo comprado' : 'Marcar regalo como comprado'}
        </button>
        <button className="btn-secondary" onClick={onChat}>💬 Preguntarle en anónimo</button>
      </div>
    </div>
  )
}

function RedrawCard({ redraw, me, onApprove }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const approve = async () => {
    setBusy(true)
    setError(null)
    try {
      await onApprove()
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="card space-y-3 border-amber-300 dark:border-amber-700">
      <h2 className="font-display text-xl font-bold">🔁 Hay que repetir el sorteo</h2>
      <p className="text-sm text-stone-600 dark:text-stone-300">
        Alguien ha dejado el grupo, así que el sorteo anterior ya no vale. Cuando todos estéis de acuerdo se hará uno nuevo automáticamente. Tu asignación anterior y los mensajes se borrarán.
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
        <div className="h-full rounded-full bg-gradient-to-r from-pine-500 to-pine-400 transition-all duration-700" style={{ width: `${(redraw.approved / redraw.total) * 100}%` }} />
      </div>
      <p className="text-sm text-stone-500">{redraw.approved} de {redraw.total} han aceptado</p>
      {me.redraw_ok ? (
        <p className="font-medium text-pine-600">✓ Ya has aceptado. Esperando al resto…</p>
      ) : (
        <button className="btn-primary" onClick={approve} disabled={busy}>Acepto repetir el sorteo</button>
      )}
      <ErrorBox error={error} />
    </div>
  )
}

function RevealList({ reveal }) {
  const [flipped, setFlipped] = useState(() => new Set())
  useEffect(() => {
    const timers = reveal.map((_, i) =>
      setTimeout(() => setFlipped((f) => new Set(f).add(i)), 700 + i * 550),
    )
    const done = setTimeout(() => confetti({ count: 80 }), 700 + reveal.length * 550)
    return () => [...timers, done].forEach(clearTimeout)
  }, [reveal])
  const toggle = (i) =>
    setFlipped((f) => {
      const n = new Set(f)
      n.has(i) ? n.delete(i) : n.add(i)
      return n
    })
  return (
    <div className="card space-y-3">
      <h2 className="font-display text-2xl font-extrabold">🎉 <span className="text-gradient">¡Revelación!</span></h2>
      <p className="text-sm text-stone-500">Por fin se sabe quién regalaba a quién (toca una tarjeta para darle la vuelta):</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {reveal.map((r, i) => (
          <li key={i} className={`flip ${flipped.has(i) ? 'flipped' : ''}`}>
            <button type="button" className="flip-inner block w-full text-left" onClick={() => toggle(i)} aria-label={`${r.giver} regala a ${r.receiver}`}>
              <div className="flip-face flex h-16 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-berry-500 to-berry-700 font-display text-lg font-bold text-white shadow-md">
                🎁 <span className="text-white/80">?</span>
              </div>
              <div className="flip-face flip-back flex h-16 items-center justify-center gap-2 rounded-2xl border border-gold-300/60 bg-gradient-to-br from-white to-gold-300/20 px-3 shadow-md dark:from-stone-800 dark:to-stone-900">
                <span className="truncate font-semibold">{r.giver}</span>
                <span className="shrink-0 text-berry-500">→🎁→</span>
                <span className="truncate font-semibold">{r.receiver}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
