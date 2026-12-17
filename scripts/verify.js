import { check, fingerprint, id, url, validate } from './cases.js'
import { chromium, request } from 'playwright'
import { createHash, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { lstat, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'

const [action, origin, profile, file, ...metadata] = process.argv.slice(2)
async function login() {
  const browser = await chromium.launch({ headless: false })
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const page = await browser.newPage()
    await page.goto(url(file || '/', origin), { waitUntil: 'domcontentloaded' })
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
      const res = await api.get(url(c.path, origin), {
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
      await context.routeWebSocket('**/*', socket => { blocked = true; return socket.close() })
      await context.route('**/*', async route => {
        const req = route.request()
        if (new URL(req.url()).origin === origin && ['GET','HEAD'].includes(req.method())) {
          // Browser redirects may bypass the route callback. Inspect each first response.
          try {
            const response = await route.fetch({ maxRedirects: 0, timeout: 10000 })
            if (response.status() < 300 || response.status() >= 400 || response.status() === 304) {
              return await route.fulfill({ response })
            }
          } catch { blocked = true }
        }
        blocked = true
        return route.abort()
      })
      const page = await context.newPage()
      page.setDefaultTimeout(10000)
      const res = await page.goto(url(c.path, origin), { waitUntil: 'domcontentloaded' }).catch(() => null)
      if (!res?.ok() || page.url() !== url(c.path, origin)) return 'navigation-failed'
      const locator = page.locator(c.visible)
      await locator.waitFor({ state: 'visible' })
      if (c.text && (await locator.innerText()).trim() !== c.text.trim()) return 'text-mismatch'
      if (page.url() !== url(c.path, origin)) return 'navigation-failed'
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
  async function checkDirectory() {
    const info = await lstat(dir)
    check(info.isDirectory() && (process.platform === 'win32' ||
      (info.uid === process.getuid() && !(info.mode & 0o077))))
  }
  if (action !== 'run') {
    check(!metadata.length)
    check(profile !== 'anonymous')
    if (action === 'clear') {
      check(!file)
      try { await checkDirectory() } catch (e) { if (e.code === 'ENOENT') return; throw e }
      return rm(path, { force: true })
    }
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
    await checkDirectory()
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
  const input = JSON.parse(await readFile(file, 'utf8'))
  let cases = input
  if (!Array.isArray(input)) {
    check(metadata.length && input.slice === slice && Array.isArray(input.groups))
    const groups = input.groups.filter(g => g.role === profile && g.fixture === fixture)
    check(groups.length === 1)
    cases = groups[0].cases
  }
  validate(cases, origin)
  problem = 'Missing or invalid session. Sign in locally or choose anonymous.'
  let auth = {}
  if (profile !== 'anonymous') {
    await checkDirectory()
    const info = await lstat(path)
    check(info.isFile() && (process.platform === 'win32' ||
      (info.uid === process.getuid() && !(info.mode & 0o077))))
    auth = JSON.parse(await readFile(path, 'utf8'))
    const validToken = typeof auth.token === 'string' && /^[!-~]+$/.test(auth.token)
    const validState = Array.isArray(auth.state?.cookies) && Array.isArray(auth.state?.origins) &&
      (auth.state.cookies.length || auth.state.origins.some(o => o.origin === origin))
    check((validToken && !auth.state) || (validState && !auth.token))
  }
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
      const evidence = metadata.length ? {
        slice, environment, build, fixture, role: profile, run, ...fingerprint(c)
      } : {}
      console.log(JSON.stringify({ id: c.id, kind: c.kind, result, ...evidence }))
    }
  } finally { await browser?.close() }
}
main().catch(() => { console.error(problem); process.exitCode = 2 })
