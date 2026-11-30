import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/index.js'
import { getSession, rememberGroup, setSession } from '../lib/session.js'
import { ErrorBox, Field, GroupFacts, PinInput, Spinner, Tabs, useAsync } from '../components/ui.jsx'

export default function GroupEntry() {
  const { code: rawCode } = useParams()
  const code = rawCode.toUpperCase()
  const nav = useNavigate()
  const session = getSession(code)
  const info = useAsync(() => api.groupInfo(code), [code])
  const [tab, setTab] = useState(null)
  const [name, setName] = useState('')
  const [who, setWho] = useState('')
  const [receiver, setReceiver] = useState('')
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const g = info.data
  useEffect(() => {
    if (g && !tab) setTab(g.status === 'open' ? 'new' : 'back')
  }, [g, tab])

  if (session) return <Navigate to={`/g/${code}/yo`} replace />
  if (info.loading) return <Spinner />
  if (info.error) return <ErrorBox error={info.error} />

  const enter = async (pid, warning) => {
    setSession(code, { pid, pin })
    rememberGroup(code, { name: g.name })
    nav(`/g/${code}/yo`, warning ? { state: { warning } } : undefined)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (tab === 'new') {
        const res = await api.joinGroup(code, name, pin, g.mode === 'manual' ? receiver : null)
        await enter(res.participant_id, res.warning)
      } else {
        await api.participantView(code, who, pin) // valida el PIN
        await enter(who)
      }
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  const tabs = [
    ...(g.status === 'open' ? [{ id: 'new', label: 'Soy nuevo' }] : []),
    { id: 'back', label: 'Ya estoy dentro' },
  ]

  return (
    <div className="stagger space-y-4">
      <div className="text-center">
        <p className="float mb-2 inline-block text-5xl">💌</p>
        <p className="text-xs font-semibold uppercase tracking-[.3em] text-stone-400">Te han invitado a</p>
        <h1 className="font-display mt-1 text-4xl font-extrabold"><span className="text-gradient">{g.name}</span></h1>
        <div className="mt-3 flex justify-center">
          <GroupFacts group={g} />
        </div>
      </div>

      <form onSubmit={submit} className="card space-y-4">
        <Tabs tabs={tabs} value={tab} onChange={(t) => { setTab(t); setError(null) }} />
        {tab === 'new' ? (
          <>
            <Field label="Tu nombre" hint="Como te conoce el grupo">
              <input className="input" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </Field>
            <Field label="Elige un PIN de 4 dígitos" hint="Lo necesitarás para entrar desde otro dispositivo. ¡No lo olvides!">
              <PinInput value={pin} onChange={setPin} />
            </Field>
            {g.mode === 'manual' && (
              <Field label="¿A quién te tocó regalar?" hint="El sorteo de este grupo ya está hecho. Solo lo verás tú. Si tu persona aún no está en la lista, podrás indicarlo más tarde.">
                <select className="input" value={receiver} onChange={(e) => setReceiver(e.target.value)}>
                  <option value="">{g.participants.length ? 'Elegir más tarde…' : 'Aún no hay nadie: lo indicarás más tarde'}</option>
                  {g.participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </Field>
            )}
          </>
        ) : (
          <>
            {g.participants.length === 0 ? (
              <p className="text-sm text-stone-500">Todavía no hay nadie en este grupo.</p>
            ) : (
              <Field label="¿Quién eres?">
                <select className="input" required value={who} onChange={(e) => setWho(e.target.value)}>
                  <option value="">Elige tu nombre…</option>
                  {g.participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Tu PIN">
              <PinInput value={pin} onChange={setPin} />
            </Field>
          </>
        )}
        <ErrorBox error={error} />
        <button className="btn-primary shine w-full" disabled={busy || pin.length !== 4 || (tab === 'back' && !who)}>
          {busy ? 'Un momento…' : tab === 'new' ? 'Unirme al grupo' : 'Entrar'}
        </button>
        {g.status !== 'open' && tab === 'back' && (
          <p className="text-center text-xs text-stone-400">El grupo ya está cerrado, así que no se pueden unir personas nuevas.</p>
        )}
      </form>

      {g.participants.length > 0 && (
        <p className="text-center text-sm text-stone-500">
          Ya {g.participants.length === 1 ? 'está' : 'están'}: {g.participants.map((p) => p.name).join(', ')}
        </p>
      )}
    </div>
  )
}
