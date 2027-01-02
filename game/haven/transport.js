// A short percussion part played from the song clock, even if a frame is
// missed. One attack per instant (including a lift), regardless of chord size.
export function rhythmPart(chart) {
  const cues=new Map()
  for(const {time,end,defense} of chart.notes) {
    cues.set(time,defense?'guard':'strike')
    if(end!=null && !cues.has(end)) cues.set(end,'lift')
  }
  return cues
}

// All public positions and offsets are milliseconds. A source starts on the
// audio clock. Convert input timestamps to the same clock before judging them.
export function createTransport() {
  const audio = new AudioContext({latencyHint:'interactive'})
  const gain = audio.createGain()
  gain.connect(audio.destination)
  const accents=audio.createGain()
  accents.connect(gain)
  let source, buffer, base, frozen = 0, cached, volume, request=0
  let backing, part, sounds, score, level
  let drift = null, measuredAt = -Infinity, hadOutput=false
  function sample(now) {
    // Web Audio can report the previous quantum or a zero timestamp while
    // waking up. Filter minor jitter, but acquire a new clock after a stall.
    const pair = audio.getOutputTimestamp?.()
    const fresh = pair?.contextTime > 0 && pair.performanceTime <= now+20 &&
      now-pair.performanceTime < 180
    const estimate = fresh ? pair.contextTime*1000 - pair.performanceTime :
      (audio.currentTime - (audio.outputLatency || 0) - (audio.baseLatency || 0))*1000 - now
    if (drift == null || (fresh&&!hadOutput) || Math.abs(estimate-drift)>35) drift = estimate
    else if (now>measuredAt) drift += (estimate-drift)*Math.min(1,(now-measuredAt)/(fresh?150:240))
    hadOutput=fresh
    measuredAt = now
  }
  function position(stamp=performance.now()) {
    if (!source) return frozen
    const now = performance.now()
    if (stamp>1e12) stamp-=performance.timeOrigin
    if (audio.state==='running' && now-measuredAt>=8) sample(now)
    return stamp + drift - base
  }
  function stop() {
    request++
    if (source) {
      source.stop()
      source.disconnect()
      source = null
    }
    if(backing) {
      backing.stop()
      backing.disconnect()
      backing=null
    }
    frozen = 0
  }
  function play(at, offset=0) {
    if (!buffer) throw Error('The song has not been decoded yet.')
    stop()
    drift = null
    sample(performance.now())
    base = at + drift - offset
    source = audio.createBufferSource()
    source.buffer = buffer
    source.connect(gain)
    const start = Math.max(audio.currentTime+.005, (at+drift)/1000)
    const seek=Math.max(0,(start*1000-base)/1000)
    source.start(start,seek)
    if(part && seek<part.duration) {
      backing=audio.createBufferSource()
      backing.buffer=part
      backing.connect(accents)
      backing.start(start,seek)
    }
  }
  function pause() {
    if (!source) return
    const pos = position()
    stop()
    frozen = pos
  }
  function resume() {
    if (source || !buffer) return
    if (frozen<0) play(performance.now()-frozen)
    else play(performance.now(), frozen)
  }
  async function percussion(sources) {
    // Short single strikes cut from the project's interface and foley banks.
    // Position the attack, not the file's padded beginning, at the target.
    const decode=async (bank,name,ms,span,peak)=>{
      const clip=JSON.parse(sources['audio/'+bank+'.json'])[name]
      const bytes=Uint8Array.from(atob(clip.ogg),c=>c.charCodeAt(0))
      const buf=await audio.decodeAudioData(bytes.buffer)
      const left=buf.getChannelData(0),right=buf.getChannelData(buf.numberOfChannels-1)
      const at=Math.round(ms*audio.sampleRate/1000)
      const samples=new Float32Array(Math.round(span*audio.sampleRate/1000))
      let max=0
      for(let i=0;i<samples.length;i++){
        const shape=Math.min(1,i/(audio.sampleRate*.0006))*(1-i/samples.length)**2
        samples[i]=(left[at+i]+right[at+i])*.5*shape
        max=Math.max(max,Math.abs(samples[i]))
      }
      return samples.map(v=>v*peak/Math.max(max,.001))
    }
    const [strike,guard,lift]=await Promise.all([
      decode('ui','click',0,42,.52),decode('arena','guard',42,75,.52),decode('haven','vault',3,112,.48)])
    return {strike,guard,lift}
  }
  async function prepare(entry, sources, readSource, chart) {
    const ticket=++request
    await audio.resume()
    if(ticket!==request)return
    if (entry !== cached) {
      let bytes
      if (entry.audio) bytes=entry.audio.slice(0)
      else {
        const name='haven/music/'+entry.chart.id+'.json'
        const text=sources[name]??await readSource?.(name)
        if(ticket!==request)return
        if(!text)throw Error('The recording is unavailable. Check for a game update and retry.')
        bytes=Uint8Array.from(atob(JSON.parse(text).ogg),c=>c.charCodeAt(0)).buffer
      }
      const decoded = await audio.decodeAudioData(bytes)
      if(ticket!==request)return
      if (!decoded.duration || decoded.duration*1000+250 < (entry.chart.finalImpact ?? entry.chart.notes.at(-1)?.time ?? 0))
        throw Error('This recording ends before the last note.')
      buffer = decoded
      cached = entry
    }
    if(chart!==score) {
      part=score=null
      // Preserve the user's imported mix. Keep the short percussion track
      // bounded to the four official recordings and their practice sections.
      if(chart&&!chart.local && ['bellhart','windray','dredger','oar'].includes(chart.id)) {
        sounds??=percussion(sources).catch(error=>{
          sounds=null
          console.warn('Note accents unavailable',error)
          return null
        })
        const kit=await sounds
        if(ticket!==request)return
        if(!kit)return buffer.duration*1000
        const end=chart.notes.reduce((ms,n)=>Math.max(ms,n.end??n.time),0)
        part=audio.createBuffer(1,Math.ceil((end+115)*audio.sampleRate/1000),audio.sampleRate)
        const data=part.getChannelData(0)
        for(const [time,kind] of rhythmPart(chart)) {
          const pos=Math.round(time*audio.sampleRate/1000)
          const wave=kit[kind]
          for(let i=0;i<wave.length&&pos+i<data.length;i++) data[pos+i]+=wave[i]
        }
      }
      score=chart
    }
    return buffer.duration*1000
  }
  function setVolume(value,guide=.5) {
    if(level!==guide) {
      level=guide
      accents.gain.setTargetAtTime(guide,audio.currentTime,.01)
    }
    if (volume===value) return
    volume = value
    gain.gain.setTargetAtTime(value,audio.currentTime,.015)
  }
  function unlock() {
    if (audio.state!=='running' && audio.state!=='closed') audio.resume().catch(()=>{})
  }
  return {prepare,play,position,stop,pause,resume,unlock,setVolume,rhythmPart,
    get state(){return audio.state},
    dispose() {stop(); buffer=cached=part=score=sounds=null; audio.close().catch(()=>{})}}
}
