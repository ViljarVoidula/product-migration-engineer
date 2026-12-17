import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const compare = fileURLToPath(new URL('../scripts/compare.js',import.meta.url))
const a = { id:'A',kind:'api',result:'pass',slice:'orders-01',role:'reader',fixture:'demo',
  environment:'legacy',build:'v1',run:'one',assertion:'a'.repeat(64),surface:'c'.repeat(64) }
const b = { ...a, environment:'target', build:'v2', run:'two' }
for (const [name, rows, status, match] of [
  ['equivalent',[b],0,/2 \/ 2/],
  ['missing case',[],1,/target-missing/],
  ['failed case',[{...b,result:'json-mismatch'}],1,/target-failed/],
  ['weaker expectation',[{...b,assertion:'b'.repeat(64)}],1,/assertion-changed/],
  ['different page',[{...b,surface:'d'.repeat(64)}],1,/route-or-locator-changed/],
  ['mixed runs',[b,{...b,id:'B',run:'three'}],2],
  ['duplicate case',[b,b],2],
  ['wrong role',[{...b,role:'admin'}],2],
  ['changed fixture',[{...b,fixture:'other'}],2],
  ['stale build',[{...b,build:'old'}],2],
  ['other slice',[{...b,slice:'orders-02'}],2],
  ['legacy reused as target',[a],2]
]) test(name, t => {
  const dir = mkdtempSync(join(tmpdir(),'compare-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const legacy = [a,{...a,id:'B'}]
  const target = rows.length > 1 ? rows : [...rows,{...b,id:'B'}]
  for (const [file,list] of [['old',legacy],['new',target]]) {
    writeFileSync(join(dir,file),list.map(x => JSON.stringify(x)).join('\n'))
  }
  const result = spawnSync(process.execPath,[compare,'old','new','orders-01','reader','demo','v1','v2','A','B'],
    {cwd:dir,encoding:'utf8'})
  assert.equal(result.status,status,result.stderr)
  if (match) assert.match(result.stdout,match)
})

import { mkdirSync } from 'node:fs'
import { fingerprint } from '../scripts/cases.js'

test('approved inventory binds all groups and detects coordinated changes', t => {
  const dir = mkdtempSync(join(tmpdir(),'inventory-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const c = {id:'A',kind:'api',path:'/me',status:200,json:{role:'reader'}}
  const plan = {slice:a.slice,groups:[{role:'reader',fixture:'demo',control:'A',cases:[c]}]}
  function run(code) {
    writeFileSync(join(dir,'plan.json'),JSON.stringify(plan))
    const result = spawnSync(process.execPath,[compare,'--inventory','plan.json',a.slice,'v1','v2','old','new'],
      {cwd:dir,encoding:'utf8'})
    assert.equal(result.status,code,result.stderr)
  }
  for (const [file,row] of [['old',a],['new',b]]) {
    const subdir = join(dir,file,'reader','demo')
    mkdirSync(subdir,{recursive:true})
    writeFileSync(join(subdir,'run.jsonl'),JSON.stringify({...row,...fingerprint(c)}))
  }
  run(0)
  c.json.role = 'admin'
  run(1)
  c.json.role = 'reader'
  plan.groups[0].control = 'missing'
  run(2)
  plan.groups[0].control = 'A'
  plan.groups.push({role:'anonymous',fixture:'demo',cases:[{...c,status:401}]})
  run(2)
})
