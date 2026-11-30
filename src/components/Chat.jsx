import { useEffect, useRef, useState } from 'react'
import { ErrorBox } from './ui.jsx'

function Thread({ title, subtitle, messages, onSend, placeholder }) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const box = useRef(null)

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight
  }, [messages.length])

  const submit = async (e) => {
    e.preventDefault()
    if (!text.trim()) return
    setSending(true)
    setError(null)
    try {
      await onSend(text)
      setText('')
    } catch (err) {
      setError(err)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="card space-y-3">
      <div>
        <h3 className="font-display text-lg font-bold">{title}</h3>
        <p className="text-sm text-stone-500">{subtitle}</p>
      </div>
      <div ref={box} className="max-h-80 min-h-28 space-y-2 overflow-y-auto scroll-smooth rounded-2xl bg-stone-900/[.03] p-3 dark:bg-black/30">
        {messages.length === 0 && <p className="py-6 text-center text-sm text-stone-400">💌 Aún no hay mensajes</p>}
        {messages.map((m) => (
          <div key={m.id} className={`pop-in flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.mine ? 'rounded-br-sm bg-gradient-to-br from-berry-500 to-berry-600 text-white shadow-sm' : 'rounded-bl-sm bg-white shadow-sm dark:bg-stone-800'}`}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={`mt-0.5 text-[10px] ${m.mine ? 'text-berry-100' : 'text-stone-400'}`}>
                {new Date(m.created_at).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input className="input" placeholder={placeholder} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary shrink-0" disabled={sending || !text.trim()}>Enviar</button>
      </form>
      <ErrorBox error={error} />
    </section>
  )
}

export default function Chat({ targetName, messages, onSend }) {
  return (
    <div className="stagger space-y-4">
      <Thread
        title={`Con ${targetName}`}
        subtitle={`Tú eres anónimo. Pregúntale lo que necesites para acertar con el regalo.`}
        messages={messages.target}
        placeholder="¿Qué talla usas? ¿Te gusta el chocolate?…"
        onSend={(t) => onSend('target', t)}
      />
      <Thread
        title="Con tu amigo invisible"
        subtitle="Alguien del grupo te va a regalar algo. No sabes quién, pero puedes responderle aquí."
        messages={messages.santa}
        placeholder="Responde a tu amigo invisible…"
        onSend={(t) => onSend('santa', t)}
      />
    </div>
  )
}
