import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile,mkdir } from 'node:fs/promises'
import { passportAvailable,keeperName,createPassport } from '../game/haven/passport.js'

test('passports stay off public builds, IP hosts, files and ordinary dev rooms',()=>{
  for (const url of ['https://example.org/?localRooms','http://127.0.0.1:5173/?localRooms',
    'file:///D:/index.html?localRooms','http://localhost:5173/','http://localhost/?x=localRooms',
    'http://localhost.example.org/?localRooms']) assert.equal(passportAvailable(new URL(url)),false)
  for (const url of ['http://localhost:5173/?localRooms','http://localhost:9999/?other&localRooms#ABCDEF'])
    assert.equal(passportAvailable(new URL(url)),true)
  const disabled=createPassport()
  disabled.open()
  assert.equal(disabled.isOpen,false)
  assert.equal(disabled.account,null)
  assert.equal(disabled.character,null)
  disabled.dispose()
})

test('keeper labels normalize and count characters, filtering controls and hidden formatting',()=>{
  assert.equal(keeperName('  E\u0301lodie  '),'Élodie')
  assert.equal(keeperName('A'+ '🎵'.repeat(23)), 'A'+ '🎵'.repeat(23))
  assert.equal(keeperName('🎵'.repeat(25)), '')
  assert.equal(keeperName('🎵'.repeat(32),true),'🎵'.repeat(32))
  assert.equal(keeperName('🎵'.repeat(33),true),'')
  for (const bad of [undefined,null,false,{},[],25,' ','\u0300','<tag>','A\u0000B','A\u202eB','A\u200dB','A\ud800',
    'A\u2029B','A\u034fB','A\u2028B'])
    assert.equal(keeperName(bad),'')
})

// Opt into Chrome with HAVEN_BROWSER_PASSPORT=1. The isolated Worker is
// disposable, and Chromium gets a virtual authenticator on both tabs.
test('Chrome registers a virtual passkey, creates a keeper and signs in across tabs',
  {skip:process.env.HAVEN_BROWSER_PASSPORT!=='1',timeout:40000},async t=>{
  const {chromium}=await import('playwright')
  const {createAccountHost}=await import('../tools/haven/accountHost.js')
  const {build}=await import('esbuild')
  const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
  t.after(()=>browser.close())
  const context=await browser.newContext({viewport:{width:1180,height:730}})
  const files=await Promise.all(['ui.css','haven/haven.css','haven/passport.css'].map(f=>
    readFile(new URL('../game/'+f,import.meta.url),'utf8')))
  const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
    import * as THREE from 'three'
    import {createPassport} from './game/haven/passport.js'
    import * as spriteRaster from './game/haven/spriteRaster.js'
    import * as spriteKeeper from './game/haven/spriteKeeper.js'
    import * as citizenFigure from './game/haven/citizenFigure.js'
    import * as citizenPortrait from './game/haven/citizenPortrait.js'
    import * as citizenProps from './game/haven/citizenProps.js'
    import * as headAtlas from './game/haven/headAtlas.js'
    import heads from './game/haven/heads.json'
    const modules={}
    for(const [key,value] of Object.entries({spriteRaster,spriteKeeper,citizenFigure,citizenPortrait,citizenProps,headAtlas}))
      modules['haven/'+key+'.js']=value
    const root=document.querySelector('.rh-root')
    window.changes=[]
    const inactive=createPassport({localRooms:false},root)
    inactive.open()
    if (inactive.isOpen || root.querySelector('dialog')) throw Error('static build showed a passport')
    inactive.dispose()
    window.passport=createPassport({THREE,modules,localRooms:true,sources:{
      'haven/heads.json':JSON.stringify(heads),'haven/passport.css':${JSON.stringify(files[2])}}},
      root,{changed:(a,c)=>window.changes.push([a,c])})
    document.querySelector('button').onclick=passport.open
  `},bundle:true,write:false,format:'iife'})
  const html=`<!doctype html><style>${files[0]}${files[1]} body{background:#445c65;font-family:Arial}</style>
    <div class="rh-root"><button>Keeper</button></div><script src="/test.js"></script>`
  const pageErrors=[],calls=[]
  let refuse=false,offline=false
  let worker
  const server=createServer(async(req,res)=>{
    try {
      const send=(type,body,status=200)=>{
        res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'})
        res.end(body)
      }
      const {pathname}=new URL(req.url,expectedOrigin)
      if (pathname==='/') return send('text/html',html)
      if (pathname==='/test.js') return send('text/javascript',bundle.outputFiles[0].text)
      if (pathname==='/favicon.ico') return send('image/x-icon','',204)
      const path=pathname.slice('/haven/'.length)
      assert.ok(pathname.startsWith('/haven/'))
      assert.equal(req.method,'POST')
      assert.equal(req.headers.origin,expectedOrigin)
      assert.equal(req.headers['content-type'],'application/json')
      const body=await new Response(req).text()
      calls.push([path,JSON.parse(body).all])
      if (offline) return send('application/json','{"error":"unavailable"}',503)
      if (refuse && path==='account/login/options') return send('application/json','{"error":"rate_limited"}',429)
      const response=await worker.fetch(new Request(expectedOrigin+pathname,{
        method:'POST',headers:req.headers,body
      }))
      res.setHeader('Set-Cookie',response.headers.getSetCookie())
      send('application/json',Buffer.from(await response.arrayBuffer()),response.status)
    } catch(e) {
      pageErrors.push(e.message)
      res.writeHead(500)
      res.end()
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();server.closeAllConnections()})
  const port=server.address().port
  const expectedOrigin='http://localhost:'+port
  worker=await createAccountHost(port,{persist:false})
  t.after(()=>worker.dispose())
  await context.route('**/*',route=>new URL(route.request().url()).origin===expectedOrigin?
    route.continue():route.abort())
  const shot=async (page,id)=>{
    if (process.env.HAVEN_PASSPORT_SHOTS!=='1') return
    const dir='output/playwright/haven/passport'
    await mkdir(dir,{recursive:true})
    await page.screenshot({path:dir+'/'+id+'.png'})
  }
  const open=async()=>{
    const page=await context.newPage()
    page.on('pageerror',e=>pageErrors.push(e.message))
    page.setDefaultTimeout(5000)
    const cdp=await context.newCDPSession(page)
    await cdp.send('WebAuthn.enable')
    await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',
      hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}})
    await page.goto(expectedOrigin+'/?localRooms')
    await page.waitForFunction(()=>window.changes?.length>0)
    assert.deepEqual(pageErrors,[])
    return page
  }
  const peer=await open()
  const page=await open()
  await page.getByRole('button',{name:'Keeper',exact:true}).click()
  await page.waitForSelector('#rh-register')
  await shot(page,'guest')
  await page.evaluate(()=>passport.pad([],[],1))
  assert.equal(await page.evaluate(()=>document.activeElement.id),'rh-register')
  await page.evaluate(()=>passport.pad([true],[],0))
  await page.waitForSelector('#rh-account-name')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#rh-register')
  await page.click('#rh-register')
  await page.fill('#rh-account-name','E\u0301lodie')
  await shot(page,'account')
  await page.click('#rh-enroll')
  await page.waitForSelector('#rh-keeper-name')
  assert.equal(await page.evaluate(()=>passport.account.displayName),'Élodie')
  assert.equal(await page.inputValue('#rh-keeper-name'),'Élodie')
  const sessionCookies=async()=> (await context.cookies(expectedOrigin+'/haven/account/session')).filter(c=>c.name==='havenSession')
  assert.deepEqual((await sessionCookies()).map(c=>[c.httpOnly,c.secure,c.sameSite]),[[true,true,'Strict']])
  await page.fill('#rh-keeper-name','<tag>')
  await page.click('#rh-create-keeper')
  assert.match(await page.locator('.rp-status').textContent(),/angle brackets/)
  assert.ok(!calls.some(([path])=>path==='character/create'))
  await page.fill('#rh-keeper-name','  Lark  ')
  await shot(page,'name')
  await page.click('#rh-create-keeper')
  await page.waitForSelector('[data-rp=keeper]')
  const keeper=await page.evaluate(()=>passport.character)
  assert.equal(keeper.name,'Lark')
  await peer.waitForFunction(()=>passport.character?.name==='Lark')
  await shot(page,'keeper')
  await page.setViewportSize({width:345,height:580})
  await shot(page,'narrow')
  assert.ok(await page.evaluate(()=>{
    const d=document.querySelector('dialog')
    return d.scrollWidth<=d.clientWidth+1
  }))
  await page.check('#rh-signout-all')
  await page.click('#rh-signout')
  await page.waitForSelector('#rh-signin')
  assert.ok(calls.some(([path,all])=>path==='account/signout'&&all===true))
  assert.equal((await sessionCookies()).length,0)
  await peer.waitForFunction(()=>passport.account===null&&passport.character===null)
  // Cancel while awaiting the WebAuthn server's options. A cancellation
  // cannot proceed to credential creation or submit a verification packet.
  let release,blocked
  const held=new Promise(resolve=>{release=resolve})
  const started=new Promise(resolve=>{blocked=resolve})
  await page.route('**/haven/account/login/options',async route=>{
    blocked()
    await held
    await route.abort().catch(()=>{})
  },{times:1})
  await page.click('#rh-signin')
  await started
  await page.keyboard.press('Escape')
  await page.waitForSelector('.rh-passport',{state:'hidden'})
  release()
  await page.evaluate(()=>passport.open())
  await page.waitForSelector('#rh-signin:enabled')
  assert.equal(calls.filter(([p])=>p==='account/login/verify').length,0)
  refuse=true
  await page.click('#rh-signin')
  await page.getByText(/Too many requests/).waitFor()
  refuse=false
  await page.click('#rh-signin')
  await page.waitForSelector('[data-rp=keeper]')
  await peer.waitForFunction(()=>passport.character?.name==='Lark')
  assert.deepEqual(await page.evaluate(()=>passport.character),keeper)
  assert.ok(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length&&!document.cookie))
  await page.reload()
  await page.waitForFunction(()=>passport.character?.name==='Lark')
  const queries=calls.filter(([path])=>path==='account/session').length
  await page.evaluate(()=>Promise.all([passport.refresh(),passport.refresh(),passport.refresh()]))
  assert.equal(calls.filter(([path])=>path==='account/session').length-queries,2)
  await page.evaluate(()=>passport.open())
  await page.keyboard.press('Escape')
  await page.waitForSelector('.rh-passport',{state:'hidden'})
  offline=true
  await page.evaluate(()=>passport.refresh())
  await page.evaluate(()=>passport.open())
  await page.waitForSelector('#rh-passport-retry')
  offline=false
  await page.click('#rh-passport-retry')
  await page.waitForSelector('[data-rp=keeper]')
  // A long name in a narrow box must wrap without breaking navigation.
  assert.equal(await page.evaluate(()=>{
    const title=document.querySelector('.rp-keeper h3 bdi')
    title.textContent='W'.repeat(24)
    const d=document.querySelector('dialog')
    return d.scrollWidth<=d.clientWidth+1
  }),true)
  await page.evaluate(()=>passport.dispose())
  assert.equal(await page.locator('.rh-passport').count(),0)
  // The other tab can end the session, and a browser without passkey
  // support can still play as a guest without a credential prompt.
  await peer.getByRole('button',{name:'Keeper',exact:true}).click()
  await peer.waitForSelector('#rh-signout')
  await peer.click('#rh-signout')
  await peer.waitForSelector('#rh-signin')
  await peer.addInitScript(()=>Object.defineProperty(window,'PublicKeyCredential',{value:undefined}))
  await peer.reload()
  await peer.waitForFunction(()=>window.changes.length>0)
  await peer.evaluate(()=>passport.open())
  assert.ok(await peer.locator('#rh-signin').isDisabled())
  assert.ok(await peer.locator('#rh-register').isDisabled())
  await peer.click('.rp-leave')
  assert.equal(await peer.evaluate(()=>passport.isOpen),false)
  assert.deepEqual(pageErrors,[])
})
