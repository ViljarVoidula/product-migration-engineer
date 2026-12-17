// Compare two complete, sanitized verification runs for one slice and role.
import { readFile } from 'node:fs/promises'

const [baseline, candidate, slice, role, fixture, legacyBuild, targetBuild, ...ids] = process.argv.slice(2)
const label = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
function requireValid(value) {
  if (!value) throw new Error()
}

async function load(path, environment, build) {
  const lines = (await readFile(path, 'utf8')).trim().split('\n')
  const rows = new Map()
  let run
  for (const line of lines) {
    const row = JSON.parse(line)
    requireValid(row.slice === slice && row.fixture === fixture && row.role === role && row.build === build &&
      row.environment === environment && typeof row.run === 'string' && row.run &&
      (!run || run === row.run) && !rows.has(row.id) && ids.includes(row.id) &&
      ['api','ui'].includes(row.kind) && typeof row.result === 'string' &&
      /^[a-f0-9]{64}$/.test(row.surface) && /^[a-f0-9]{64}$/.test(row.assertion))
    run = row.run
    rows.set(row.id, row)
  }
  return rows
}

try {
  requireValid(ids.length && new Set(ids).size === ids.length &&
    [slice,role,fixture,legacyBuild,targetBuild,...ids].every(x => typeof x === 'string' && label.test(x)))
  const old = await load(baseline, 'legacy', legacyBuild)
  const next = await load(candidate, 'target', targetBuild)
  let matched = 0
  for (const id of ids) {
    const a = old.get(id), b = next.get(id)
    const issues = []
    if (a?.result !== 'pass') issues.push(a ? 'legacy-failed' : 'legacy-missing')
    if (b?.result !== 'pass') issues.push(b ? 'target-failed' : 'target-missing')
    if (a && b && (a.kind !== b.kind || a.assertion !== b.assertion)) issues.push('assertion-changed')
    if (a && b && a.surface !== b.surface) issues.push('route-or-locator-changed')
    if (issues.length) {
      console.log(id, ...issues)
      process.exitCode = 1
    } else matched++
  }
  console.log('Matching checks:', matched, '/', ids.length)
} catch {
  console.error('Invalid evidence. Check slice, role, fixture, builds, environment, case IDs and run boundaries.')
  process.exitCode = 2
}
