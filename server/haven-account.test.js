import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { createAccountHost } from '../tools/haven/accountHost.js'

const api='/haven/account/'
const post=(url,path,body={},headers={})=>new Request(url+api+path,{
  method:'POST',headers:{Origin:url,'Content-Type':'application/json; charset=UTF-8',...headers},
  body:typeof body==='string'?body:JSON.stringify(body),
})

test('account API checks its own origin, site, method, bounded JSON and name before creating records',async t=>{
  const host=await createAccountHost(6081,{persist:false})
  t.after(()=>host.dispose())
  const url='http://localhost:6081'
  const cases=[
    [new Request(url+api+'session'),405,'method'],
    [post(url,'session',{}, {Origin:'null'}),403,'forbidden'],
    [post(url,'session',{}, {Origin:'http://localhost:8080'}),403,'forbidden'],
    [post(url,'session',{}, {'Sec-Fetch-Site':'same-site'}),403,'forbidden'],
    [post('http://127.0.0.1:6081','session'),403,'forbidden'],
    [post(url,'login/options?code=ignored'),404,'not_found'],
    [post(url,'signout',{all:1}),400,'invalid_request'],
    [post(url,'login/options',{}, {'Content-Type':'text/plain'}),400,'invalid_request'],
    [post(url,'login/options','{'),400,'invalid_request'],
    [post(url,'login/options',[]),400,'invalid_request'],
    [post(url,'login/options',{pad:'a'.repeat(16385)}),400,'invalid_request'],
    [post(url,'login/verify',{}),401,'ceremony_expired'],
    ...['\u202e','  ','a'.repeat(33),7,'\u0300','a\u0000b','\ud801'].map(
      displayName=>[post(url,'register/options',{displayName}),400,'invalid_name']),
  ]
  for (const [request,status,code] of cases) {
    const r=await host.fetch(request)
    assert.equal(r.status,status)
    assert.deepEqual(await r.json(),{error:code})
    assert.equal(r.headers.has('Set-Cookie'),false)
    assert.equal(r.headers.has('Access-Control-Allow-Origin'),false)
    assert.match(r.headers.get('Cache-Control'),/no-store/)
  }
  const guest=await host.fetch(post(url,'session',{accountId:'client-provided'}))
  assert.deepEqual(await guest.json(),{account:null})
})

test('discoverable passkeys require verification and a matching single-use browser transaction',async t=>{
  const host=await createAccountHost(6082,{persist:false})
  t.after(()=>host.dispose())
  const url='http://localhost:6082'
  const r=await host.fetch(post(url,'register/options',{displayName:'  Me\u0301li  '}))
  assert.equal(r.status,200)
  const {options}=await r.json()
  assert.equal(options.user.displayName,'Méli')
  assert.equal(options.rp.id,'localhost')
  assert.equal(options.authenticatorSelection.userVerification,'required')
  assert.equal(options.authenticatorSelection.residentKey,'required')
  assert.equal(options.attestation,'none')
  const flow=r.headers.getSetCookie()[0]
  assert.ok(/HttpOnly; Secure; SameSite=Strict; Max-Age=120/.test(flow))
  const headers={Cookie:flow.split(';')[0]}
  const submit=()=>host.fetch(post(url,'register/verify',{credential:{}},headers))
  const results=await Promise.all([submit(),submit()])
  const codes=await Promise.all(results.map(async r=>(await r.json()).error))
  assert.deepEqual(codes.sort(),['ceremony_expired','verification_failed'])
  const login=await host.fetch(post(url,'login/options'))
  const {options:auth}=await login.json()
  assert.equal(auth.allowCredentials,undefined)
  assert.equal(auth.userVerification,'required')
  assert.notEqual(options.challenge,auth.challenge)
  for (let i=0;i<28;i++) {
    const r=await host.fetch(post(url,'login/options'))
    assert.equal(r.status,200)
    await r.body.cancel()
  }
  const limited=await host.fetch(post(url,'register/options',{displayName:'Keeper'}))
  assert.equal(limited.status,429)
  assert.deepEqual(await limited.json(),{error:'rate_limited'})
})

// Opt into Chrome with HAVEN_BROWSER_ACCOUNTS=1. Only a virtual authenticator
// and a fresh isolated store are used. Never log credentials or session IDs.
const withBrowser=process.env.HAVEN_BROWSER_ACCOUNTS==='1' || process.env.HAVEN_BROWSER_RECORDS==='1'
test('Chrome passkey enrollment, restart, login, single-use assertions, revocation and storage expiry',
  {skip:!withBrowser,timeout:60000},async t=>{
    const {chromium}=await import('playwright')
    const persist=await mkdtemp(join(tmpdir(),'haven-passkey-'))
    let browser,host
    const server=createServer(async(req,res)=>{
      if (req.url==='/') {
        res.setHeader('Content-Type','text/html')
        return res.end('<title>Haven authentication integration</title>')
      }
      if (!req.url.startsWith('/haven/')) {res.writeHead(404);res.end();return}
      try {
        const request=new Request(origin+req.url,{
          method:req.method,headers:req.headers,body:req,duplex:'half',
        })
        const out=await host.fetch(request)
        const headers=Object.fromEntries(out.headers)
        delete headers['set-cookie']
        const cookies=out.headers.getSetCookie()
        if (cookies.length) headers['set-cookie']=cookies
        res.writeHead(out.status,headers)
        res.end(Buffer.from(await out.arrayBuffer()))
      } catch { res.writeHead(500);res.end() }
    })
    t.after(async()=>{
      await browser?.close()
      server.close()
      server.closeAllConnections()
      await host?.dispose()
      await rm(persist,{recursive:true,force:true,maxRetries:4})
    })
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const {port}=server.address()
    const origin='http://localhost:'+port
    host=await createAccountHost(port,{persist})
    browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
    async function newGuest() {
      const page=await browser.newPage()
      await page.route(/^https?:\/\/(?!localhost:)/,route=>route.abort())
      const devtools=await page.context().newCDPSession(page)
      await devtools.send('WebAuthn.enable')
      await devtools.send('WebAuthn.addVirtualAuthenticator',{options:{
        protocol:'ctap2',transport:'internal',hasResidentKey:true,
        hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true,
      }})
      await page.goto(origin)
      await page.evaluate(client)
      return page
    }
    function client() {
      window.call=async (path,body={})=>{
        const response=await fetch('/haven/'+path,{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
        })
        return {status:response.status,...await response.json()}
      }
      window.options=async kind=>{
        const {options}=await call('account/'+kind+'/options',{displayName:'Aster'})
        if (kind==='register') {
          const publicKey=PublicKeyCredential.parseCreationOptionsFromJSON(options)
          return (await navigator.credentials.create({publicKey})).toJSON()
        }
        const publicKey=PublicKeyCredential.parseRequestOptionsFromJSON(options)
        return (await navigator.credentials.get({publicKey})).toJSON()
      }
    }
    const page=await newGuest()
    const context=page.context()
    const request=(path,body)=>page.evaluate(([path,body])=>window.call(path,body),[path,body])
    const session=()=>request('account/session')
    const register=(tab=page)=>tab.evaluate(async()=>window.call('account/register/verify',{
      credential:await window.options('register'),accountId:'guest',displayName:'forged',
    }))
    const login=()=>page.evaluate(async()=>window.call('account/login/verify',{
      credential:await window.options('login'),
    }))
    const cookie=async()=>{
      const cookies=await context.cookies(origin+api)
      assert.equal(cookies.length,1)
      const c=cookies[0]
      assert.equal(c.name,'havenSession')
      assert.equal(c.httpOnly,true)
      assert.equal(c.secure,true)
      assert.equal(c.sameSite,'Strict')
      assert.equal(c.path,'/haven/')
      assert.equal((await context.cookies(origin+'/v1/new')).length,0)
      return c
    }
    const stale=async c=>{
      const out=await host.fetch(post(origin,'session',{}, {Cookie:c.name+'='+c.value}))
      return (await out.json()).account
    }

    const result=await register()
    assert.equal(result.status,200,result.error)
    assert.deepEqual(Object.keys(result).sort(),['account','expiresAt','status'])
    const account=result.account
    assert.match(account.id,/^[a-f0-9-]{36}$/)
    assert.equal(account.displayName,'Aster')
    assert.equal(await page.evaluate(()=>document.cookie),'')
    assert.ok(Math.abs(result.expiresAt-Date.now()-7*86400000)<10000)
    const first=await cookie()
    const duplicate=await host.fetch(post(origin,'session',{},{
      Cookie:[first,first].map(c=>c.name+'='+c.value).join('; '),
    }))
    assert.deepEqual(await duplicate.json(),{account:null})
    assert.equal((await request('account/login/options')).error,'already_signed_in')
    assert.deepEqual(await session(),result)

    const owner={accountId:account.id}
    const personal=await request('character/view',owner)
    assert.deepEqual(personal,{status:200,character:null})
    const invalid=await request('character/create',{...owner,name:'Rowan',skillPoints:42})
    assert.equal(invalid.error,'invalid_request')
    const created=await request('character/create',{...owner,name:'Rowan'})
    assert.equal(created.character?.name,'Rowan',created.error)
    assert.equal(created.character.skillPoints,0)
    const appearance=await request('character/look',{...owner,look:'301257'})
    assert.deepEqual(appearance,{status:200,character:{...created.character,revision:2,look:'301257'}})
    assert.equal((await request('character/view',{accountId:crypto.randomUUID()})).status,401)
    const other=await newGuest()
    const twin=await register(other)
    assert.equal(twin.status,200,twin.error)
    assert.equal(twin.account.displayName,account.displayName)
    assert.notEqual(twin.account.id,account.id)
    const own=await other.evaluate(id=>window.call('character/view',{accountId:id}),twin.account.id)
    assert.deepEqual(own,{status:200,character:null})
    const denied=await other.evaluate(owner=>window.call('character/view',owner),owner)
    assert.equal(denied.status,401)
    const change=await other.evaluate(owner=>window.call('character/look',{...owner,look:'111111'}),owner)
    assert.equal(change.status,401)
    await other.evaluate(()=>window.call('account/signout',{all:true}))
    await other.context().close()
    assert.deepEqual(await session(),result)
    await host.dispose()
    host=await createAccountHost(port,{persist})
    assert.deepEqual(await session(),result)
    assert.equal((await request('character/view',owner)).character.name,'Rowan')

    await request('account/signout')
    assert.equal((await session()).account,null)
    assert.equal(await stale(first),null)
    assert.equal((await request('character/view',owner)).status,401)
    assert.equal((await request('character/look',{...owner,look:'222222'})).status,401)
    const wrongOwner=await page.evaluate(async()=>{
      const credential=await window.options('login')
      credential.response.userHandle='incorrect'
      return window.call('account/login/verify',{credential})
    })
    assert.equal(wrongOwner.error,'verification_failed')
    const replaced=await page.evaluate(async()=>{
      const credential=await window.options('login')
      await window.call('account/login/options')
      return window.call('account/login/verify',{credential})
    })
    assert.equal(replaced.error,'verification_failed')
    assert.equal((await session()).account,null)
    const signed=await login()
    assert.equal(signed.status,200,signed.error)
    assert.deepEqual(signed.account,account)
    assert.deepEqual(await request('character/view',owner),appearance)
    const second=await cookie()
    assert.ok(first.value!==second.value)
    await context.clearCookies()
    const race=await page.evaluate(async()=>{
      const credential=await window.options('login')
      return Promise.all([0,1].map(()=>window.call('account/login/verify',{credential})))
    })
    assert.equal(race.filter(r=>r.status===200).length,1)
    assert.ok(race.some(r=>r.error==='ceremony_expired'||r.error==='already_signed_in'))
    const third=await cookie()
    assert.deepEqual(await stale(second),account)
    assert.deepEqual(await stale(third),account)
    await request('account/signout',{all:true})
    assert.equal(await stale(second),null)
    assert.equal(await stale(third),null)

    assert.equal((await login()).status,200)
    const latest=await cookie()
    await host.dispose()
    // Simulate time passing in this test's isolated SQLite files. The
    // browser's cookie is still fresh, so the server must reject it.
    const {DatabaseSync}=await import('node:sqlite')
    const folder=join(persist,'do','haven-identity-local-HavenAccount')
    let changed=0
    for (const name of await readdir(folder)) {
      if (!/^[a-f0-9]{64}\.sqlite$/.test(name)) continue
      const db=new DatabaseSync(join(folder,name))
      try {
        changed+=db.prepare('UPDATE sessions SET expiresAt=1').run().changes
      } finally { db.close() }
    }
    assert.equal(changed,1)
    host=await createAccountHost(port,{persist})
    assert.equal(await stale(latest),null)
    assert.equal((await session()).account,null)
    assert.deepEqual((await login()).account,account)
  })
