import {createJudge} from '/game/timing.js'
import {defaults} from '/game/settings.js'
import {createHighway} from '/game/highway.js'

export const bindings=defaults().bindings
// The edited score is auditioned on the audio device clock. Native looping
// keeps both sides of a section boundary sample-accurate at all zoom levels.
export function player() {
  const context=new AudioContext({latencyHint:'interactive'})
  const gain=context.createGain()
  gain.gain.value=.7
  gain.connect(context.destination)
  const tick=context.createBuffer(1,Math.round(context.sampleRate*.028),context.sampleRate)
  const samples=tick.getChannelData(0)
  for (let i=0;i<samples.length;i++) {
    const t=i/context.sampleRate
    samples[i]=.25*Math.sin(t*11000)*Math.exp(-t*205)
  }
  let source,base,rate,loop,from,to,events,ptr,cycle,interval
  const pending=new Set()
  const position=(stamp=performance.now())=>{
    if (!source) return from??0
    const pair=context.getOutputTimestamp?.()
    const clock=pair?.contextTime>0 && performance.now()-pair.performanceTime<220?
      pair.contextTime+(stamp-pair.performanceTime)/1000:
      context.currentTime+(stamp-performance.now())/1000-(context.outputLatency||0)-(context.baseLatency||0)
    const pos=from+(clock-base)*1000*rate
    return loop && pos>=to?loop[0]+(pos-to)%(to-loop[0]):pos
  }
  function queue() {
    if (!events.length) return
    const now=context.currentTime
    while (true) {
      if (ptr>=events.length || events[ptr].time>=to) {
        if (!loop || events[0].time>=to) return
        cycle+=to-loop[0]
        ptr=0
      }
      const event=events[ptr]
      const when=base+(event.time-from+cycle)/(rate*1000)
      if (when>now+.12) return
      ptr++
      if (when<now-.015 || pending.size>=100) continue
      const hit=context.createBufferSource()
      hit.buffer=tick
      hit.playbackRate.value=event.kind
      hit.connect(gain)
      hit.start(when)
      pending.add(hit)
      hit.onended=()=>{pending.delete(hit);hit.disconnect()}
    }
  }
  function stop(){
    clearInterval(interval)
    if (source) {
      source.stop()
      source.disconnect()
      source=null
    }
    for(const hit of pending) hit.stop()
    pending.clear()
  }
  function play(buffer,start,end,options={}) {
    stop()
    context.resume().catch(console.error)
    from=start
    to=end
    loop=options.loop
    rate=options.rate??1
    source=context.createBufferSource()
    source.buffer=buffer
    source.playbackRate.value=rate
    source.connect(gain)
    if (loop) {
      source.loop=true
      source.loopStart=loop[0]/1000
      source.loopEnd=loop[1]/1000
    }
    base=context.currentTime+.03+(options.lead??0)/1000
    source.start(base,from/1000,loop?undefined:(to-from)/1000)
    if (options.notes) {
      events=[]
      for(const n of options.notes) {
        events.push({time:n.time,kind:n.defense?.72:1})
        if(n.end!==undefined) events.push({time:n.end,kind:1.35})
      }
      events=events.filter(e=>e.time>=(loop?.[0]??from) && e.time<to).sort((a,b)=>a.time-b.time)
      cycle=0
      ptr=0
      while (ptr<events.length && events[ptr].time<from) ptr++
      queue()
      interval=setInterval(queue,40)
    }
  }
  return {play,position,stop,
    setVolume(value){gain.gain.setTargetAtTime(value,context.currentTime,.01)},
    decode(bytes){return context.decodeAudioData(bytes.slice(0))},
    get running(){return !!source}}
}

export function practice(dialog,audio) {
  const q=id=>dialog.querySelector('#'+id)
  const pressed=new Set(), highway=createHighway({preview:true},q('highway'))
  let keyset,judge,chart,cue,end,finished
  function draw() {
    if (!dialog.open || finished) return
    const time=audio.position()
    judge.advance(time)
    if (time>end+210) {
      judge.finish()
      audio.stop()
      finished=true
    }
    const s=judge.stats
    q('scoreline').textContent=(finished?s.grade+'   ·   ':'')+
      (s.accuracy*100).toFixed(2)+'%   ·   '+s.maxCombo+'×   ·   '+s.misses+' missed'
    highway.draw({phase:'playing',keys:keyset,chart,judge,time,pressed,settings:{highwayPosition:.5,laneWidth:1.25}})
  }
  function start(input,buffer,range,rate) {
    const [a,b]=range
    const notes=input.notes.filter(n=>n.time>=a && n.time<b)
    if (!notes.length) throw new Error('Choose a section containing notes.')
    end=notes.reduce((v,n)=>Math.max(v,n.end??0),b)
    chart={...input,notes}
    keyset=bindings[chart.keys]
    judge=createJudge(chart,{onJudge:event=>highway.hit(event)})
    cue=()=>start(input,buffer,range,rate)
    pressed.clear()
    highway.draw({phase:'ready'})
    finished=false
    q('testTitle').textContent=chart.keys+'K · '+chart.difficulty
    q('testKeys').textContent=keyset.map(k=>k.replace('Key','')).join('   /   ')
    if(!dialog.open) dialog.showModal()
    // Leave room for the very first hit, even when starting mid-phrase.
    const start=Math.max(0,a-1800)
    audio.play(buffer,start,end,{lead:(1800-a+start)/rate,rate})
    draw()
  }
  function input(e) {
    if (!dialog.open || finished) return
    const lane=keyset.indexOf(e.code)
    if(lane<0) return
    e.preventDefault()
    if(e.repeat) return
    const time=audio.position(e.timeStamp)
    if(e.type==='keydown') {
      pressed.add(lane)
      judge.press(lane,time)
    } else if (pressed.delete(lane)) judge.release(lane,time)
  }
  addEventListener('keydown',input)
  addEventListener('keyup',input)
  addEventListener('blur',()=>{
    if(dialog.open && !finished) {
      judge.releaseAll(audio.position())
      pressed.clear()
    }
  })
  q('retry').onclick=()=>cue()
  q('closeTest').onclick=()=>dialog.close()
  dialog.onclose=()=>{audio.stop();pressed.clear();highway.draw({phase:'ready'})}
  return {draw,start}
}
