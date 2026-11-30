import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function inviteUrl(code) {
  const base = window.location.href.split('#')[0]
  return `${base}#/g/${code}`
}

export default function ShareBox({ code, groupName }) {
  const url = inviteUrl(code)
  const [qr, setQr] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: '#1c1917', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(null))
  }, [url])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copia el enlace:', url)
    }
  }
  const share = () =>
    navigator.share?.({ title: groupName, text: `¡Únete a nuestro amigo invisible "${groupName}"!`, url }).catch(() => {})
  const wa = `https://wa.me/?text=${encodeURIComponent(`🎁 ¡Únete a nuestro amigo invisible "${groupName}"! ${url}`)}`

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      {qr && <img src={qr} alt="Código QR para unirse" className="h-40 w-40 rounded-xl border border-stone-200 bg-white p-1" />}
      <div className="w-full min-w-0 flex-1 space-y-3">
        <div>
          <span className="label">Código del grupo</span>
          <p className="font-mono text-3xl font-bold tracking-widest text-berry-600">{code}</p>
        </div>
        <input readOnly value={url} className="input text-sm" onFocus={(e) => e.target.select()} aria-label="Enlace de invitación" />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={copy}>{copied ? '¡Copiado!' : 'Copiar enlace'}</button>
          <a className="btn-secondary" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
          {typeof navigator !== 'undefined' && navigator.share && (
            <button className="btn-secondary" onClick={share}>Compartir…</button>
          )}
        </div>
      </div>
    </div>
  )
}
