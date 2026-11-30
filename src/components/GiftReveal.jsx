import { useState } from 'react'
import { confetti } from './ui.jsx'

export default function GiftReveal({ name, alreadySeen, onOpen }) {
  const [open, setOpen] = useState(alreadySeen)
  const [opening, setOpening] = useState(false)

  const handle = () => {
    if (open || opening) return
    setOpening(true)
    setTimeout(() => {
      setOpen(true)
      confetti()
      onOpen?.()
    }, 650)
  }

  if (open) {
    return (
      <div className="reveal-in py-4 text-center">
        <p className="text-sm uppercase tracking-widest text-stone-500">Te ha tocado regalar a</p>
        <p className="font-display mt-2 break-words text-5xl font-extrabold text-berry-600">{name}</p>
        <p className="mt-3 text-sm text-stone-400">🤫 Que no se entere nadie</p>
      </div>
    )
  }

  return (
    <div className="py-4 text-center">
      <button
        type="button"
        onClick={handle}
        className={`gift ${opening ? 'open' : 'shake'}`}
        aria-label="Abrir el regalo para ver a quién te ha tocado"
      >
        <span className="gift-bow">🎀</span>
        <span className="gift-lid" />
        <span className="gift-box" />
      </button>
      <p className="mt-4 font-medium">Toca el regalo para descubrir a quién te ha tocado</p>
      <p className="text-sm text-stone-400">Asegúrate de que nadie está mirando tu pantalla 👀</p>
    </div>
  )
}
