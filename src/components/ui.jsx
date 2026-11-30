import { useEffect, useLayoutEffect, useRef, useState } from 'react'

export function ErrorBox({ error }) {
  if (!error) return null
  return (
    <div role="alert" className="pop-in rounded-xl border border-berry-100 bg-berry-50 px-3 py-2 text-sm text-berry-700 dark:border-berry-700/40 dark:bg-berry-700/20 dark:text-berry-100">
      {String(error.message || error)}
    </div>
  )
}

export function Spinner({ label = 'Cargando…' }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-stone-400">
      <span className="float text-4xl">🎁</span>
      <span className="typing" aria-label={label}><span /><span /><span /></span>
    </div>
  )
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
  const wrap = useRef(null)
  const [ind, setInd] = useState(null)
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector('[aria-selected="true"]')
    if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth })
  }, [value, tabs.length])
  return (
    <div ref={wrap} role="tablist" className="relative mb-4 flex gap-1 overflow-x-auto rounded-2xl bg-stone-900/5 p-1 dark:bg-white/5">
      {ind && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 top-1 rounded-xl bg-white shadow-sm transition-all duration-300 ease-out dark:bg-stone-800"
          style={{ left: ind.left, width: ind.width }}
        />
      )}
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`relative z-10 flex-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
            value === t.id ? 'text-berry-600 dark:text-berry-400' : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
          }`}
        >
          {t.label}
          {t.badge ? <span className="ml-1 inline-block h-2 w-2 animate-ping rounded-full bg-berry-500 align-middle" /> : null}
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
    <ul className="stagger flex flex-wrap gap-2 text-sm">
      {facts.map(([icon, text]) => (
        <li key={icon} className="rounded-full border border-stone-200/70 bg-white/70 px-3 py-1 shadow-sm dark:border-white/5 dark:bg-white/5">
          {icon} {text}
        </li>
      ))}
    </ul>
  )
}

export function confetti({ count = 120, origin } = {}) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const colors = ['#d23c3c', '#f5c542', '#2f7d5b', '#ffffff', '#e46565', '#f8d77a']
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div')
    el.className = 'confetti'
    const x = origin != null ? origin + (Math.random() - 0.5) * 40 : Math.random() * 100
    el.style.left = x + 'vw'
    el.style.background = colors[i % colors.length]
    el.style.setProperty('--drift', (Math.random() - 0.5) * 240 + 'px')
    el.style.animationDuration = 2 + Math.random() * 2 + 's'
    el.style.animationDelay = Math.random() * 0.5 + 's'
    const r = Math.random()
    if (r > 0.66) el.style.borderRadius = '50%'
    else if (r > 0.33) { el.style.width = '6px'; el.style.height = '18px' }
    document.body.appendChild(el)
    setTimeout(() => el.remove(), 5000)
  }
}
