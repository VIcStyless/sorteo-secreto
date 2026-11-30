import { useState } from 'react'
import { ErrorBox } from './ui.jsx'

export function WishlistView({ items, emptyText }) {
  if (!items?.length) return <p className="text-sm text-stone-400">{emptyText}</p>
  return (
    <ol className="stagger space-y-2">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-3 rounded-2xl border border-gold-300/50 bg-gradient-to-r from-gold-300/15 to-transparent px-3 py-2.5 dark:border-gold-500/20">
          <span className="mt-0.5 text-gold-500">★</span>
          <div className="min-w-0">
            <p className="font-medium">{it.title}</p>
            {it.url && (
              <a href={it.url} target="_blank" rel="noreferrer noopener" className="block truncate text-sm text-pine-600 underline dark:text-pine-500">
                {it.url.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

const MAX = 5

export function WishlistEditor({ initial, onSave }) {
  const [items, setItems] = useState(() => {
    const base = (initial || []).map((i) => ({ ...i }))
    while (base.length < 3) base.push({ title: '', url: '' })
    return base
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  const set = (i, k, v) => {
    setSaved(false)
    setItems((arr) => arr.map((it, j) => (j === i ? { ...it, [k]: v } : it)))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSave(items.filter((i) => i.title.trim()))
      setSaved(true)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="space-y-1.5 rounded-2xl border border-stone-200/80 bg-white/50 p-3 transition focus-within:border-berry-300 focus-within:shadow-sm dark:border-stone-800 dark:bg-white/[.02]">
          <div className="flex items-center gap-2">
            <span className="w-5 text-center font-display font-bold text-berry-500">{i + 1}</span>
            <input className="input" placeholder="Idea de regalo (p. ej. «Un libro de cocina»)" maxLength={120} value={it.title} onChange={(e) => set(i, 'title', e.target.value)} />
          </div>
          <input className="input ml-7 w-[calc(100%-1.75rem)] text-sm" type="url" placeholder="Enlace (opcional)" maxLength={500} value={it.url} onChange={(e) => set(i, 'url', e.target.value)} />
        </div>
      ))}
      {items.length < MAX && (
        <button type="button" className="btn-ghost" onClick={() => setItems((a) => [...a, { title: '', url: '' }])}>
          + Añadir otra idea
        </button>
      )}
      <ErrorBox error={error} />
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar lista'}</button>
        {saved && <span className="pop-in text-sm font-medium text-pine-600">✓ Guardada</span>}
      </div>
    </form>
  )
}
