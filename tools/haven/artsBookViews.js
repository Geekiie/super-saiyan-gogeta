// Run directly with Node. A standalone mount exercises the real key
// allocator and book. All keeper and network replies here are fixtures.
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

const target='output/playwright/haven/arts-book'
await mkdir(target,{recursive:true})
const src=async name=>readFile('game/'+name,'utf8')
const sources={}
for(const name of ['artsBook.js','relics.js','artsBook.css','arts.js','settings.js'])sources['haven/'+name]=await src('haven/'+name)
const font=(await readFile('node_modules/@fontsource/barlow/files/barlow-latin-600-normal.woff2')).toString('base64')
const css='@font-face{font-family:Barlow;font-weight:600;src:url(data:font/woff2;base64,'+font+')}'+
  await src('ui.css')+await src('haven/haven.css')
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  page.setDefaultTimeout(2200)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent('<style>body{margin:0;background:#133341}'+css+'</style><div class="rh-root"></div>')
  await page.evaluate(async sources=>{
    const modules={}
    for(const [key,text] of Object.entries(sources))if(key.endsWith('.js')){
      const url=URL.createObjectURL(new Blob([text],{type:'text/javascript'}))
      modules[key]=await import(url)
      URL.revokeObjectURL(url)
    }
    const settings=modules['haven/settings.js']
    const controls=modules['haven/arts.js'].bindArts(settings.defaults(),settings,()=>{})
    window.commands=controls
    window.saved=[]
    window.sheet=modules['haven/artsBook.js'].createArtsBook({modules,sources},document.querySelector('.rh-root'),{
      ...controls,save:async value=>{
        if(window.fail)throw Error('Connection lost. Try again.')
        window.saved.push(value)
      }
    })
    window.pad=i=>{
      const buttons=Array(16).fill(false)
      buttons[i]=true
      window.sheet.pad(buttons,[],i===12?-1:i===13?1:0)
    }
  },sources)
  const open=(data={})=>page.evaluate(data=>{
    window.sheet.close()
    window.sheet.open({points:3,mask:9,name:'Tern',editable:true,
      bindingsHelp:'Hold the first key and tap an art. If Space plays a note, use Shift instead.',...data})
  },data)
  const shot=id=>page.screenshot({path:target+'/'+id+'.png'})
  const key=k=>page.keyboard.press(k)
  const state=()=>page.locator('[data-art][aria-pressed=true]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.art)))
  const size=async (width,height)=>{
    await page.setViewportSize({width,height})
    const rect=await page.locator('.rh-arts').evaluate(el=>{
      const r=el.getBoundingClientRect(),s=el.querySelector('.ka-scroll')
      return {width:r.width,height:r.height,over:s.scrollWidth-s.clientWidth,more:s.scrollHeight-s.clientHeight}
    })
    assert.ok(rect.width<=width&&rect.height<=height&&rect.over<2,JSON.stringify(rect))
    return rect
  }
  for(const [w,h] of [[1440,900],[1280,800],[960,540],[768,600],[720,1280],[560,950],[390,844],[320,640]]){
    await open()
    console.log(w,await size(w,h))
    await shot('book-'+w)
    await page.click('.ka-keys')
    await size(w,h)
    await shot('keys-'+w)
    await open({name:'W'.repeat(24),editable:false,points:0})
    await size(w,h)
  }
  await size(1280,800)
  await open({points:0})
  await key('Enter')
  assert.deepEqual(await state(),[])
  assert.equal(await page.isDisabled('#rh-arts-save'),true)
  await open({editable:false})
  await key('Enter')
  assert.deepEqual(await state(),[0,3])
  await page.click('.ka-keys')
  await page.click('[data-binding="1"]')
  await key('d')
  await key('x')
  assert.equal((await page.evaluate(()=>commands.keys()))[1],'KeyZ')
  await key('q')
  assert.equal((await page.evaluate(()=>commands.keys()))[1],'KeyQ')
  await page.click('[data-binding="0"]')
  await key('ShiftLeft')
  assert.equal((await page.evaluate(()=>commands.keys()))[0],'ShiftLeft')
  await page.click('.ka-reset')
  assert.deepEqual(await page.evaluate(()=>commands.keys()),['Space','KeyZ','KeyX','Period','Slash'])
  await open()
  await key('ArrowDown')
  await key('Enter')
  assert.deepEqual(await state(),[0,1,3])
  await key('ArrowDown')
  await key('Enter')
  assert.deepEqual(await state(),[0,1,3])
  await shot('full')
  await page.click('.ka-undo')
  assert.deepEqual(await state(),[0,3])
  await page.evaluate(()=>{pad(13);pad(0);window.fail=true;pad(2)})
  assert.match(await page.textContent('.ka-status'),/Connection lost/)
  await page.evaluate(()=>{window.fail=false;pad(2)})
  assert.deepEqual(await page.evaluate(()=>saved),[11])
  assert.equal(await page.evaluate(()=>sheet.isOpen),false)
  await open({mask:11})
  await page.evaluate(()=>{pad(3);pad(3)})
  await shot('pad')
  await page.evaluate(()=>{pad(1);sheet.dispose()})
  assert.equal(await page.locator('.rh-arts').count(),0)
  assert.deepEqual(errors,[])
  console.log('Keeper Arts book passed')
}finally{await browser.close()}
