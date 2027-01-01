// Bells are numbered by position, never by the keeper's key names. Within
// a stroke all lit bells answer together. A gap between strokes is a rest.
export const calls=[
  {name:'Down the stair',guide:'One bell at a time, from left to right.',strokes:[[0],[1],[2],[3]]},
  {name:'The ferryman',guide:'Answer in pairs. The middle bells trade places.',strokes:[[1],[2],[0],[3],[2],[1]]},
  {name:'Needle and thread',guide:'Two quick taps on each side. Leave space for the echo.',
    strokes:[[0],[1],[3],[2],[1],[2]],beats:[0,.5,2,2.5,3,4]},
  {name:'Turning wheel',guide:'The bells on the same cord ring together.',strokes:[[0,3],[1],[2],[1,2],[3],[0],[1,2],[0,3]]}
]
export function lesson(index,slow=false) {
  const pattern=calls[index],beat=slow?850:600
  const beats=pattern.beats??pattern.strokes.map((_,i)=>i)
  const reply=Math.round((beats.at(-1)+1)*beat+1600)
  const notes=pattern.strokes.flatMap((s,i)=>s.map(lane=>({time:reply+beats[i]*beat,lane,stroke:i})))
  return {id:'echo'+index,version:1,keys:4,practice:true,notes,reply,beat,
    duration:notes.at(-1).time+450,pattern}
}
const pads=[6,4,5,7], rates=[.8,1,1.2,1.6]
const set=(el,value)=>{if(el.textContent!==value)el.textContent=value}
export function createEcho(ctx,root,answered) {
  const {state,sfx,modules}=ctx,settings=state.settings.haven
  const legend=modules['haven/settings.js'].legend
  const style=document.createElement('style')
  style.textContent=ctx.sources['haven/echo.css']
  const ui=document.createElement('div')
  ui.className='rh-echo'
  ui.hidden=true
  ui.setAttribute('role','dialog')
  ui.setAttribute('aria-label','The sounding bench')
  ui.innerHTML=`<div class="re-top">
    <div><small>Wick End　 /　 The sounding vault</small><h2></h2></div>
    <button class="re-close">Leave <kbd>Esc</kbd></button></div>
    <div class="re-floor">
      <div class="re-head"><button class="re-slow" aria-pressed="false">Slow</button>
        <strong aria-live="polite"></strong><button id="rh-listen"></button></div>
      <div class="re-score"></div><p></p>
    </div>`
  root.append(style,ui)
  const $=s=>ui.querySelector(s)
  const label=$('strong'),caption=$('p'),listen=$('#rh-listen'),exit=$('.re-close'),slower=$('.re-slow'),score=$('.re-score')
  const lights=[0,0,0,0],down=new Set()
  let slow=false,index=0,chart,zero,judge,voice,items=[],pad,misses,extra=0
  const phase=()=>ui.dataset.phase
  const active=()=>!!judge
  const startLabel=()=>phase()==='won'?(index===calls.length-1?'Again':'Next call'):phase()==='retry'?'Retry':'Listen'
  function controls() {
    pad=!!state.gamepad
    const keys=pad?['LT','LB','RB','RT']:settings.bindings[4].map(legend)
    items.forEach(({el,lane})=>set(el.firstChild,keys[lane]))
    set(listen,(pad?'A  ':'')+startLabel())
    set(slower,(pad?'X  ':'')+(slow?'Slow ✓':'Slow'))
    set(exit.lastChild,pad?'B':'Esc')
  }
  function stop() {
    voice?.dispose()
    voice=judge=null
    down.clear()
    lights.fill(0)
  }
  function close() {
    stop()
    ui.hidden=true
  }
  function reset() {
    stop()
    ui.hidden=false
    ui.dataset.phase='ready'
    label.textContent='Listen, then play it back'
    chart=lesson(index,slow)
    set($('h2'),(index+1)+' / '+calls.length+'　'+chart.pattern.name)
    score.replaceChildren()
    items=[]
    for(const stroke of chart.pattern.strokes) {
      const group=document.createElement('div')
      score.append(group)
      for(const lane of stroke) {
        const el=document.createElement('span'),key=document.createElement('b'),mark=document.createElement('small')
        el.append(key,mark)
        items.push({el,lane,mark})
        group.append(el)
      }
    }
    set(caption,chart.pattern.guide)
    controls()
    listen.focus({preventScroll:true})
  }
  function ring(lane,at,gain=.56) {
    voice.play('vault',{rate:rates[lane],gain:gain*settings.effects,pan:(lane-1.5)*.32,at})
  }
  function start() {
    if(active() || ui.hidden) return
    if(phase()==='won') index=(index+1)%calls.length
    reset()
    voice=sfx.bank('haven')
    voice.enable()
    extra=misses=0
    judge=modules['haven/timing.js'].createJudge(chart,{windows:{perfect:55,great:105,good:150}})
    zero=performance.now()+600
    for(const {time,lane} of chart.notes) ring(lane,zero+time-chart.reply+settings.audioOffset)
    ui.dataset.phase='listen'
    set(label,'Listen')
    exit.focus({preventScroll:true})
  }
  function speed() {
    if(active())return
    slow=!slow
    slower.setAttribute('aria-pressed',String(slow))
    set(slower,(pad?'X  ':'')+(slow?'Slow ✓':'Slow'))
    if(phase()==='ready')chart=lesson(index,slow)
  }
  function input(lane,pressed,stamp) {
    if (!judge || pressed===down.has(lane))return
    const at=stamp-zero-settings.inputOffset
    if(!pressed) {down.delete(lane);judge.release(lane,at);return}
    down.add(lane)
    if(at<chart.reply-300)return
    lights[lane]=1
    ring(lane,undefined,.48)
    if(!judge.press(lane,at))extra++
  }
  function finish() {
    const result=judge.finish()
    misses=result.misses
    const won=!extra&&!misses
    const first=won&&answered()
    ui.dataset.phase=won?'won':'retry'
    set(label,won?(first?'A reply in brass':'In time'):'Try the echo again')
    const offsets=judge.events.filter(e=>e.grade!=='miss')
    const mean=offsets.reduce((s,n)=>s+n.delta,0)/(offsets.length||1)
    const detail=offsets.length?Math.abs(mean)<25?'Centered on the beat':Math.round(Math.abs(mean))+' ms '+(mean<0?'early':'late')+' on average':''
    set(caption,first?'The wheel turns. “Your end is louder.” Someone is listening.':
      won?detail+' · '+offsets.length+' bells answered':
      [misses?misses+' missed':'',extra?extra+' extra':'',detail||'Play the highlighted keys after the count.'].filter(Boolean).join(' · '))
    judge=null
    controls()
    listen.focus({preventScroll:true})
  }
  function frame(dt) {
    if(ui.hidden)return
    if(pad!==!!state.gamepad)controls()
    for(let i=0;i<4;i++)lights[i]=Math.max(0,lights[i]-dt*2.3)
    if(judge) {
      const time=performance.now()-zero
      const view=time+settings.visualOffset
      judge.advance(time-settings.inputOffset)
      const until=chart.reply-view
      const count=Math.ceil(until/chart.beat)
      const step=until<=180?'answer':count<=3?'count':'listen'
      if(phase()!==step)ui.dataset.phase=step
      set(label,step==='count'?'Ready　'+count:step==='listen'?'Listen':'Your turn')
      const graded=new Map(judge.events.map(e=>[e.index,e]))
      chart.notes.forEach(({time:target,lane},i)=>{
        const {el,mark}=items[i],hit=graded.get(i)
        const heard=view-(target-chart.reply),due=view-target
        const cue=heard>=0&&heard<Math.min(chart.beat*.65,340)
        if(cue)lights[lane]=Math.max(lights[lane],1-heard/520)
        const state=hit?hit.grade==='miss'?'miss':'hit':cue?'cue':due>=-160&&due<170?'now':''
        if(state!==el.className)el.className=state
        set(mark,hit?(state==='miss'?'×':'✓'):state==='now'?'●':state==='cue'?'◆':'')
      })
      if(time>chart.duration+Math.max(0,settings.inputOffset))finish()
    }
    return {lights,success:phase()==='won'}
  }
  function key(e) {
    if(e.code==='Tab')return true
    if(e.metaKey||e.ctrlKey||e.altKey)return true
    const on=e.type==='keydown'
    if(!active() && e.code==='Enter'&&e.target.closest?.('button'))return true
    e.preventDefault()
    if(e.repeat)return true
    if(on&&e.code==='Escape')close()
    else if(active()) {
      const lane=settings.bindings[4].indexOf(e.code)
      if(lane!==-1)input(lane,on,e.timeStamp)
    } else if(on && (e.code==='Space'||e.code==='Enter'))start()
    return true
  }
  function gamepad(b,prev) {
    const pressed=i=>b[i]&&!prev[i]
    if(pressed(1))return close()
    if(active()) {
      for(const [lane,k] of pads.entries()) if(!!b[k]!==!!prev[k]) input(lane,!!b[k],performance.now())
    } else if(pressed(0))start()
    else if(pressed(2))speed()
  }
  function interrupt() {
    if(!active())return
    reset()
    set(caption,'The room went quiet. Listen again when you are ready.')
  }
  exit.onclick=close
  listen.onclick=start
  slower.onclick=speed
  return {open:reset,close,key,pad:gamepad,frame,interrupt,get isOpen(){return !ui.hidden},
    dispose(){close();ui.remove();style.remove()}}
}
