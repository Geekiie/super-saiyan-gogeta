import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createSceneryClock} from '../game/haven/dunlinKit.js'

test('The ambient clock eases without catch-up across frame rates and sudden reversals',()=>{
  for(const hz of [30,60,144,240]){
    const clock=createSceneryClock()
    const second=backgroundFx=>{
      let elapsed=0
      for(let i=0;i<hz;i++){
        const dt=clock.step(1/hz,{backgroundFx})
        assert.ok(dt>=0&&dt<=1/hz+1e-12)
        elapsed+=dt
      }
      return elapsed
    }
    assert.ok(Math.abs(second()-1)<1e-10)
    assert.ok(Math.abs(second(0)-.16)<1e-10)
    assert.equal(second(0),0)
    assert.ok(Math.abs(second(.5)-.42)<1e-10)
    assert.ok(Math.abs(second(.5)-.5)<1e-10)
    assert.ok(Math.abs(second(1)-.92)<1e-10)
    clock.step(.1,{backgroundFx:0})
    const rate=clock.activity
    assert.ok(rate<1&&rate>0)
    clock.step(0,{backgroundFx:1})
    assert.equal(clock.activity,rate)
    assert.equal(clock.step(35,{reduceMotion:true}),0)
    assert.equal(clock.step(-1,{}),0)
    assert.ok(clock.step(35,{})<=.1)
    second(-1)
    assert.equal(clock.activity,0)
    second(5)
    assert.equal(clock.activity,1)
  }
})

// Set HAVEN_BROWSER_BACKGROUND=1 for the optional WebGL proof. It runs the
// real combat cameras and shader passes with no rooms, saves or internet.
test('Scenery stills in combat, resumes in place and follows the shared day, tide and gate',
  {skip:process.env.HAVEN_BROWSER_BACKGROUND!=='1'},async t=>{
    const {mkdir,readdir}=await import('node:fs/promises')
    const {chromium}=await import('playwright')
    const dir='output/playwright/haven/background'
    await mkdir(dir,{recursive:true})
    const names=(await readdir('game/haven')).filter(n=>/^(drum|dunlin|latch|fieldCamera|resonator)\w*\.js$/.test(n))
    const files=new Set(['node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',
      ...names.map(name=>'game/haven/'+name)])
    const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
    t.after(()=>browser.close())
    const errors=[]
    for(const id of ['dunlin','latch','drum']){
      const page=await browser.newPage({viewport:{width:960,height:540}})
      page.on('pageerror',err=>errors.push(err.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.route('**/*',route=>{
        const name=new URL(route.request().url()).pathname.slice(1)
        if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0;overflow:hidden}</style>'})
        if(!files.has(name))return route.abort()
        return route.fulfill({contentType:'text/javascript',path:name})
      })
      await page.goto('http://127.0.0.1/')
      await page.evaluate(async({id,names})=>{
        const THREE=await import('/node_modules/three/build/three.module.js')
        const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:true})
        renderer.setSize(innerWidth,innerHeight)
        renderer.shadowMap.enabled=true
        renderer.shadowMap.type=THREE.PCFShadowMap
        document.body.appendChild(renderer.domElement)
        const modules={}
        for(const name of names)modules['haven/'+name]=await import('/game/haven/'+name)
        const ctx={THREE,modules,renderer},method={dunlin:'createDunlin',latch:'createLatch',drum:'createDrum'}[id]
        const stage=modules['haven/'+id+'.js'][method](ctx)
        const {frameCamera,sites}=modules['haven/fieldCamera.js'],site=sites[id]
        const {scene,camera}=stage
        const source=scene.getObjectByName({dunlin:'Reedwake sky',latch:'The salt road · sky and tidal terraces',
          drum:'Gatesend wheel'}[id])
        const motion=()=>id==='drum'?-source.rotation.z/.46:
          source.material.uniforms[id==='dunlin'?'clock':'time'].value
        let mirrorPasses=0
        const render=renderer.render.bind(renderer)
        renderer.render=(scene,camera)=>{if(renderer.getRenderTarget())mirrorPasses++;render(scene,camera)}
        const gl=renderer.getContext()
        let t=0
        window.frame=(backgroundFx,extra={})=>{
          const v={phase:'playing',...site.home,daylight:.84,rain:.43,tide:.22,backgroundFx,...extra}
          Object.assign(v,frameCamera(v,2,t,site.origin))
          t+=.1
          stage.update(.1,t,v)
          if(renderer.getRenderTarget())throw Error('Unrestored reflection target')
          render(scene,camera)
        }
        window.sample=()=>{
          const pixels=new Uint8Array(innerWidth*innerHeight*4)
          gl.readPixels(0,0,innerWidth,innerHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          let delta=0
          if(window.prior)for(let i=0;i<pixels.length;i+=4)
            if(Math.abs(pixels[i]-prior[i])+Math.abs(pixels[i+1]-prior[i+1])+Math.abs(pixels[i+2]-prior[i+2])>4)delta++
          window.prior=pixels
          return {delta,t:motion(),mirrorPasses,draws:renderer.info.render.calls,
            tide:scene.getObjectByName('The sea below Latch')?.position.y,
            gate:scene.getObjectByName('Sun shutter')?.position.x}
        }
        window.done=()=>{stage.dispose();renderer.dispose()}
      },{id,names})
      const run=(frames,value,extra)=>page.evaluate(({frames,value,extra})=>{
        for(let i=0;i<frames;i++)frame(value,extra)
        return sample()
      },{frames,value,extra})
      const moving=await run(4,1)
      await page.screenshot({path:dir+'/'+id+'-live.png'})
      const held=await run(7,0),steady=await run(5,0)
      await page.screenshot({path:dir+'/'+id+'-quiet.png'})
      assert.deepEqual(errors,[])
      assert.ok(Math.abs(held.t-moving.t-.16)<1e-9,id)
      assert.equal(steady.t,held.t,id)
      assert.ok(steady.delta<20,id+' frozen drift '+steady.delta)
      assert.ok(steady.draws<=moving.draws,id)
      if(id!=='dunlin')assert.ok(steady.mirrorPasses>held.mirrorPasses,id)
      const event=id==='drum'?{coda:{age:6,win:true,fullCombo:true}}:{daylight:.15,tide:.91}
      const changed=await run(10,0,event)
      assert.equal(changed.t,held.t)
      assert.ok(changed.delta>200,id+' event')
      if(id==='latch')assert.ok(changed.tide>steady.tide+.4)
      if(id==='drum'){
        assert.ok(Math.abs(changed.gate-steady.gate)>3)
        await page.screenshot({path:dir+'/drum-reveal.png'})
      }
      const paused=await run(2,1,{...event,reduceMotion:true})
      assert.equal(paused.t,held.t)
      const walking=await run(6,1,event)
      assert.ok(walking.t-held.t<.601&&walking.t-held.t>.45,id)
      const normal=await run(5,1,event)
      assert.ok(normal.delta>100,id+' resumed '+normal.delta)
      const drifting=await run(8,.25,event)
      const quarter=await run(6,.25,event)
      assert.ok(Math.abs(quarter.t-drifting.t-.15)<1e-9,id+' quarter speed')
      assert.ok(quarter.delta>100,id+' drifting '+quarter.delta)
      t.diagnostic(id+' changed pixels, still '+steady.delta+', moving '+normal.delta+
        ', draws '+moving.draws+' → '+steady.draws)
      await page.evaluate(()=>done())
      await page.close()
    }
    assert.deepEqual(errors,[])
  })
