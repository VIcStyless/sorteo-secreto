import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/index.js'
import { rememberGroup } from '../lib/session.js'
import { ErrorBox, Field } from '../components/ui.jsx'

// Extrae código y token de un enlace de organizador pegado entero.
export function parseAdminLink(text) {
  const m = String(text || '').match(/g\/([A-Za-z0-9]{6})\/admin\/([A-Za-z0-9]+)/)
  return m ? { code: m[1].toUpperCase(), token: m[2] } : null
}

export default function CreateGroup() {
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', budget: '', eventDate: '', location: '', prevLink: '', mode: 'draw' })
  const [showPrev, setShowPrev] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    let prev = null
    if (showPrev && f.prevLink.trim()) {
      prev = parseAdminLink(f.prevLink)
      if (!prev) return setError(new Error('Ese no parece un enlace de organizador válido'))
    }
    setBusy(true)
    try {
      const res = await api.createGroup({
        name: f.name,
        budget: f.budget === '' ? null : Number(f.budget),
        eventDate: f.eventDate,
        location: f.location,
        prevCode: prev?.code,
        prevToken: prev?.token,
        mode: f.mode,
      })
      rememberGroup(res.code, { name: f.name, adminToken: res.admin_token })
      nav(`/g/${res.code}/admin/${res.admin_token}?nuevo=1`)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <div className="flex items-center gap-3"><span className="float text-4xl">✨</span><h1 className="font-display text-3xl font-extrabold">Nuevo grupo</h1></div>
      <Field label="Nombre del grupo">
        <input className="input" required maxLength={80} placeholder="Navidad Familia 2026" value={f.name} onChange={set('name')} autoFocus />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Presupuesto máximo (€)">
          <input className="input" type="number" min="0" step="1" placeholder="30" value={f.budget} onChange={set('budget')} />
        </Field>
        <Field label="Fecha de entrega">
          <input className="input" type="date" value={f.eventDate} onChange={set('eventDate')} />
        </Field>
      </div>
      <Field label="Lugar">
        <input className="input" maxLength={120} placeholder="Casa de la abuela" value={f.location} onChange={set('location')} />
      </Field>

      <ModePicker value={f.mode} onChange={(mode) => setF({ ...f, mode })} />

      {f.mode === 'draw' && <div className="rounded-xl bg-stone-50 p-3 dark:bg-stone-800/50">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={showPrev} onChange={(e) => setShowPrev(e.target.checked)} className="h-4 w-4 accent-berry-600" />
          Repetir un grupo del año pasado
        </label>
        {showPrev && (
          <div className="mt-3">
            <Field label="Enlace de organizador del grupo anterior" hint="Se copian los participantes (con sus mismos PIN) y se prohíbe repetir las parejas del año pasado.">
              <input className="input text-sm" placeholder="https://…/#/g/ABC123/admin/…" value={f.prevLink} onChange={set('prevLink')} />
            </Field>
          </div>
        )}
      </div>}

      <ErrorBox error={error} />
      <button className="btn-primary shine w-full py-3" disabled={busy}>{busy ? 'Creando…' : 'Crear grupo'}</button>
    </form>
  )
}

export const MODES = [
  { id: 'draw', icon: '🎲', title: 'Sortear con la app', text: 'La app hace el sorteo con vuestras reglas. Nadie sabe las parejas.' },
  { id: 'manual', icon: '📝', title: 'Ya lo tenemos sorteado', text: 'Cada uno indica a quién le tocó al unirse. Usáis la app para listas, chat y revelación.' },
]

export function ModePicker({ value, onChange, disabled }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="label">¿Cómo se reparten los amigos invisibles?</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {MODES.map((m) => {
          const active = value === m.id
          return (
            <label
              key={m.id}
              className={`flex cursor-pointer gap-3 rounded-2xl border p-3 transition ${
                active
                  ? 'border-berry-400 bg-berry-50 ring-4 ring-berry-500/10 dark:border-berry-500 dark:bg-berry-900/20'
                  : 'border-stone-200 bg-white/60 hover:border-stone-300 dark:border-stone-700 dark:bg-white/[.02]'
              }`}
            >
              <input type="radio" name="mode" value={m.id} checked={active} onChange={() => onChange(m.id)} className="sr-only" />
              <span className={`text-2xl transition ${active ? 'scale-110' : ''}`}>{m.icon}</span>
              <span>
                <span className="block font-semibold">{m.title}</span>
                <span className="block text-xs text-stone-500 dark:text-stone-400">{m.text}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
