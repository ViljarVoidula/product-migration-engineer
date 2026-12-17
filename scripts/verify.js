import { chromium, request } from 'playwright'
import { createHash, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'

const [action, origin, profile, file, ...metadata] = process.argv.slice(2)
const id = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/
function check(ok) { if (!ok) throw new Error() }
function url(path) {
  check(typeof path === 'string' && /^\/(?![\/\\])/.test(path))
  const u = new URL(path, origin)
  check(u.origin === origin && !u.username && !u.password)
  return u.href
}
function validate(cases) {
  check(Array.isArray(cases) && cases.length && new Set(cases.map(c => c.id)).size === cases.length)
  for (const c of cases) {
    check(typeof c.id === 'string' && id.test(c.id))
    url(c.path)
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

async function login() {
  const browser = await chromium.launch({ headless: false })
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const page = await browser.newPage()
    await page.goto(url(file || '/'), { waitUntil: 'domcontentloaded' })
    await terminal.question('Sign in in Chromium. Return to the application, then press Enter here. ')
    check(new URL(page.url()).origin === origin)
    const state = await page.context().storageState({ indexedDB: true })
    state.origins = state.origins.filter(o => o.origin === origin)
    const host = new URL(origin).hostname
    state.cookies = state.cookies.filter(c => host === c.domain || (c.domain.startsWith('.') && (host.endsWith(c.domain) || host === c.domain.slice(1))))
    check(state.cookies.length || state.origins.length)
    return { state }
  } finally { terminal.close(); await browser.close() }
}

async function testCase(c, auth, browser) {
  if (c.kind === 'api') {
    const api = await request.newContext({ storageState: auth.state })
    try {
      const res = await api.get(url(c.path), {
        maxRedirects: 0, timeout: 10000,
        headers: auth.token ? { Authorization: 'Bearer ' + auth.token } : {}
      })
      if (res.status() !== c.status) return 'unexpected-status-' + res.status()
      if (c.json) {
        const body = await res.json()
        for (const [path, expected] of Object.entries(c.json)) {
          const value = path.split('.').reduce((obj, key) =>
            obj != null && Object.hasOwn(obj, key) ? obj[key] : undefined, body)
          if (value !== expected) return 'json-mismatch'
        }
      }
    } finally { await api.dispose() }
  } else {
    const context = await browser.newContext({ storageState: auth.state, serviceWorkers: 'block', acceptDownloads: false })
    try {
      let blocked = false
      await context.routeWebSocket('**/*', socket => socket.close())
      await context.route('**/*', route => {
        const req = route.request()
        if (new URL(req.url()).origin === origin && ['GET','HEAD'].includes(req.method())) return route.continue()
        blocked = true
        return route.abort()
      })
      const page = await context.newPage()
      page.setDefaultTimeout(10000)
      const res = await page.goto(url(c.path), { waitUntil: 'domcontentloaded' })
      if (!res?.ok() || page.url() !== url(c.path)) return 'navigation-failed'
      const locator = page.locator(c.visible)
      await locator.waitFor({ state: 'visible' })
      if (c.text && !(await locator.innerText()).includes(c.text)) return 'text-mismatch'
      if (blocked) return 'blocked-request'
    } finally { await context.close() }
  }
  return 'pass'
}

let problem = 'Check command, origin, profile and case file.'
async function main() {
  const u = new URL(origin)
  check(u.origin === origin && (u.protocol === 'https:' ||
    (u.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname))))
  check(profile && id.test(profile))
  const key = createHash('sha256').update(JSON.stringify([process.cwd(), origin, profile])).digest('hex')
  const dir = join(homedir(), '.migration-sessions')
  const path = join(dir, key + '.json')
  if (action !== 'run') {
    check(profile !== 'anonymous')
    if (action === 'clear') return rm(path, { force: true })
    let auth
    if (action === 'login') {
      problem = 'Browser login failed. Check Chromium, app origin and saved session support.'
      auth = await login()
    } else {
      check(action === 'token' && !file && !process.stdin.isTTY)
      let token = ''
      for await (const chunk of process.stdin) token += chunk
      token = token.trim()
      check(/^[!-~]+$/.test(token))
      auth = { token }
    }
    await mkdir(dir, { recursive: true, mode: 0o700 })
    const tmp = join(dir, randomUUID())
    await writeFile(tmp, JSON.stringify(auth), { mode: 0o600, flag: 'wx' })
    await rename(tmp, path)
    console.log('Profile saved. Verify it with a protected case.')
    return
  }
  const [slice, environment, build, fixture] = metadata
  check(!metadata.length || (metadata.length === 4 && id.test(slice) && id.test(fixture) &&
    ['legacy','target'].includes(environment) && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(build)))
  const run = randomUUID()
  const cases = JSON.parse(await readFile(file, 'utf8'))
  validate(cases)
  problem = 'Missing or invalid session. Sign in locally or choose anonymous.'
  const auth = profile === 'anonymous' ? {} : JSON.parse(await readFile(path, 'utf8'))
  const ui = cases.some(c => c.kind === 'ui')
  problem = 'Bearer profiles support API checks only. Use browser login for UI.'
  check(!ui || !auth.token)
  problem = 'Cannot launch Chromium. Check browser installation and permissions.'
  const browser = ui ? await chromium.launch() : null
  try {
    for (const c of cases) {
      let result
      try { result = await testCase(c, auth, browser) }
      catch { result = 'request-or-assertion-failed' }
      if (result !== 'pass') process.exitCode = 1
      // Compare expectations independently of host, route and UI locator.
      const expectation = c.kind === 'api'
        ? [c.status, Object.entries(c.json || {}).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0)]
        : [c.text ?? null]
      const evidence = metadata.length ? {
        slice, environment, build, fixture, role: profile, run,
        surface: createHash('sha256').update(JSON.stringify([c.path, c.visible])).digest('hex'),
        assertion: createHash('sha256').update(JSON.stringify(expectation)).digest('hex')
      } : {}
      console.log(JSON.stringify({ id: c.id, kind: c.kind, result, ...evidence }))
    }
  } finally { await browser?.close() }
}
main().catch(() => { console.error(problem); process.exitCode = 2 })
