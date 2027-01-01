import {chart as prelude} from '/game/bellhart.js'
import {opening,encounters,campaignChart,validateChart} from '/game/catalog.js'
import {chartInfo} from '/game/timing.js'
import {trials,trialChart} from './trials.js'
import {loadLibrary} from '/game/library.js'
import {player,practice,bindings} from './player.js'
import {createRoll} from './roll.js'
import {atTime,clamp,describe,format,history,normalize,paint,recordingBytes,recordingFor,snap,span} from './model.js'

const scores=[...encounters,...trials]
const $=id=>document.getElementById(id)
const icons={
  undo:'M8 4 3 9 8 14 M3 9H14A6 6 0 1 1 14 21H7',
  redo:'M16 4 21 9 16 14M21 9H10A6 6 0 1 0 10 21H17',
  help:'M12 22A10 10 0 1 0 12 2 10 10 0 1 0 12 22M9 9A3 3 0 1 1 13 12Q12 12 12 14M12 17V17.1',
  open:'M3 19V5H10L12 8H21V11M3 19H20L23 11H6Z', down:'M12 3V15M7 10 12 15 17 10M4 16V21H20V16',
  attack:'M4 20 10 14M5 12 12 19M8 15 18 3 21 3 21 6 10 17M3 19 5 21',
  guard:'M12 2 21 6 20 14Q19 18 12 22Q5 18 4 14L3 6ZM8 11 11 14 16 9',
  grid:'M6 3V21M12 3V21M18 3V21M3 7H21M3 17H21',
  layers:'M12 3 22 8 12 13 2 8ZM2 12 12 17 22 12M2 16 12 21 22 16',
  plus:'M12 5V19M5 12H19',minus:'M5 12H19',fit:'M3 5V19M21 5V19M6 12H18M9 9 6 12 9 15M15 9 18 12 15 15',
  back:'M5 4V20M19 5 9 12 19 19Z',play:'M6 4 20 12 6 20Z',pause:'M7 5H10V19H7ZM14 5H17V19H14Z',
  loop:'M4 10V8Q4 5 7 5H19L16 2M19 5 16 8M20 14V16Q20 19 17 19H5L8 22M5 19 8 16',
  tempo:'M4 21 9 3H15L20 21ZM10 15 18 5M7 17H17',bell:'M4 17H20L18 14V10A6 6 0 0 0 6 10V14ZM10 20Q12 23 14 20M12 4V2',
  volume:'M3 9V15H7L13 20V4L7 9ZM16 9Q19 12 16 15M19 6Q24 12 19 18',
  test:'M2 12H6L9 4 13 20 16 9 18 12H22',close:'M6 6 18 18M6 18 18 6'
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>'
for(const element of document.querySelectorAll('[data-icon]')) element.innerHTML=icon(element.dataset.icon)

const audio=player(), test=practice($('practice'),audio)
const roll=createRoll($('lanes'),$('overview'))
let stack=history(prelude), buffer, source, quantum, strain=[]
let time=0, start=0, length=16300, range=span(prelude,0), loop=false
let selected=-1, guard=false, gesture, draft, phraseIndex=-1, currentTempo=-1, library=[]
let saved=stack.chart, lastMessage, songToken=0
const chart=()=>stack.chart
const division=()=>Number($('division').value)
const rate=()=>Number($('rate').value)
const activePhrase=()=>atTime(chart().phrases,time,'start')
const activeTempo=()=>atTime(chart().tempoMap,time)
const pressed=(id,yes)=>$(id).setAttribute('aria-pressed',String(yes))
const help='Click to add  ·  Drag to hold  ·  Right click to erase  ·  Wheel to pan'
function message(text=help,error=false) {
  $('message').textContent=text
  $('message').title=text
  $('message').classList.toggle('error',error)
  clearTimeout(lastMessage)
  if (text!==help) lastMessage=setTimeout(()=>message(),error?9000:4400)
}
function safe(action) {
  try {return action()}
  catch(error){message(error.message,true)}
}
function tab(name) {
  for(const btn of document.querySelectorAll('[data-tab]')) {
    const active=btn.dataset.tab===name
    btn.setAttribute('aria-pressed',String(active))
    $(btn.dataset.tab).hidden=!active
  }
  if (name==='score') revealPhrase()
}
for(const btn of document.querySelectorAll('[data-tab]')) btn.onclick=()=>tab(btn.dataset.tab)

function redraw() {
  if(!roll.layout && !$('lanes').width)return
  roll.redraw({chart:chart(),division:division(),keys:bindings[chart().keys],start,length,
    selected,layer:$('layer').value,strain})
  draw()
}
function revealPhrase() {
  const list=$('phrases'), row=list.children[phraseIndex]
  if (!row || $('score').hidden) return
  const view=list.getBoundingClientRect(), box=row.getBoundingClientRect()
  if (box.top<view.top) list.scrollTop+=Math.floor(box.top-view.top)
  else if (box.bottom>view.bottom) list.scrollTop+=Math.ceil(box.bottom-view.bottom)
}
function updatePhrase(index) {
  const p=chart().phrases[index]
  $('phrases').children[phraseIndex]?.classList.remove('current')
  $('phrases').children[index]?.classList.add('current')
  if (!$('phrase').contains(document.activeElement)) {
    $('phraseName').value=p.name
    $('voice').value=p.voice
    $('join').disabled=index===0
    $('phrase').dataset.index=index
  }
  phraseIndex=index
  revealPhrase()
}
function tempo(index) {
  const p=chart().tempoMap[index]
  $('tempos').value=index
  $('origin').value=p.time
  $('meter').value=p.meter
  $('bpm').value=p.bpm
  $('deleteTempo').disabled=chart().tempoMap.length===1
}
function draw() {
  roll.draw({chart:chart(),time,range,loop,draft})
  $('now').textContent=format(time)
  $('overview').setAttribute('aria-valuenow',Math.round(time))
  if (activePhrase()!==phraseIndex) updatePhrase(activePhrase())
  if (activeTempo()!==currentTempo) {
    currentTempo=activeTempo()
    const p=chart().tempoMap[currentTempo]
    $('speed').textContent=Number(p.bpm.toFixed(2))+' BPM  ·  '+p.meter+'/4'
    if (!$('tempo').contains(document.activeElement)) tempo(currentTempo)
  }
}
function viewport(next,window=length) {
  length=clamp(window,Math.min(1000,chart().duration),chart().duration)
  start=clamp(next,0,chart().duration-length)
  redraw()
}
function zoom(factor) {
  const anchor=time>=start && time<=start+length?time:start+length*.5
  viewport(anchor-(anchor-start)*factor,length*factor)
}
function follow() {
  if (time<start || time>start+length) viewport(time-length*.17)
  else draw()
}
function play() {
  if (!buffer) return
  if (time>=chart().duration || (loop && (time<range[0] || time>=range[1]))) time=loop?range[0]:0
  audio.play(buffer,time,loop?range[1]:chart().duration,{
    loop:loop?range:null,rate:rate(),notes:$('click').ariaPressed==='true'?chart().notes:null
  })
  $('play').firstElementChild.innerHTML=icon('pause')
  $('play').ariaLabel='Pause'
  follow()
}
function stop() {
  audio.stop()
  $('play').firstElementChild.innerHTML=icon('play')
  $('play').ariaLabel='Play'
}
function seek(next) {
  time=clamp(next,0,chart().duration)
  if (audio.running) play()
  else follow()
}
function bounds(a,b,enabled=loop) {
  if (enabled && b-a<100) return message('Choose a loop at least 100 ms long.',true)
  range=[a,b]
  loop=enabled
  pressed('loop',loop)
  $('start').textContent=format(a)
  $('end').textContent=format(b)
  if(audio.running)play()
  else draw()
}
function step(direction) {
  const p=chart().tempoMap[activeTempo()]
  const gap=division()?p.beatLength/division():10
  seek(snap(chart(),time+direction*gap*(division() ? .65 : 1),division()))
}
function selection(index,show=false) {
  selected=index
  const n=chart().notes[index]
  $('details').hidden=!n
  $('none').hidden=!!n
  $('position').textContent=n?'#'+(index+1):''
  if (!n) return
  $('head').value=n.time
  $('tail').value=n.end??''
  $('lane').max=chart().keys
  $('lane').value=n.lane+1
  $('kind').value=n.defense?'1':'0'
  $('instrument').value=n.layer??''
  $('instrument').placeholder=chart().phrases[atTime(chart().phrases,n.time,'start')].voice
  if (show) {tab('edit');$('edit').scrollTop=0}
}
function showPhrases() {
  $('phrases').replaceChildren()
  for (const [i,p] of chart().phrases.entries()) {
    const button=document.createElement('button')
    const title=document.createElement('span'), voice=document.createElement('em'), stamp=document.createElement('time')
    title.textContent=p.name
    voice.textContent=p.voice
    stamp.textContent=format(Math.round(p.start/1000)*1000,false)
    title.append(voice)
    button.className=p.defense?'guard':''
    button.title=format(p.start)+' · '+p.name+' · '+p.voice+' · '+p.count+' notes'
    button.append(document.createElement('b'),title,stamp)
    button.onclick=()=>{
      const [a,b]=span(chart(),i)
      time=a
      bounds(a,b,loop)
      viewport(a-length*.08)
    }
    $('phrases').append(button)
  }
}
function analysis(c) {
  const {counts,peaks,warnings,peak,holds,defense}=describe(c)
  strain=[]
  let metrics
  if (quantum && c.notes.length) {
    const report=quantum.analyze(c)
    metrics=report.metrics
    strain=metrics?.strain??[]
    for (const issue of [...report.errors,...report.warnings]) if (!warnings.includes(issue)) warnings.push(issue)
  }
  function jump(target,lane=null) {
    stop()
    time=target
    bounds(Math.max(0,time-1200),Math.min(c.duration,time+2600),false)
    if(lane!=null)selection(c.notes.findIndex(n=>n.lane===lane && (n.time===time || n.end===time)))
    viewport(time-1500,5500)
  }
  $('loads').replaceChildren()
  for (const [i,n] of counts.entries()) {
    const bar=document.createElement('button'),bg=document.createElement('b'),fill=document.createElement('i')
    const high=strain.reduce((best,s)=>s.lanes[i]>(best?.lanes[i]??0)?s:best,null)
    const target=high?.peakTimes?.[i]
    bar.disabled=target==null
    fill.style.height=100*n/Math.max(1,...counts)+'%'
    bar.title=n+' presses · Peak '+peaks[i]+' per second'
    if (target!=null) {
      bar.title+=' · Jump to highest strain at '+format(target)
      bar.onclick=()=>jump(target,i)
    }
    bg.append(fill)
    bar.append(String(n),bg,bindings[c.keys][i].replace('Key','').replace('Space','SP'))
    $('loads').append(bar)
  }
  $('peak').textContent='Peak '+peak+' inputs/s'
  $('peak').disabled=metrics?.peakNpsAt==null
  $('peak').onclick=()=>jump(metrics.peakNpsAt)
  $('metrics').textContent=c.notes.length+' notes  ·  '+holds+' holds  ·  '+defense+' guards'
  $('warnings').textContent=warnings.join(' ')
  $('integrity').classList.toggle('warning',warnings.length>0)
  $('integrity').textContent=warnings.length?warnings.length+' to review':'✓  Chart valid'
  $('integrity').title=warnings.join('\n')
}
function refresh(index=-1) {
  const c=chart()
  $('title').textContent=c.title+(saved===c?'':' *')
  $('title').title=$('title').textContent
  $('byline').textContent=[c.artist,c.difficulty,c.weapon,c.keys+'K','v'+c.version,
    c.seed===undefined?null:'Seed '+c.seed].filter(Boolean).join('   ·   ')
  $('duration').textContent=' / '+format(c.duration)
  $('overview').setAttribute('aria-valuemax',c.duration)
  $('undo').disabled=!stack.canUndo
  $('redo').disabled=!stack.canRedo
  $('play').disabled=!buffer
  $('test').disabled=!buffer || !c.notes.length
  $('export').disabled=!buffer
  $('name').value=c.title
  for (const id of ['artist','difficulty','keys','version']) $(id).value=c[id]??''
  $('tempos').replaceChildren(...c.tempoMap.map((p,i)=>new Option(format(p.time)+' · '+Number(p.bpm.toFixed(3))+' BPM',i)))
  const prev=$('layer').value, voices=new Set(c.phrases.map(p=>p.voice))
  for (const n of c.notes) if(n.layer) voices.add(n.layer)
  $('layer').replaceChildren(new Option('All voices',''),...Array.from(voices,v=>new Option(v,v)))
  $('voices').replaceChildren(...Array.from(voices,v=>new Option(v,v)))
  if (voices.has(prev)) $('layer').value=prev
  $('variant').hidden=!quantum || !source?.song.arranger
  $('next').disabled=$('variant').hidden
  $('source').textContent=source?.song.name??''
  $('reset').hidden=!source
  if (c.seed!==undefined && c.algorithmVersion) {
    $('seed').value=c.seed
    $('weapon').value=c.weapon
  }
  selection(index)
  showPhrases()
  analysis(c)
  phraseIndex=currentTempo=-1
  updatePhrase(activePhrase())
  tempo(activeTempo())
  redraw()
}
function change(fn,focus=null,generated=false) {
  stop()
  try {
    const c=stack.change(draft=>{
      // A hand edit can no longer be reconstructed from the generation seed.
      if (!generated && draft.algorithmVersion) {
        draft.sourceVariant={weapon:draft.weapon,seed:draft.seed,algorithmVersion:draft.algorithmVersion}
        delete draft.algorithmVersion
        delete draft.seed
        for (const p of draft.phrases) delete p.variant
      }
      fn(draft)
    })
    const index=focus?c.notes.findIndex(n=>n.lane===focus.lane && n.time===focus.time):-1
    refresh(index)
    message('Edit applied. Ctrl Z to undo.')
    return true
  } catch(error) {
    message(error.message,true)
    redraw()
    return false
  }
}
function erase(index) {
  if(index>=0) change(c=>c.notes.splice(index,1))
}
function add(notes) {
  if(notes.length) change(c=>c.notes.push(...notes),notes[0])
}
function brush() {return {tool:$('brush').value,division:division(),defense:guard,layer:$('layer').value}}
function mode(red) {
  guard=red
  pressed('attack',!red)
  pressed('guard',red)
}
$('attack').onclick=()=>mode(false)
$('guard').onclick=()=>mode(true)
$('out').onclick=()=>zoom(1.5)
$('in').onclick=()=>zoom(1/1.5)
$('fit').onclick=()=>viewport(0,chart().duration)
$('layer').onchange=$('division').onchange=redraw
$('play').onclick=()=>audio.running?stop():play()
$('loop').onclick=()=>bounds(...range,!loop)
$('setStart').onclick=()=>bounds(time,range[1],true)
$('setEnd').onclick=()=>bounds(range[0],time,true)
$('rewind').onclick=()=>seek(loop?range[0]:0)
$('rate').onchange=()=>{if(audio.running)play()}
$('volume').oninput=()=>audio.setVolume(Number($('volume').value)/100)
$('click').onclick=()=>{
  pressed('click',$('click').ariaPressed!=='true')
  if(audio.running)play()
}
$('undo').onclick=()=>{stop();stack.undo();refresh()}
$('redo').onclick=()=>{stop();stack.redo();refresh()}
$('gridEdit').onclick=()=>{tab('edit');$('tempo').scrollIntoView({block:'end'});$('bpm').focus()}
$('erase').onclick=()=>erase(selected)
$('note').onsubmit=e=>{
  e.preventDefault()
  if(selected<0) return
  const n={...chart().notes[selected],time:+$('head').value,lane:+$('lane').value-1,defense:$('kind').value==='1'}
  if ($('tail').value) n.end=+$('tail').value
  else delete n.end
  if ($('instrument').value.trim()) n.layer=$('instrument').value.trim()
  else delete n.layer
  change(c=>c.notes[selected]=n,n)
}
$('chart').onsubmit=e=>{
  e.preventDefault()
  change(c=>Object.assign(c,{title:$('name').value,artist:$('artist').value,difficulty:$('difficulty').value,
    keys:+$('keys').value,version:+$('version').value}))
}
$('phrase').onsubmit=e=>{
  e.preventDefault()
  change(c=>Object.assign(c.phrases[+$('phrase').dataset.index],{name:$('phraseName').value,voice:$('voice').value}))
}
$('split').onclick=()=>{
  time=Math.round(time)
  const i=activePhrase()
  if(change(c=>c.phrases.splice(i+1,0,{start:time,name:'New phrase',voice:c.phrases[i].voice})))
    bounds(...span(chart(),activePhrase()))
}
$('join').onclick=()=>{
  const i=+$('phrase').dataset.index
  if(i>0 && change(c=>c.phrases.splice(i,1))) bounds(...span(chart(),activePhrase()))
}
$('tempos').onchange=()=>tempo(+$('tempos').value)
$('tempo').onsubmit=e=>{
  e.preventDefault()
  const point={bpm:+$('bpm').value,meter:+$('meter').value,time:+$('origin').value}
  if(change(c=>{c.tempoMap[+$('tempos').value]=point;c.tempoMap.sort((a,b)=>a.time-b.time)}))
    tempo(atTime(chart().tempoMap,point.time))
}
$('addTempo').onclick=()=>{
  const t=time=Math.round(time)
  if(change(c=>{
    c.tempoMap.push({...c.tempoMap[activeTempo()],time:t})
    c.tempoMap.sort((a,b)=>a.time-b.time)
  })) tempo(atTime(chart().tempoMap,t))
}
$('deleteTempo').onclick=()=>change(c=>c.tempoMap.splice(+$('tempos').value,1))
$('variant').onsubmit=e=>{
  e.preventDefault()
  safe(()=>{
    const variant=quantum.arrange(source.original,{weapon:$('weapon').value,seed:+$('seed').value})
    validateChart(variant,source.song)
    change(c=>{
      for (const key of Object.keys(c)) delete c[key]
      Object.assign(c,variant)
    },null,true)
  })
}
$('next').onclick=()=>{
  $('seed').value=(+$('seed').value+1)>>>0
  $('variant').requestSubmit()
}
$('help').onclick=()=>$('shortcuts').showModal()
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('test').onclick=()=>safe(()=>{
  stop()
  test.start(chart(),buffer,loop?range:[time,chart().duration],rate())
})

function editorPoint(e) {
  const {time:project,top,laneH}=roll.layout
  const {x,y}=e.target.getBoundingClientRect(), px=e.clientX-x,py=e.clientY-y
  const lane=Math.floor((py-top)/laneH)
  return {px,py,lane:Math.min(chart().keys-1,lane),raw:clamp(project(px),0,chart().duration),
    when:snap(chart(),project(px),e.altKey?0:division()),index:roll.hit(px,py)}
}
const lanes=$('lanes')
lanes.oncontextmenu=e=>e.preventDefault()
lanes.onpointerdown=e=>{
  const p=editorPoint(e)
  if (e.button===2) return erase(p.index)
  if (e.button!==0 || p.px<roll.layout.left) return
  lanes.setPointerCapture(e.pointerId)
  gesture=p
  if (p.lane<0) return seek(Math.round(p.raw))
  stop()
  if(p.index>=0) {selection(p.index,true);redraw()}
  else {draft=paint(chart(),{...brush(),lane:p.lane,from:p.when});draw()}
}
lanes.onpointermove=e=>{
  const p=editorPoint(e)
  lanes.style.cursor=p.lane<0?'ew-resize':p.index>=0?'grab':'crosshair'
  if(!gesture) return
  const {lane,when,index,px,py}=gesture
  if(lane<0) return seek(Math.round(p.raw))
  if (p.lane<0) return
  if(index>=0) {
    if (Math.hypot(px-p.px,py-p.py)<4) return
    const n=chart().notes[index], at=p.when
    draft=[{...n,lane:p.lane,time:at,...(n.end?{end:at+n.end-n.time}:{})}]
  } else draft=paint(chart(),{...brush(),lane,from:when,to:p.when})
  draw()
}
lanes.onpointerup=()=>{
  if(!gesture) return
  const index=gesture.index, notes=draft
  gesture=draft=null
  if(!notes?.length) return
  if (index>=0) change(c=>c.notes[index]=notes[0],notes[0])
  else add(notes)
}
lanes.onpointercancel=()=>{gesture=draft=null;draw()}
lanes.onwheel=e=>{
  e.preventDefault()
  if(e.ctrlKey || e.metaKey) zoom(Math.sign(e.deltaY)>0?1.18:.85)
  else viewport(start+(e.deltaX+e.deltaY)*length/1000)
}
const overview=$('overview')
let anchor
const msAt=e=>clamp((e.clientX-overview.getBoundingClientRect().left)*chart().duration/overview.clientWidth,0,chart().duration)
overview.onpointerdown=e=>{
  if(e.button!==0)return
  overview.setPointerCapture(e.pointerId)
  anchor=msAt(e)
}
overview.onpointerup=e=>{
  if(anchor===undefined)return
  const b=msAt(e)
  if(Math.abs(b-anchor)>Math.max(100,5*chart().duration/overview.clientWidth)) {
    time=Math.min(anchor,b)
    bounds(time,Math.max(anchor,b),true)
    follow()
  } else {
    if(loop && (b<range[0]||b>=range[1]))bounds(...range,false)
    seek(b)
    viewport(b-length*.45)
  }
  anchor=undefined
}
overview.onpointercancel=()=>anchor=undefined
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]') || e.target.matches('input,select,textarea') || gesture) return
  const mod=e.ctrlKey||e.metaKey
  if (mod && !['KeyZ','KeyY','KeyS'].includes(e.code))return
  const actions={
    Space:'play',KeyA:'attack',KeyG:'guard',KeyL:'loop',BracketLeft:'setStart',BracketRight:'setEnd',
    Minus:'out',Equal:'in',Home:'rewind',Delete:'erase',KeyZ:mod?(e.shiftKey?'redo':'undo'):null,
    KeyY:mod?'redo':null,KeyS:mod?'export':null,Slash:'help'
  }
  if (actions[e.code]) {e.preventDefault();if(!e.repeat)$(actions[e.code]).click()}
  else if (e.code==='ArrowLeft'||e.code==='ArrowRight') {e.preventDefault();step(e.code==='ArrowRight'?1:-1)}
  else if (e.code==='PageUp' || e.code==='PageDown') {
    e.preventDefault()
    const next=$('phrases').children[activePhrase()+(e.code==='PageDown'?1:-1)]
    next?.click()
    if ($('phrases').contains(e.target)) next?.focus({preventScroll:true})
  }
  else if (/^Digit[1-7]$/.test(e.code) && !e.repeat) {
    const lane=Number(e.code.slice(-1))-1
    if(lane<chart().keys)add(paint(chart(),{...brush(),lane,from:snap(chart(),time,e.altKey?0:division())}))
  }
})
$('export').onclick=()=>{
  const c=chart()
  const blob=new Blob([JSON.stringify(c,null,2)+'\n'],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=c.id.replace(/[^\w-]/g,'-').slice(0,64)+'-'+(c.weapon||'score').replace(/[^\w-]/g,'-').slice(0,32)+'-'+c.keys+'k-v'+c.version+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  saved=c
  refresh(selected)
  message('Chart exported. Keep the audio with your local files.')
}
const discard=()=>saved===chart() || confirm('Discard unsaved changes to “'+chart().title+'”? Cancel to export your edits first.')
async function gameScore(song) {
  if (source?.song===song) return source
  const path=file=>file.replace(/^haven\//,'/game/')
  const shared=source?.song.sha256Ogg===song.sha256Ogg && source.recording
  const [module,response]=await Promise.all([import(path(song.chartModule)),shared?null:fetch(path(song.music))])
  if(response && !response.ok)throw new Error('The recording for '+song.name+' is unavailable.')
  const original=song.part?trialChart(song,module,chartInfo):
    campaignChart({[song.chartModule]:module,'haven/timing.js':{chartInfo}},song)
  const recording=shared || await audio.decode(await recordingBytes(song,await response.json()))
  if (Math.abs(song.duration-recording.duration*1000)>260)throw new Error('Incomplete recording for '+song.name+'.')
  return {song,original,recording}
}
function mount(input,recording,game) {
  if (Math.abs(input.duration-recording.duration*1000)>260)
    throw new Error('The recording length differs from this chart. Choose the matching song.')
  const next=history(input)
  stop()
  stack=next
  saved=chart()
  source=game
  buffer=recording
  gesture=draft=null
  anchor=undefined
  time=start=0
  length=Math.min(16300,chart().duration)
  mode(false)
  $('layer').value=''
  // A hand-edited variant has no live seed. Reopen with its source
  // parameters in the generator so the author can still audition it.
  const prior=chart().sourceVariant
  const known=game?.song.arranger && prior?.algorithmVersion===game.song.algorithmVersion &&
    Object.hasOwn(game.song.heads,prior.weapon) && Number.isInteger(prior.seed) &&
    prior.seed>=0 && prior.seed<=0xffffffff
  $('seed').value=known?prior.seed:0
  $('weapon').value=known?prior.weapon:game?.original.weapon??'longsword'
  roll.setAudio(buffer)
  phraseIndex=currentTempo=-1
  bounds(...span(chart(),0),false)
  tab('score')
  refresh()
  $('phrases').scrollTop=0
  for (const section of document.querySelectorAll('aside section')) section.scrollTop=0
  message()
}
$('reset').onclick=()=>{if(source && discard())mount(source.original,source.recording,source)}
const areas={drum:'Chain Drum',tavern:'Knotted Oar'}
const scoreRows=[]
for (const song of scores) {
  const button=document.createElement('button')
  const title=document.createElement('strong'),detail=document.createElement('span'),stamp=document.createElement('time')
  title.textContent=song.title
  const area=areas[song.zone]??song.zone[0].toUpperCase()+song.zone.slice(1)
  detail.textContent=song.name+' · '+area+' · '+song.keys+'K'
  stamp.textContent=format(song.duration,false)
  button.append(title,detail,stamp)
  button.dataset.song=song.id
  button.dataset.keys=song.keys
  button.onclick=()=>openScore({song})
  const terms=[song.id,song.title,song.name,song.zone,area,song.keys+'K'].join(' ').toLowerCase()
  scoreRows.push({button,song,terms})
  $('scores').append(button)
}
function findScores() {
  const words=$('findScore').value.trim().toLowerCase().split(/\s+/)
  let matches=0
  for (const {button,song,terms} of scoreRows) {
    button.hidden=!words.every(word=>terms.includes(word))
    button.setAttribute('aria-current',String(song===source?.song))
    if (!button.hidden) matches++
  }
  $('noScores').hidden=matches>0
  $('scores').scrollTop=0
}
$('findScore').oninput=findScores
$('findScore').onkeydown=e=>{
  if (e.key!=='Enter' || e.repeat || e.isComposing) return
  const rows=$('scores').querySelectorAll('button:not([hidden])')
  if (rows.length===1) rows[0].click()
}
function status(text,error=false) {
  $('report').textContent=text
  $('report').classList.toggle('error',error)
}
$('open').onclick=()=>{
  stop()
  library=[]
  $('choices').hidden=true
  $('load').disabled=true
  $('file').value=''
  $('findScore').value=''
  findScores()
  status('')
  $('files').showModal()
}
$('file').onchange=async()=>{
  const token=++songToken, files=Array.from($('file').files)
  const json=files.find(f=>/\.json$/i.test(f.name)), song=files.find(f=>/\.(mp3|wav|ogg|flac|opus|m4a)$/i.test(f.name))
  $('load').disabled=true
  $('choices').hidden=true
  status('Reading local files…')
  try {
    let results=[]
    if (json) {
      if (json.size>12*1024*1024) throw new Error('Choose a chart smaller than 12 MiB.')
      const c=normalize(JSON.parse(await json.text()))
      const bundled=!song && recordingFor(c,scores)
      if (!song && !bundled) throw new Error('Include the audio file alongside this chart.')
      if(song && song.size>48*1024*1024) throw new Error('Use a recording up to 48 MiB.')
      if(song)c.local=true
      results=[{chart:c,audio:song?await song.arrayBuffer():null,song:bundled}]
    } else if (song && files.length===1) {
      if(song.size>48*1024*1024) throw new Error('Use a recording up to 48 MiB.')
      results=[{chart:{id:'local-'+song.lastModified,title:song.name.replace(/\.[^.]+$/,''),artist:'',difficulty:'Draft',local:true,
        version:1,keys:4,notes:[],bpm:120},audio:await song.arrayBuffer(),useLength:true}]
    } else results=(await loadLibrary(files)).map(entry=>({...entry,useLength:true}))
    if(token!==songToken)return
    library=results
    $('choices').replaceChildren(...results.map((e,i)=>new Option([e.chart.title,e.chart.difficulty,e.chart.keys+'K'].filter(Boolean).join(' · '),i)))
    $('choices').hidden=false
    status('')
    $('load').disabled=false
  } catch(error){if(token===songToken)status(error.message,true)}
}
$('load').onclick=()=>openScore(library[+$('choices').value])
async function openScore(entry) {
  if(!discard())return
  const token=++songToken
  $('load').disabled=true
  status(entry.song?'Opening '+entry.song.title+'…':'Opening your score…')
  try {
    const game=entry.song?await gameScore(entry.song):undefined
    const recording=game?.recording??await audio.decode(entry.audio)
    if (token!==songToken || !$('files').open)return
    if (entry.useLength)entry.chart.duration=Math.round(recording.duration*1000)
    mount(entry.chart??game.original,recording,game)
    $('files').close()
  } catch(error){
    if(token===songToken){
      status(error.message,true)
      $('load').disabled=$('choices').hidden
    }
  }
}
$('files').onclose=()=>{songToken++;library=[];$('file').value=''}
addEventListener('beforeunload',e=>{if(saved!==chart()){e.preventDefault();e.returnValue=true}})
function frame(){
  if ($('practice').open)test.draw()
  else if(audio.running) {
    time=clamp(audio.position(),0,chart().duration)
    if(time>=chart().duration && !loop)stop()
    follow()
  }
  requestAnimationFrame(frame)
}
roll.resize()
bounds(...range)
refresh()
new ResizeObserver(()=>{roll.resize();redraw()}).observe($('roll'))
document.fonts.ready.then(redraw)
requestAnimationFrame(frame)
// Only attach the recording. A new history here would erase edits made
// before the decoder finished, or replace a faster song selection.
gameScore(opening).then(game=>{
  if (buffer) return
  source=game
  buffer=game.recording
  roll.setAudio(buffer)
  refresh(selected)
  message()
}).catch(error=>{if(!buffer)message('The opening song failed to load. '+error.message,true)})
try {
  quantum=await import('/game/quantum.js')
  refresh(selected)
} catch (error){console.warn(error);message('Quantum arrangements unavailable. You can still edit the score.',true)}
