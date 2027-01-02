// Render isolated fields with controlled timestamps. --before REV compares
// an older revision of the field with the same DOM, chart and palette.
import { execFileSync } from 'node:child_process'
import { readFile,mkdir,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { defaults } from '../../game/haven/settings.js'

const before=process.argv.indexOf('--before')
const revision=before===-1?'current':process.argv[before+1]
if(!/^(?:current|[a-f0-9]{7,40})$/.test(revision))throw Error('Use --before with a revision hash')
const dir='output/playwright/haven/notes/'+revision
await mkdir(dir,{recursive:true})
const source=revision==='current'?await readFile('game/haven/highway.js','utf8'):
  execFileSync('git',['show',revision+':game/haven/highway.js'],{encoding:'utf8'})
const browser=await chromium.launch({channel:process.env.HAVEN_BROWSER||'chrome'})
const cases=[
  ['dawn',1440,900,4],['duet',1056,660,7],['circle',1152,720,6,{noteShape:'circle'}],
  ['small',860,485,7,{laneWidth:.7,noteSize:.6,reduceFlashes:true,colorblind:true}],
  ['stave',1280,720,5,{noteShape:'bar',colorblind:true,reduceMotion:true}],
  ['same',960,540,7,{noteShape:'gem',offenseColor:'#c275ee',defenseColor:'#c275ee'}],
  ['dim',1372,912,4,{offenseColor:'#140943',defenseColor:'#512000'}],
  ['bright',1660,960,7,{offenseColor:'#f4ffc3',defenseColor:'#fffea0'}],
  ['wide',2560,1080,4],['hidpi',980,720,7,{},2],['fraction',1079,731,7,{},1.25],
  ['portrait',414,800,7,{},2],['preview',240,435,7,{},1,true],
  ['mini',320,568,7,{noteShape:'circle',laneWidth:.7,noteSize:.6}],
  ['miniGem',375,667,7,{laneWidth:.7,noteSize:.6}],['desk',1280,720,4],
  ['laptop',1366,768,4],['dusk',1920,1080,4],
  ['slow',1440,900,4,{approach:2220}],['quick',1440,900,4,{approach:800}]
]
try {
  const measurements=[]
  for(const [id,width,height,keys,overrides={},dpr=1,preview=false] of cases) {
    const settings={...defaults(),...overrides}
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr})
    await p.setContent('<style>*{margin:0}body{height:100vh;background:#4b4b5e}</style>')
    const report=await p.evaluate(async ({source,settings,keys,preview})=>{
      const {createHighway,noteSprite}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})))
      const highway=createHighway({preview},document.body)
      const samples=[91,330,600,930,1350,1560,1750,1915]
      const notes=samples.map((time,i)=>({time,lane:[1,2,3,0,2,1,0,3][i],defense:i%2===1,...(i===3&&{end:1445})}))
      if(keys>4)notes.push({time:91,lane:keys-1,defense:true},{time:425,lane:keys-2},{time:1040,lane:keys-1,end:1770})
      notes.sort((a,b)=>a.time-b.time)
      const chart={keys,notes,tempoMap:[{time:0,beatLength:500,meter:4}]}
      const view={phase:'playing',settings,chart,keys:settings.bindings[keys],pressed:new Set()}
      const canvas=document.querySelector('canvas')
      const g=canvas.getContext('2d')
      const draw=g.drawImage.bind(g),marks=[]
      let checked=0
      g.drawImage=(image,x,y,w,h,...rest)=>{
        draw(image,x,y,w,h,...rest)
        if(image.width===canvas.width&&image.height===canvas.height)return
        const transform=g.getTransform()
        const cy=transform.d*(y+(h??image.height)/2)+transform.f
        if (cy<51*Math.min(canvas.width/330,canvas.height/((preview?1:.92)*780))) return
        if (noteSprite) {
          const left=transform.a*x+transform.e,top=transform.d*y+transform.f
          if (g.imageSmoothingEnabled || [left,top].some(n=>Math.abs(n-Math.round(n))>.0001))
            throw Error('Unsnapped note sprite')
          if (!marks.length && cy>canvas.height*.2) {
            const source=image.getContext('2d').getImageData(0,0,image.width,image.height).data
            const drawn=g.getImageData(Math.round(left),Math.round(top),image.width,image.height).data
            for (let i=0;i<source.length;i+=4) {
              if (!source[i+3]) continue
              if (source[i+3]!==255 || source[i]!==drawn[i] || source[i+1]!==drawn[i+1] || source[i+2]!==drawn[i+2])
                throw Error('Sprite pixel was blended')
              checked++
            }
          }
        }
        marks.push({x:transform.a*(x+(w??image.width)/2)+transform.e,
          y:cy,w:(w??image.width)*transform.a,h:(h??image.height)*transform.d})
      }
      const lineHeight=(Math.round(innerHeight*.8)-(preview?0:Math.round(innerHeight*.08)))
      const positions=[]
      const target={keys,notes:[{time:1000,lane:1}]}
      const approach=settings.approach
      for(const time of [1000-1.15*approach,1000-.89*approach,1000-.42*approach,999,1000,1001]) {
        marks.length=0
        highway.draw({...view,chart:target,time})
        const item=marks.at(-1)
        positions.push({time,y:item?item.y*canvas.clientHeight/canvas.height:null})
      }
      // The head disappears while held, but its jewel returns on retry.
      const held={keys,notes:[{time:1000,end:1800,lane:1,defense:true}]}
      marks.length=0
      highway.draw({...view,chart:held,time:1100,judge:{status:()=> 'held'}})
      if(marks.length)throw Error('Held head duplicated')
      highway.draw({...view,chart:held,time:1000})
      if(marks.length!==1)throw Error('Retry head missing')
      // A perfect strike should never flash the hit line in reduced mode.
      const quiet={...view,time:1800,chart:{keys,notes:[]},
        settings:{...settings,reduceFlashes:true}}
      const line=()=>g.getImageData(0,Math.round(lineHeight*canvas.height/canvas.clientHeight),
        canvas.width,1).data
      highway.draw(quiet)
      const original=line()
      highway.hit({lane:1,time:1800,grade:'perfect',delta:0,defense:false})
      highway.draw(quiet)
      const muted=line()
      if(original.some((c,i)=>muted[i]!==c))throw Error('Flash while reduced')
      highway.draw({...quiet,settings:{...settings,reduceFlashes:false}})
      const lit=line()
      if(original.every((c,i)=>lit[i]===c))throw Error('Missing hit cue')
      marks.length=0
      highway.draw({...view,time:0})
      window.attack=()=>{
        const hit={...view,time:1050,pressed:new Set([0]),judge:{stats:{combo:173},status:i=>notes[i].time===930?'held':notes[i].time<1050?'hit':'pending'}}
        highway.draw({...hit,time:980})
        highway.hit({lane:0,time:980,grade:'perfect',delta:-3,defense:true,phase:'head'})
        highway.draw({...hit,time:980})
        highway.draw(hit)
      }
      window.release=()=>{highway.dispose();return !document.querySelector('canvas')}
      const rect=canvas.getBoundingClientRect()
      const visible=notes.filter(({time})=>time<=approach).length
      return {positions,lineHeight,w:rect.width,h:rect.height,left:rect.left,top:rect.top,count:marks.length,visible,
        width:marks[0]?.w,height:marks[0]?.h,checked}
    },{source,settings,keys,preview})
    assert.equal(report.w,Math.round(width*(preview?.8:.35)*settings.laneWidth))
    assert.equal(report.left,Math.round((width*(preview?1:.44)-report.w)*settings.highwayPosition))
    assert.equal(report.top,Math.round(height*(preview?0:.08)))
    assert.equal(report.count,report.visible)
    if(revision==='current')assert.ok(report.checked>0)
    const [hidden,early,mid,beforeHit,onLine,afterHit]=report.positions.map(a=>a.y)
    assert.equal(hidden,null)
    assert.ok(early!=null && early<mid && mid<beforeHit && beforeHit<=onLine && onLine<=afterHit)
    const top=51*Math.min(report.w/330,height/780)
    for(const {time,y} of report.positions.slice(1)) {
      const target=report.lineHeight-(1000-time)*(report.lineHeight-top)/settings.approach
      assert.ok(Math.abs(y-target)<=.51,`${id} time ${time} expected ${target}, got ${y}`)
    }
    await p.locator('canvas').screenshot({path:dir+'/'+id+'.png'})
    if(['dawn','duet','small','preview'].includes(id)){
      await p.evaluate(()=>window.attack())
      await p.locator('canvas').screenshot({path:dir+'/'+id+'-hit.png'})
    }
    assert.ok(await p.evaluate(()=>window.release()))
    measurements.push({id,...report})
    await p.close()
  }
  await writeFile(dir+'/measurements.json',JSON.stringify(measurements,null,2))
  console.table(measurements.map(({id,w,left,width,height,count})=>({id,w,left,width,height,count})))
} finally {await browser.close()}
