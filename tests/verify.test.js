import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile, readdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

test('migration verification against a disposable application', async t => {
  const home = await mkdtemp(join(tmpdir(), 'migration-'))
  let writes = 0, redirected = 0
  const secret = 'never-print-this'
  const server = createServer((req, res) => {
    if (req.method !== 'GET') writes++
    if (req.url === '/private' && req.headers.cookie !== 'session=test') {
      res.writeHead(302,{ location: '/orders' })
      return res.end()
    }
    if (req.url === '/unexpected') redirected++
    if (req.url === '/bounce') {
      res.writeHead(302,{ location: '/unexpected' })
      return res.end()
    }
    if (req.url === '/orders' || req.url === '/private') {
      res.setHeader('content-type','text/html')
      return res.end('<h1>Orders</h1>')
    }
    if (req.url === '/redirect') {
      res.writeHead(302,{ location: '/orders' })
      return res.end()
    }
    if (req.url === '/write') {
      res.setHeader('content-type','text/html')
      return res.end('<body><script>fetch("/api",{method:"POST"}).catch(()=>document.body.innerHTML="<h1>Blocked</h1>")</script></body>')
    }
    if (req.headers.authorization !== 'Bearer ' + secret && req.headers.cookie !== 'session=test') res.statusCode = 401
    res.end(JSON.stringify({ order: { status: 'paid' }, secret }))
  })
  t.after(async () => { server.close(); await rm(home,{recursive:true,force:true}) })
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  const origin = 'http://127.0.0.1:' + server.address().port
  const runner = fileURLToPath(new URL('../scripts/verify.js',import.meta.url))
  async function run(action, profile, cases, code = 0, target = origin, metadata = []) {
    if (cases) await writeFile(join(home,'cases.json'),JSON.stringify(cases))
    const args = [runner,action,target,profile]
    if (cases) args.push('cases.json', ...metadata)
    const child = spawn(process.execPath,args,{cwd:home,env:{...process.env,HOME:home,
      PLAYWRIGHT_BROWSERS_PATH:process.env.PLAYWRIGHT_BROWSERS_PATH || join(process.env.HOME,'.cache/ms-playwright')}})
    let out = ''
    for (const stream of [child.stdout,child.stderr]) stream.on('data',data => out += data)
    child.stdin.end(action === 'token' ? secret : '')
    const status = await new Promise(resolve => child.on('close',resolve))
    assert.ok(!out.includes(secret))
    assert.equal(status,code,out)
    return out
  }
  const api = { id:'REQ-1',kind:'api',path:'/api',status:200,json:{'order.status':'paid'} }
  await run('run','anonymous',[{...api,status:401}])
  await run('token','reader')
  const dir = join(home,'.migration-sessions')
  const session = join(dir,(await readdir(dir))[0])
  assert.equal((await stat(session)).mode & 0o777,0o600)
  const inventory = {slice:'orders-01',groups:[{role:'reader',fixture:'demo',control:'REQ-1',cases:[api]}]}
  await run('run','reader',inventory,2,origin,['orders-02','legacy','v1','demo'])
  const old = await run('run','reader',inventory,0,origin,['orders-01','legacy','v1','demo'])
  const next = await run('run','reader',[api],0,origin,['orders-01','target','v2','demo'])
  assert.equal(JSON.parse(old).assertion,JSON.parse(next).assertion)
  assert.equal(JSON.parse(old).fixture,'demo')
  await writeFile(join(home,'plan.json'), JSON.stringify(inventory))
  for (const [name,data] of [['old',old],['new',next]]) {
    const folder = join(home,name,'reader','demo')
    await mkdir(folder,{recursive:true})
    await writeFile(join(folder,'run.jsonl'),data)
  }
  const compare = fileURLToPath(new URL('../scripts/compare.js',import.meta.url))
  const child = spawn(process.execPath,[compare,'--inventory','plan.json','orders-01','v1','v2','old','new'],{cwd:home})
  assert.equal(await new Promise(resolve => child.on('close',resolve)),0)
  await run('run','reader',[api],2,'https://example.invalid')
  await run('run','reader',[{...api,path:'//example.invalid'}],2)
  await run('run','reader',[{...api,method:'POST'}],2)
  assert.match(await run('run','reader',[{...api,path:'/redirect'}],1),/unexpected-status-302/)
  assert.match(await run('run','reader',[{...api,json:{missing:true}}],1),/json-mismatch/)
  await writeFile(session,'{}')
  await run('run','reader',[{...api,status:401}],2)
  await writeFile(session,JSON.stringify({state:{origins:[],cookies:[{name:'session',value:'test',domain:'127.0.0.1',path:'/',expires:-1,httpOnly:true,secure:false,sameSite:'Lax'}]}}))
  await run('run','reader',[api])
  const protectedUI = { id:'private',kind:'ui',path:'/private',visible:'h1',text:'Orders' }
  await run('run','reader',[protectedUI])
  await run('clear','reader')
  await run('run','reader',[api],2)
  const ui = { id:'REQ-2',kind:'ui',path:'/orders',visible:'h1',text:'Orders' }
  const result = await run('run','anonymous',[ui,protectedUI,{...ui,id:'bounce',path:'/bounce'},{...ui,id:'wrong',text:'Order'},{...ui,id:'blocked',path:'/write',text:'Blocked'}],1)
  assert.match(result,/"result":"pass"/)
  assert.match(result,/navigation-failed/)
  assert.match(result,/text-mismatch/)
  assert.match(result,/blocked-request/)
  assert.equal(writes,0)
  assert.equal(redirected,0)
})
