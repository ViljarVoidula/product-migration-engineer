// Compare reviewed cases with sanitized, single-attempt Playwright results.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { check, fingerprint, id, validate } from './cases.js'

const args = process.argv.slice(2)
const label = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
const valid = x => typeof x === 'string' && label.test(x)

async function load(path, environment, build, { slice, role, fixture, ids }) {
  const lines = (await readFile(path, 'utf8')).trim().split('\n')
  const rows = new Map()
  let run
  for (const line of lines) {
    const row = JSON.parse(line)
    check(row.slice === slice && row.fixture === fixture && row.role === role && row.build === build &&
      row.environment === environment && typeof row.run === 'string' && row.run &&
      (!run || run === row.run) && !rows.has(row.id) && ids.includes(row.id) &&
      ['api','ui'].includes(row.kind) && typeof row.result === 'string' &&
      /^[a-f0-9]{64}$/.test(row.surface) && /^[a-f0-9]{64}$/.test(row.assertion))
    run = row.run
    rows.set(row.id, row)
  }
  return rows
}

async function compare(baseline, candidate, scope, approved) {
  const { slice, role, fixture, legacyBuild, targetBuild, ids } = scope
  check(ids.length && new Set(ids).size === ids.length &&
    [slice,role,fixture,legacyBuild,targetBuild,...ids].every(valid))
  const old = await load(baseline, 'legacy', legacyBuild, scope)
  const next = await load(candidate, 'target', targetBuild, scope)
  let matched = 0
  for (const key of ids) {
    const a = old.get(key), b = next.get(key)
    const issues = []
    if (a?.result !== 'pass') issues.push(a ? 'legacy-failed' : 'legacy-missing')
    if (b?.result !== 'pass') issues.push(b ? 'target-failed' : 'target-missing')
    if (a && b && (a.kind !== b.kind || a.assertion !== b.assertion)) issues.push('assertion-changed')
    if (a && b && a.surface !== b.surface) issues.push('route-or-locator-changed')
    if (approved && a) {
      const expected = approved.get(key)
      const { assertion, surface } = fingerprint(expected)
      if (a.kind !== expected.kind || a.assertion !== assertion || a.surface !== surface)
        issues.push('baseline-differs-from-plan')
    }
    if (issues.length) {
      console.log(role, key, ...issues)
      process.exitCode = 1
    } else matched++
  }
  console.log(role, 'Matching checks:', matched, '/', ids.length)
}

async function inventory([file, slice, legacyBuild, targetBuild, legacyDir, targetDir, ...extra]) {
  const plan = JSON.parse(await readFile(file, 'utf8'))
  check(!extra.length && plan.slice === slice && Array.isArray(plan.groups) && plan.groups.length)
  const seen = new Set()
  for (const { role, fixture, control, cases } of plan.groups) {
    check([role,fixture].every(x => valid(x) && id.test(x)))
    const key = JSON.stringify([role,fixture])
    check(!seen.has(key))
    seen.add(key)
    validate(cases, 'https://example.invalid')
    const approved = new Map(cases.map(c => [c.id, c]))
    if (role !== 'anonymous') {
      const c = approved.get(control)
      check(c && (c.kind === 'ui' ? c.text : c.status >= 200 && c.status < 300 && c.json))
    }
    const result = root => join(root,role,fixture,'run.jsonl')
    await compare(result(legacyDir),result(targetDir),{
      slice,role,fixture,legacyBuild,targetBuild,ids:[...approved.keys()]
    }, approved)
  }
}

try {
  if (args[0] === '--inventory') await inventory(args.slice(1))
  else {
    const [baseline,candidate,slice,role,fixture,legacyBuild,targetBuild,...ids] = args
    await compare(baseline,candidate,{slice,role,fixture,legacyBuild,targetBuild,ids})
  }
} catch {
  console.error('Invalid or incomplete evidence. Check inventory, paths, role controls, builds and run boundaries.')
  process.exitCode = 2
}
