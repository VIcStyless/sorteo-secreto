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
      <section className="stagger relative pt-4 text-center">
        <div className="relative mx-auto mb-2 h-28 w-28" aria-hidden="true">
          <span className="float absolute inset-0 grid place-items-center text-7xl drop-shadow-[0_12px_18px_rgba(185,28,28,.35)]">🎁</span>
          <span className="float absolute -left-4 top-2 text-xl" style={{ animationDelay: '-1s' }}>✨</span>
          <span className="float absolute -right-3 top-8 text-lg" style={{ animationDelay: '-2s' }}>⭐</span>
          <span className="float absolute bottom-0 left-0 text-base" style={{ animationDelay: '-3s' }}>❄️</span>
        </div>
        <h1 className="font-display text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
          El amigo invisible,
          <br />
          <span className="text-gradient">sin papelitos.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-stone-500 dark:text-stone-400">
          Sorteo con exclusiones, listas de deseos y un chat anónimo para preguntar tallas sin delatarte.
        </p>
        <div>
          <Link to="/nuevo" className="btn-primary shine mt-7 px-7 py-3.5 text-lg">
            Crear un grupo <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <form onSubmit={go} className="card fade-up flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="label">¿Te han invitado? Escribe el código</span>
          <input className="input font-mono uppercase tracking-widest" placeholder="ABC123" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <button className="btn-secondary" disabled={!code.trim()}>Entrar</button>
      </form>

      {groups.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold">Tus grupos en este dispositivo</h2>
          <ul className="stagger space-y-2">
            {groups.map((g) => (
              <li key={g.code} className="card card-hover flex items-center gap-3 p-3">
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

      <section className="stagger grid gap-3 sm:grid-cols-2">
        {steps.map(([icon, title, text], i) => (
          <div key={title} className="card card-hover flex gap-3 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-berry-50 text-2xl dark:bg-berry-900/30">{icon}</span>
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
