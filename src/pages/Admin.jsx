import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api/index.js'
import { getSession, rememberGroup } from '../lib/session.js'
import { ErrorBox, Field, GroupFacts, Spinner, useAsync } from '../components/ui.jsx'
import ShareBox from '../components/ShareBox.jsx'
import DrawOverlay from '../components/DrawOverlay.jsx'
import { ModePicker } from './CreateGroup.jsx'

const STATUS = {
  open: ['Abierto', 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'],
  drawn: ['Sorteado', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'],
  redraw: ['Re-sorteo pendiente', 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'],
  revealed: ['Revelado', 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/40 dark:text-fuchsia-200'],
}

export default function Admin() {
  const { code: rawCode, token } = useParams()
  const code = rawCode.toUpperCase()
  const [params] = useSearchParams()
  const isNew = params.get('nuevo') === '1'
  const data = useAsync(() => api.adminView(code, token), [code, token])
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [drawing, setDrawing] = useState(false)

  useEffect(() => {
    if (data.data) rememberGroup(code, { name: data.data.group.name, adminToken: token })
  }, [data.data, code, token])

  // refresco periódico del estado (quién ha visto / comprado)
  const { reload } = data
  useEffect(() => {
    const t = setInterval(reload, 20000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (data.loading && !data.data) return <Spinner />
  if (data.error && !data.data) return <ErrorBox error={data.error} />

  const { group, participants, exclusions } = data.data
  const nameOf = (id) => participants.find((p) => p.id === id)?.name ?? '?'
  const editable = group.status === 'open' || group.status === 'redraw'
  const manual = group.mode === 'manual'
  const withTarget = participants.filter((p) => p.has_target).length
  const amIn = !!getSession(code)

  const run = (fn, confirmText) => async (...args) => {
    if (confirmText && !confirm(confirmText)) return
    setBusy(true)
    setError(null)
    try {
      await fn(...args)
      data.reload()
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }

  const drawFn = () => api.adminDraw(code, token)
  const viewed = participants.filter((p) => p.viewed).length
  const bought = participants.filter((p) => p.bought).length
  const approved = participants.filter((p) => p.redraw_ok).length
  const allApproved = participants.length > 0 && approved === participants.length
  const adminLink = window.location.href.split('?')[0]
  const [label, cls] = manual && group.status === 'drawn' ? ['Cerrado', STATUS.drawn[1]] : STATUS[group.status]

  return (
    <div className="stagger space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display min-w-0 flex-1 truncate text-2xl font-extrabold">{group.name}</h1>
        <span className={`chip ${cls}`}>{label}</span>
      </div>
      <GroupFacts group={group} />

      {isNew && (
        <div className="card space-y-2 border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/20">
          <p className="font-semibold">🔑 Guarda este enlace de organizador</p>
          <p className="text-sm text-stone-600 dark:text-stone-300">
            Es la única forma de gestionar el grupo (y de reutilizarlo el año que viene). Queda recordado en este dispositivo, pero apúntalo en otro sitio por si acaso.
          </p>
          <input readOnly className="input text-xs" value={adminLink} onFocus={(e) => e.target.select()} />
        </div>
      )}

      <ErrorBox error={error} />

      {group.status === 'open' && (
        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold">1. Invita a la gente</h2>
          <ShareBox code={code} groupName={group.name} />
          <p className="text-sm text-stone-500">
            {amIn ? (
              <>Ya estás participando. <Link className="text-berry-600 underline" to={`/g/${code}/yo`}>Ver mi página</Link></>
            ) : (
              <>¿Tú también participas? <Link className="font-semibold text-berry-600 underline" to={`/g/${code}`}>Únete como participante</Link></>
            )}
          </p>
        </section>
      )}

      {group.status === 'open' && (
        <section className="card space-y-2">
          <ModePicker
            value={group.mode}
            disabled={busy}
            onChange={run(
              (mode) => api.adminSetMode(code, token, mode),
              manual && withTarget > 0
                ? 'Se borrará a quién ha dicho cada uno que regala. ¿Pasar a sortear con la app?'
                : null,
            )}
          />
          {manual && (
            <p className="text-xs text-stone-500">
              Cada participante indicará a quién le tocó al unirse (o desde su página). Tú solo verás quién lo ha indicado, no a quién.
            </p>
          )}
        </section>
      )}

      <section className="card space-y-3">
        <h2 className="font-display text-lg font-bold">
          {group.status === 'open' ? '2. ' : ''}Participantes ({participants.length})
        </h2>
        {participants.length === 0 ? (
          <p className="text-sm text-stone-400">Aún no se ha unido nadie. Comparte el enlace.</p>
        ) : (
          <ul className="stagger divide-y divide-stone-100 dark:divide-stone-800">
            {participants.map((p) => (
              <ParticipantRow key={p.id} p={p} status={group.status} manual={manual} busy={busy}
                onRemove={run(() => api.adminRemoveParticipant(code, token, p.id),
                  group.status === 'open'
                    ? `¿Quitar a ${p.name} del grupo?`
                    : manual
                      ? `¿Quitar a ${p.name}? El grupo se reabrirá para que quien le regalaba elija a otra persona.`
                      : `¿Quitar a ${p.name}? El sorteo actual se anulará y todos tendrán que aceptar un re-sorteo.`)}
                onResetPin={run((pin) => api.adminResetPin(code, token, p.id, pin))}
              />
            ))}
          </ul>
        )}
        {(group.status === 'drawn' || group.status === 'revealed') && participants.length > 0 && (
          <div className="grid grid-cols-2 gap-3 pt-2">
            {!manual && <Stat label="Han visto su sorteo" value={viewed} total={participants.length} />}
            <Stat label="Regalo comprado" value={bought} total={participants.length} />
          </div>
        )}
      </section>

      {manual && group.status === 'open' && (
        <section className="card space-y-3 text-center">
          <h2 className="font-display text-lg font-bold">3. Cerrar el grupo</h2>
          <p className="text-sm text-stone-500">
            Cuando todos hayan indicado a quién regalan, cierra el grupo. Después no se podrá unir nadie más.
          </p>
          <Stat label="Han indicado a quién regalan" value={withTarget} total={participants.length} />
          <button className="btn-primary shine px-8 py-3" disabled={busy || participants.length < 3 || withTarget < participants.length}
            onClick={run(() => api.adminCloseManual(code, token), '¿Cerrar el grupo? Ya no se podrá unir nadie más.')}>
            🔒 Cerrar el grupo
          </button>
          {participants.length >= 3 && withTarget < participants.length && (
            <p className="text-xs text-stone-400">
              {participants.length - withTarget === 1 ? 'Falta 1 persona' : `Faltan ${participants.length - withTarget} personas`} por indicarlo.
            </p>
          )}
        </section>
      )}

      {manual && group.status === 'drawn' && (
        <section className="card flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 text-sm text-stone-500">¿Alguien se equivocó al indicar a quién regala?</p>
          <button className="btn-secondary" disabled={busy}
            onClick={run(() => api.adminReopen(code, token), '¿Reabrir el grupo para que puedan corregirlo?')}>
            Reabrir para corregir
          </button>
        </section>
      )}

      {editable && !manual && (
        <Exclusions participants={participants} exclusions={exclusions} nameOf={nameOf} busy={busy} hasPrevious={group.has_previous}
          onAdd={run((a, b, both) => api.adminAddExclusion(code, token, a, b, both))}
          onRemove={run((a, b) => api.adminRemoveExclusion(code, token, a, b))}
        />
      )}

      {!manual && group.status === 'open' && (
        <section className="card space-y-3 text-center">
          <h2 className="font-display text-lg font-bold">3. ¡Sortear!</h2>
          <p className="text-sm text-stone-500">
            Cuando estén todos dentro. Después ya no se podrá unir nadie más. Tú tampoco verás el resultado.
          </p>
          <button className="btn-primary shine px-8 py-3.5 text-lg" disabled={busy || participants.length < 3}
            onClick={() => confirm(`¿Hacer el sorteo con ${participants.length} participantes?`) && setDrawing(true)}>
            🎲 Hacer el sorteo
          </button>
          {participants.length < 3 && <p className="text-xs text-stone-400">Hacen falta al menos 3 participantes.</p>}
        </section>
      )}

      {group.status === 'redraw' && (
        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold">🔁 Re-sorteo de emergencia</h2>
          <p className="text-sm text-stone-500">
            Alguien ha salido del grupo. Cada participante debe aceptar el re-sorteo desde su página; cuando acepte el último se sorteará de nuevo automáticamente.
          </p>
          <p className="font-medium">{approved} de {participants.length} han aceptado</p>
          {allApproved && (
            <button className="btn-primary" disabled={busy} onClick={() => setDrawing(true)}>
              Reintentar el sorteo
            </button>
          )}
        </section>
      )}

      {group.status === 'drawn' && (
        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold">🎉 Día de la revelación</h2>
          <p className="text-sm text-stone-500">
            Cuando ya os hayáis dado los regalos, destapa quién regalaba a quién. Todos lo verán en su página.
          </p>
          <button className="btn-secondary" disabled={busy}
            onClick={run(() => api.adminReveal(code, token),
              group.event_date && new Date(group.event_date + 'T23:59:59') > new Date()
                ? 'Todavía no ha llegado la fecha del evento. ¿Seguro que quieres revelar ya todos los emparejamientos?'
                : '¿Revelar todos los emparejamientos?')}>
            Revelar el sorteo
          </button>
        </section>
      )}

      {group.status === 'revealed' && (
        <section className="card space-y-2">
          <h2 className="font-display text-lg font-bold">¿Repetimos el año que viene?</h2>
          <p className="text-sm text-stone-500">
            Crea un grupo nuevo, marca «Repetir un grupo del año pasado» y pega este enlace de organizador. Se copiarán los participantes y nadie repetirá pareja.
          </p>
          <Link to="/nuevo" className="btn-secondary">Crear el del año que viene</Link>
        </section>
      )}

      {drawing && (
        <DrawOverlay
          names={participants.map((p) => p.name)}
          run={drawFn}
          onClose={() => {
            setDrawing(false)
            data.reload()
          }}
        />
      )}

      {editable && <GroupSettings group={group} busy={busy} onSave={run((f) => api.adminUpdateGroup(code, token, f))} />}
    </div>
  )
}

function Stat({ label, value, total }) {
  return (
    <div className="rounded-2xl bg-stone-900/[.03] p-3 dark:bg-white/5">
      <p className="font-display text-2xl font-bold">{value}<span className="text-base text-stone-400">/{total}</span></p>
      <p className="text-xs text-stone-500">{label}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
        <div className="h-full rounded-full bg-gradient-to-r from-pine-500 to-pine-400 transition-all duration-700" style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
      </div>
    </div>
  )
}

function ParticipantRow({ p, status, manual, busy, onRemove, onResetPin }) {
  const [resetting, setResetting] = useState(false)
  const [pin, setPin] = useState('')
  const drawn = status === 'drawn' || status === 'revealed'
  return (
    <li className="py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
        {p.locked && <span className="chip bg-berry-100 text-berry-700">🔒 bloqueado</span>}
        {p.wishlist_count > 0 && <span className="chip bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300">⭐ {p.wishlist_count}</span>}
        {manual && status === 'open' && (
          <span className={`chip ${p.has_target ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {p.has_target ? '✓ indicado' : 'pendiente'}
          </span>
        )}
        {drawn && !manual && <span className={`chip ${p.viewed ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-500 dark:bg-stone-800'}`}>{p.viewed ? '👀 visto' : 'sin ver'}</span>}
        {drawn && p.bought && <span className="chip bg-emerald-100 text-emerald-800">🎁 comprado</span>}
        {status === 'redraw' && <span className={`chip ${p.redraw_ok ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{p.redraw_ok ? '✓ acepta' : 'pendiente'}</span>}
        <button className="btn-ghost" onClick={() => setResetting((r) => !r)} disabled={busy}>PIN</button>
        {status !== 'revealed' && <button className="btn-ghost" onClick={onRemove} disabled={busy} aria-label={`Quitar a ${p.name}`}>✕</button>}
      </div>
      {resetting && (
        <form className="mt-2 flex items-center gap-2" onSubmit={async (e) => {
          e.preventDefault()
          await onResetPin(pin)
          setResetting(false)
          setPin('')
        }}>
          <input className="input max-w-32 text-center font-mono" inputMode="numeric" maxLength={4} placeholder="Nuevo PIN" value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <button className="btn-secondary px-3 py-2 text-sm" disabled={pin.length !== 4 || busy}>Restablecer</button>
        </form>
      )}
    </li>
  )
}

function Exclusions({ participants, exclusions, nameOf, busy, onAdd, onRemove, hasPrevious }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [both, setBoth] = useState(true)
  return (
    <section className="card space-y-3">
      <div>
        <h2 className="font-display text-lg font-bold">🚫 Exclusiones</h2>
        <p className="text-sm text-stone-500">Parejas, gente que vive junta o quien no quieres que se toque.
          {hasPrevious && ' Las parejas del año pasado ya están excluidas.'}</p>
      </div>
      {participants.length >= 2 && (
        <form className="grid gap-2 sm:grid-cols-[1fr_auto_1fr]" onSubmit={async (e) => {
          e.preventDefault()
          await onAdd(a, b, both)
          setA('')
          setB('')
        }}>
          <select className="input" value={a} onChange={(e) => setA(e.target.value)} aria-label="Quien regala" required>
            <option value="">Persona…</option>
            {participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className="self-center text-center text-sm text-stone-400">{both ? 'no se regalan con' : 'no regala a'}</span>
          <select className="input" value={b} onChange={(e) => setB(e.target.value)} aria-label="Quien recibe" required>
            <option value="">Persona…</option>
            {participants.filter((p) => p.id !== a).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={both} onChange={(e) => setBoth(e.target.checked)} className="h-4 w-4 accent-berry-600" />
            En los dos sentidos
          </label>
          <button className="btn-secondary" disabled={busy || !a || !b}>Añadir</button>
        </form>
      )}
      {exclusions.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {exclusions.map((e) => (
            <li key={e.giver_id + e.receiver_id} className="pop-in chip bg-stone-100 py-1 pl-3 text-sm dark:bg-stone-800">
              {nameOf(e.giver_id)} ↛ {nameOf(e.receiver_id)}
              <button className="ml-1 px-1 text-stone-400 hover:text-berry-600" onClick={() => onRemove(e.giver_id, e.receiver_id)} disabled={busy} aria-label="Quitar exclusión">✕</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function GroupSettings({ group, busy, onSave }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({
    name: group.name,
    budget: group.budget ?? '',
    eventDate: group.event_date ?? '',
    location: group.location ?? '',
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  if (!open) return <button className="btn-ghost" onClick={() => setOpen(true)}>⚙️ Editar datos del grupo</button>
  return (
    <form className="card space-y-3" onSubmit={async (e) => {
      e.preventDefault()
      await onSave({ ...f, budget: f.budget === '' ? null : Number(f.budget) })
      setOpen(false)
    }}>
      <Field label="Nombre"><input className="input" required value={f.name} onChange={set('name')} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Presupuesto (€)"><input className="input" type="number" min="0" value={f.budget} onChange={set('budget')} /></Field>
        <Field label="Fecha"><input className="input" type="date" value={f.eventDate} onChange={set('eventDate')} /></Field>
      </div>
      <Field label="Lugar"><input className="input" value={f.location} onChange={set('location')} /></Field>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>Guardar</button>
        <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </form>
  )
}
