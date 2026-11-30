import { useMemo } from 'react'

export default function Snow({ count = 36 }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const size = 3 + Math.random() * 5
        return {
          key: i,
          style: {
            left: `${Math.random() * 100}%`,
            width: size,
            height: size,
            opacity: 0.4 + Math.random() * 0.6,
            animationDuration: `${9 + Math.random() * 12}s`,
            animationDelay: `${-Math.random() * 20}s`,
            filter: size > 6 ? 'blur(1px)' : undefined,
          },
        }
      }),
    [count],
  )
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <span key={f.key} className="flake" style={f.style} />
      ))}
    </div>
  )
}
