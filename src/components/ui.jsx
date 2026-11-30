import { useEffect, useState } from 'react'

export function ErrorBox({ error }) {
  if (!error) return null
  return (
    <div role="alert" className="rounded-xl border border-berry-100 bg-berry-50 px-3 py-2 text-sm text-berry-700 dark:border-berry-700/40 dark:bg-berry-700/20 dark:text-berry-100">
      {String(error.message || error)}
    </div>
  )
}

export function Spinner({ label = 'Cargando…' }) {
  return <p className="py-10 text-center text-stone-400">{label}</p>
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-400">{hint}</span>}
    </label>
  )
}

export function PinInput({ value, onChange, autoFocus }) {
  return (
    <input
      className="input text-center font-mono text-2xl tracking-[.6em]"
      inputMode="numeric"
      autoComplete="off"
      pattern="\d{4}"
      maxLength={4}
      placeholder="••••"
      autoFocus={autoFocus}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
      aria-label="PIN de 4 dígitos"
    />
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-stone-100 p-1 dark:bg-stone-800/60">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`relative flex-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition ${
            value === t.id
              ? 'bg-white text-berry-600 shadow-sm dark:bg-stone-900'
              : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
          }`}
        >
          {t.label}
          {t.badge ? <span className="ml-1 inline-block h-2 w-2 rounded-full bg-berry-500 align-middle" /> : null}
        </button>
      ))}
    </div>
  )
}

export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true, error: null, data: null })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let alive = true
    fn()
      .then((data) => alive && setState({ loading: false, error: null, data }))
      .catch((error) => alive && setState((s) => ({ ...s, loading: false, error })))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { ...state, reload: () => setTick((t) => t + 1) }
}

export function formatDate(d) {
  if (!d) return null
  return new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function GroupFacts({ group }) {
  const facts = [
    group.budget != null && group.budget !== '' && ['💶', `Hasta ${Number(group.budget)} €`],
    group.event_date && ['📅', formatDate(group.event_date)],
    group.location && ['📍', group.location],
  ].filter(Boolean)
  if (!facts.length) return null
  return (
    <ul className="flex flex-wrap gap-2 text-sm">
      {facts.map(([icon, text]) => (
        <li key={icon} className="rounded-full bg-stone-100 px-3 py-1 dark:bg-stone-800">
          {icon} {text}
        </li>
      ))}
    </ul>
  )
}

export function confetti() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const colors = ['#d23c3c', '#f5c542', '#2f7d5b', '#ffffff', '#f08a8a']
  for (let i = 0; i < 90; i++) {
    const el = document.createElement('div')
    el.className = 'confetti'
    el.style.left = Math.random() * 100 + 'vw'
    el.style.background = colors[i % colors.length]
    el.style.animationDuration = 1.8 + Math.random() * 1.8 + 's'
    el.style.animationDelay = Math.random() * 0.4 + 's'
    el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px'
    document.body.appendChild(el)
    setTimeout(() => el.remove(), 4200)
  }
}
