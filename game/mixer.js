// One context per runtime. World-specific banks own every voice they start,
// including queued decodes, so leaving a race cannot leave an engine running.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
export function createMixer({state,sources,readSource}) {
  const events=new AbortController()
  const loaded=new Map(),waiting=new Map(),retry=new Map(),banks=new Set()
  let ctx,master,closed=false,muted=false
  const isMuted=()=>state.settings.sound===false

  function enable() {
    if(closed || isMuted() || !globalThis.AudioContext)return
    if(!ctx) {
      try {
        ctx=new AudioContext({latencyHint:'interactive'})
        const compressor=ctx.createDynamicsCompressor()
        compressor.threshold.value=-12
        compressor.knee.value=9
        compressor.ratio.value=5
        compressor.attack.value=.003
        compressor.release.value=.17
        master=ctx.createGain()
        muted=isMuted() || document.hidden
        master.gain.value=muted?0:.8
        master.connect(compressor).connect(ctx.destination)
        for(const b of banks)b.prepare()
      } catch (e) { console.warn('Sound output unavailable',e);dispose();return }
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  function decode(world,text) {
    if (closed || loaded.has(world))return
    const sounds={}
    for (const [name,clip] of Object.entries(JSON.parse(text))) {
      const bytes=Uint8Array.from(atob(clip.ogg),c=>c.charCodeAt(0))
      const entry=sounds[name]={}
      entry.ready=ctx.decodeAudioData(bytes.buffer).then(buf=>entry.buffer=buf).catch(error=>{
        console.warn('Could not decode '+world+'/'+name,error)
      })
    }
    loaded.set(world,sounds)
  }
  function bank(world) {
    const loops=new Map(),voices=new Set()
    let done=false,data,preparing=false
    function prepare() {
      if(!ctx || closed || done || data || preparing)return
      const file='audio/'+world+'.json'
      if(sources[file]!=null)decode(world,sources[file])
      if(loaded.has(world)) {data=loaded.get(world);return}
      if(!readSource || performance.now()<(retry.get(world)??0))return
      if(!waiting.has(world)) {
        const task=readSource(file).then(text=>decode(world,text)).catch(error=>{
          if(closed)return
          retry.set(world,performance.now()+3000)
          console.warn('Ambient recording unavailable, retrying shortly',world,error)
        }).finally(()=>waiting.delete(world))
        waiting.set(world,task)
      }
      preparing=true
      waiting.get(world).then(()=>{
        preparing=false
        if(!done&&!closed)data=loaded.get(world)
      })
    }
    function route(buf,loop) {
      const src=ctx.createBufferSource(),amp=ctx.createGain(),stereo=ctx.createStereoPanner()
      src.buffer=buf
      src.loop=loop
      src.connect(amp).connect(stereo).connect(master)
      const voice={src,amp,stereo}
      voices.add(voice)
      src.onended=()=>{
        voices.delete(voice)
        src.disconnect();amp.disconnect();stereo.disconnect()
      }
      return voice
    }
    // 'at' is a DOMHighResTimeStamp on the same timeline as keyboard events.
    // Convert once per scheduled cue, including the compressor lookahead.
    function play(name,{gain=1,rate=1,pan=0,delay=0,at,offset=0}={}) {
      if(done || !ctx || closed || isMuted() || gain<=0)return
      const clip=data?.[name]
      if(!clip)return
      let when=ctx.currentTime+delay
      if (Number.isFinite(at)) {
        const clock=ctx.getOutputTimestamp?.()
        const now=performance.now()
        const output=clock?.contextTime>0 && Math.abs(now-clock.performanceTime)<180
          ? clock.contextTime+(at-clock.performanceTime)/1000
          : ctx.currentTime+(at-now)/1000-(ctx.baseLatency||0)-(ctx.outputLatency||0)
        when=Math.max(ctx.currentTime,output-.006)
      }
      function start(buf) {
        if(!buf || done || closed || isMuted() || voices.size>=32 || ctx.currentTime>when+.22)return
        const {src,amp,stereo}=route(buf,false)
        src.playbackRate.value=clamp(rate,.25,4)
        stereo.pan.value=clamp(pan,-1,1)
        amp.gain.value=clamp(gain,0,2)
        src.start(Math.max(ctx.currentTime,when),offset)
      }
      if(clip.buffer)start(clip.buffer)
      else clip.ready.then(start)
    }
    function stop(key,fade=.055) {
      const v=loops.get(key)
      if(!v)return
      loops.delete(key)
      const t=ctx.currentTime
      v.amp.gain.setTargetAtTime(0,t,Math.max(.003,fade*.25))
      v.src.stop(t+Math.max(.015,fade))
    }
    function loop(key,name,{gain=1,rate=1,pan=0,fade=.08}={}) {
      if(done || !ctx || closed)return
      if(isMuted() || !(gain>.0001))return stop(key,fade)
      if(!data)prepare()
      const buf=data?.[name]?.buffer
      if(!buf)return
      let v=loops.get(key)
      const t=ctx.currentTime
      if(v && v.src.buffer!==buf){stop(key,fade);v=null}
      if(!v) {
        v=route(buf,true)
        loops.set(key,v)
        v.amp.gain.value=0
        v.src.playbackRate.value=clamp(rate,.25,4)
        v.stereo.pan.value=clamp(pan,-1,1)
        v.src.start()
      }
      v.amp.gain.setTargetAtTime(clamp(gain,0,2),t,Math.max(.004,fade*.33))
      v.src.playbackRate.setTargetAtTime(clamp(rate,.25,4),t,.032)
      v.stereo.pan.setTargetAtTime(clamp(pan,-1,1),t,.025)
    }
    function disposeBank() {
      if(done)return
      done=true
      banks.delete(api)
      loops.clear()
      for(const v of voices) {
        v.amp.gain.setTargetAtTime(0,ctx.currentTime,.008)
        v.src.stop(ctx.currentTime+.04)
      }
      data=null
    }
    const api={enable,prepare,play,loop,stop,dispose:disposeBank}
    banks.add(api)
    prepare()
    return api
  }
  const ui=bank('ui')
  const options={capture:true,signal:events.signal}
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,enable,options)
  document.addEventListener('click',e=>{
    const button=e.target.closest?.('button')
    if(!button || button.disabled || button.classList.contains('move'))return
    ui.play(button.classList.contains('action')?'enter':'click',{gain:.29})
  },options)
  let previous
  function volume() {
    const next=isMuted() || document.hidden
    if(master && muted!==next) {
      muted=next
      // Gain automation can stall while every source is idle. Set the
      // actual volume even in a silent room or a background browser tab.
      master.gain.value=muted?0:.8
    }
  }
  document.addEventListener('visibilitychange',volume,options)
  document.addEventListener('change',volume,{signal:events.signal})
  function update() {
    if(!ctx && navigator.userActivation?.hasBeenActive && !isMuted())enable()
    volume()
    const menu=!!(state.inRoom && (state.paused || state.picker || state.settingsOpen ||
      (!state.locked && !state.gamepad)))
    const now={menu,room:state.inRoom,peer:!!state.channel?.peer,world:state.world,move:state.selected,
      screens:Number(!!state.share?.sharing)+Number(!!state.share?.stream)}
    if(previous) {
      if(now.world!==previous.world || now.room!==previous.room || now.peer!==previous.peer)
        ui.play(now.room?'join':'close',{gain:.25,rate:now.peer?1.12:.94})
      else if(now.screens!==previous.screens)ui.play(now.screens>previous.screens?'open':'close',{gain:.31,rate:.72})
      else if(now.move!==previous.move)ui.play('equip',{gain:.34})
      else if(now.menu!==previous.menu)ui.play(menu?'open':'close',{gain:.16})
    }
    previous=now
  }
  function dispose() {
    closed=true
    events.abort()
    for(const b of banks)b.dispose()
    loaded.clear()
    waiting.clear()
    retry.clear()
    ctx?.close().catch(()=>{})
  }
  return {bank,enable,update,dispose}
}
