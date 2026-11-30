import { useEffect, useRef, useState } from 'react'
import { confetti } from './ui.jsx'

const SPARKS = ['✨', '⭐', '❄️', '✨', '🎉', '⭐', '✨', '❄️']

export default function GiftReveal({ name, alreadySeen, onOpen }) {
  // idle → shaking → opening → open
  const [phase, setPhase] = useState(alreadySeen ? 'open' : 'idle')
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  const handle = () => {
    if (phase !== 'idle') return
    navigator.vibrate?.([30, 40, 30, 40, 60])
    setPhase('shaking')
    later(() => setPhase('opening'), 1000)
    later(() => {
      setPhase('open')
      confetti()
      onOpen?.()
    }, 1500)
  }

  if (phase === 'open') {
    return (
      <div className="relative overflow-hidden py-8 text-center">
        <div className="rays" aria-hidden="true" />
        {!alreadySeen &&
          SPARKS.map((s, i) => {
            const a = (i / SPARKS.length) * Math.PI * 2
            return (
              <span key={i} className="sparkle left-1/2 top-1/2" aria-hidden="true"
                style={{ '--dx': `${Math.cos(a) * 140}px`, '--dy': `${Math.sin(a) * 90}px`, animationDelay: `${i * 40}ms` }}>
                {s}
              </span>
            )
          })}
        <p className="fade-up relative text-xs font-semibold uppercase tracking-[.3em] text-stone-500">Te ha tocado regalar a</p>
        <p className="reveal-name font-display relative mt-3 break-words text-5xl font-extrabold sm:text-6xl">
          <span className="text-gradient">{name}</span>
        </p>
        <p className="fade-up relative mt-4 text-sm text-stone-400" style={{ animationDelay: '.6s' }}>🤫 Que no se entere nadie</p>
      </div>
    )
  }

  const cls = phase === 'idle' ? 'idle' : phase === 'shaking' ? 'shaking' : 'open'
  return (
    <div className="py-6 text-center">
      <button type="button" onClick={handle} className={`gift ${cls}`} aria-label="Abrir el regalo para ver a quién te ha tocado">
        <span className="gift-glow" />
        <span className="gift-bow">🎀</span>
        <span className="gift-lid" />
        <span className="gift-box" />
      </button>
      <p className="mt-6 font-display text-lg font-bold">
        {phase === 'idle' ? 'Toca el regalo para descubrirlo' : '¡Abriendo…!'}
      </p>
      <p className="text-sm text-stone-400">Asegúrate de que nadie está mirando tu pantalla 👀</p>
    </div>
  )
}
