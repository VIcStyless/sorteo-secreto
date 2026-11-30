import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { confetti } from './ui.jsx'

// Animación de "tómbola" mientras se hace el sorteo en el servidor.
// Solo baraja nombres: nunca muestra las parejas.
export default function DrawOverlay({ names, run, onClose }) {
  const [state, setState] = useState('spinning') // spinning | done | error
  const [error, setError] = useState(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const minDelay = new Promise((r) => setTimeout(r, 2600))
    Promise.all([run(), minDelay])
      .then(() => {
        setState('done')
        confetti({ count: 160 })
      })
      .catch((e) => {
        setError(e)
        setState('error')
      })
  }, [run])

  const reel = [...names, ...names]

  return createPortal(
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Sorteo">
      <div className="pop-in w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl dark:bg-stone-900">
        {state === 'spinning' && (
          <>
            <p className="text-5xl"><span className="rumble">🎲</span></p>
            <h2 className="font-display mt-3 text-2xl font-extrabold">Sorteando…</h2>
            <div className="slot relative mx-auto mt-4 w-56 rounded-2xl border border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-950">
              <div className="slot-reel" style={{ animationDuration: `${Math.max(0.25, names.length * 0.09)}s` }}>
                {reel.map((n, i) => (
                  <p key={i} className="font-display grid h-16 place-items-center truncate px-3 text-2xl font-bold text-berry-600">{n}</p>
                ))}
              </div>
              <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-white via-transparent to-white dark:from-stone-950 dark:to-stone-950" />
            </div>
            <p className="mt-4 text-sm text-stone-400">Mezclando {names.length} nombres sin mirar 🙈</p>
          </>
        )}
        {state === 'done' && (
          <>
            <p className="pop-in text-6xl">🎉</p>
            <h2 className="font-display mt-2 text-2xl font-extrabold">¡Sorteo hecho!</h2>
            <p className="mt-2 text-sm text-stone-500">Cada participante ya puede entrar con su PIN y abrir su regalo. Ni tú sabes quién le toca a quién.</p>
            <button className="btn-primary mt-5 w-full" onClick={onClose} autoFocus>¡Genial!</button>
          </>
        )}
        {state === 'error' && (
          <>
            <p className="text-5xl">😬</p>
            <h2 className="font-display mt-2 text-xl font-extrabold">No se ha podido sortear</h2>
            <p className="mt-2 text-sm text-berry-700 dark:text-berry-400">{String(error?.message || error)}</p>
            <button className="btn-secondary mt-5 w-full" onClick={onClose} autoFocus>Volver</button>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
