// Recuerda en este dispositivo quién eres en cada grupo y los enlaces de organizador.
const safe = (fn, fallback) => {
  try {
    return fn()
  } catch {
    return fallback
  }
}
const read = (k) => safe(() => JSON.parse(localStorage.getItem(k)), null)
const write = (k, v) => safe(() => (v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v))))

export const getSession = (code) => read(`ss:me:${code}`)
export const setSession = (code, s) => write(`ss:me:${code}`, s)
export const clearSession = (code) => write(`ss:me:${code}`, null)

export function rememberGroup(code, info) {
  const all = read('ss:groups') || {}
  all[code] = { ...(all[code] || {}), ...info, code, at: Date.now() }
  write('ss:groups', all)
}
export const myGroups = () => Object.values(read('ss:groups') || {}).sort((a, b) => b.at - a.at)
export function forgetGroup(code) {
  const all = read('ss:groups') || {}
  delete all[code]
  write('ss:groups', all)
  clearSession(code)
}
