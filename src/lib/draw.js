// Sorteo con restricciones: asigna a cada participante otra persona,
// sin autoasignaciones y respetando las exclusiones ("a no regala a b").
// Backtracking aleatorio empezando por los más restringidos.

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * @param {string[]} ids participantes
 * @param {{giver: string, receiver: string}[]} exclusions
 * @param {() => number} rng
 * @returns {Record<string,string> | null} giver -> receiver, o null si es imposible
 */
export function drawAssignments(ids, exclusions = [], rng = Math.random) {
  if (ids.length < 3) throw new Error('Hacen falta al menos 3 participantes para el sorteo')
  const banned = new Set(exclusions.map((e) => `${e.giver}>${e.receiver}`))
  const options = new Map(
    ids.map((g) => [g, ids.filter((r) => r !== g && !banned.has(`${g}>${r}`))]),
  )
  const givers = shuffle(ids, rng).sort((a, b) => options.get(a).length - options.get(b).length)
  const result = {}
  const taken = new Set()
  let steps = 0

  const solve = (i) => {
    if (i === givers.length) return true
    if (++steps > 200000) return false
    const g = givers[i]
    for (const r of shuffle(options.get(g), rng)) {
      if (taken.has(r)) continue
      taken.add(r)
      result[g] = r
      if (solve(i + 1)) return true
      taken.delete(r)
      delete result[g]
    }
    return false
  }

  return solve(0) ? result : null
}
