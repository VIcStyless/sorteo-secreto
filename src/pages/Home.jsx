import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { forgetGroup, myGroups } from '../lib/session.js'

const steps = [
  ['✍️', 'Crea el grupo', 'Pon presupuesto, fecha y lugar.'],
  ['🔗', 'Invita', 'Comparte el enlace o el QR. Cada uno entra con su PIN.'],
  ['🚫', 'Pon reglas', 'Parejas que no se regalan entre sí, sin repetir el año pasado…'],
  ['🎲', 'Sortea', 'Nadie (ni tú) sabe quién regala a quién.'],
]

export default function Home() {
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const [groups, setGroups] = useState(myGroups)

  const go = (e) => {
    e.preventDefault()
    const c = code.trim().toUpperCase()
    if (c) nav(`/g/${c}`)
  }

  return (
    <div className="space-y-8">
      <section className="pt-6 text-center">
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
          El amigo invisible,
          <br />
          <span className="text-berry-600">sin papelitos.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-stone-500 dark:text-stone-400">
          Sorteo con exclusiones, listas de deseos y un chat anónimo para preguntar tallas sin delatarte.
        </p>
        <Link to="/nuevo" className="btn-primary mt-6 px-6 py-3 text-lg">
          Crear un grupo
        </Link>
      </section>

      <form onSubmit={go} className="card flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="label">¿Te han invitado? Escribe el código</span>
          <input className="input font-mono uppercase tracking-widest" placeholder="ABC123" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <button className="btn-secondary" disabled={!code.trim()}>Entrar</button>
      </form>

      {groups.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold">Tus grupos en este dispositivo</h2>
          <ul className="space-y-2">
            {groups.map((g) => (
              <li key={g.code} className="card flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{g.name || g.code}</p>
                  <p className="font-mono text-xs text-stone-400">{g.code}</p>
                </div>
                <Link to={`/g/${g.code}`} className="btn-secondary px-3 py-1.5 text-sm">Abrir</Link>
                {g.adminToken && (
                  <Link to={`/g/${g.code}/admin/${g.adminToken}`} className="btn-secondary px-3 py-1.5 text-sm">Organizar</Link>
                )}
                <button
                  className="btn-ghost"
                  aria-label={`Olvidar ${g.name || g.code}`}
                  onClick={() => {
                    if (confirm('¿Olvidar este grupo en este dispositivo? (El grupo no se borra)')) {
                      forgetGroup(g.code)
                      setGroups(myGroups())
                    }
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-2">
        {steps.map(([icon, title, text], i) => (
          <div key={title} className="card flex gap-3 p-4">
            <span className="text-2xl">{icon}</span>
            <div>
              <p className="font-semibold">
                {i + 1}. {title}
              </p>
              <p className="text-sm text-stone-500 dark:text-stone-400">{text}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
