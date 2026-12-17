import { createHash } from 'node:crypto'

export const id = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/
export function check(ok) { if (!ok) throw new Error() }
export function url(path, origin) {
  check(typeof path === 'string' && /^\/(?![\/\\])/.test(path))
  const u = new URL(path, origin)
  check(u.origin === origin && !u.username && !u.password)
  return u.href
}
export function validate(cases, origin) {
  check(Array.isArray(cases) && cases.length && new Set(cases.map(c => c.id)).size === cases.length)
  for (const c of cases) {
    check(typeof c.id === 'string' && id.test(c.id))
    url(c.path, origin)
    const keys = c.kind === 'api' ? ['status','json'] : ['visible','text']
    check(Object.keys(c).every(k => ['kind','id','path',...keys].includes(k)))
    if (c.kind === 'api') {
      check(Number.isInteger(c.status) && c.status >= 100 && c.status <= 599)
      if (c.json !== undefined) {
        check(c.json && typeof c.json === 'object' && !Array.isArray(c.json) && Object.keys(c.json).length)
        check(Object.values(c.json).every(v => v === null || typeof v !== 'object'))
      }
    } else {
      check(c.kind === 'ui' && typeof c.visible === 'string' && c.visible.trim())
      check(c.text === undefined || (typeof c.text === 'string' && c.text.trim()))
    }
  }
}

function digest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

export function fingerprint(c) {
  const expected = c.kind === 'api'
    ? [c.status, Object.entries(c.json || {}).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)]
    : [c.text ?? null]
  return { surface: digest([c.path, c.visible]), assertion: digest(expected) }
}
