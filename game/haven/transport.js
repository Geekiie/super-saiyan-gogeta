// All public positions and offsets are milliseconds. A source starts on the
// audio clock. Convert input timestamps to the same clock before judging them.
export function createTransport() {
  const audio = new AudioContext({latencyHint:'interactive'})
  const gain = audio.createGain()
  gain.connect(audio.destination)
  let source, buffer, base, frozen = 0, cached, volume, request=0
  let drift = null, measuredAt = -Infinity
  function sample(now) {
    // Web Audio can report the previous quantum or a zero timestamp while
    // waking up. Filter minor jitter, but acquire a new clock after a stall.
    const pair = audio.getOutputTimestamp?.()
    const fresh = pair?.contextTime > 0 && pair.performanceTime <= now+20 &&
      now-pair.performanceTime < 180
    const estimate = fresh ? pair.contextTime*1000 - pair.performanceTime :
      (audio.currentTime - (audio.outputLatency || 0) - (audio.baseLatency || 0))*1000 - now
    if (drift == null || Math.abs(estimate-drift)>35) drift = estimate
    else if (fresh && now>measuredAt) drift += (estimate-drift)*Math.min(1,(now-measuredAt)/240)
    measuredAt = now
  }
  function position(stamp=performance.now()) {
    if (!source) return frozen
    const now = performance.now()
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
    source.start(start,Math.max(0,(start*1000-base)/1000))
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
  async function prepare(entry, sources, readSource) {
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
    return buffer.duration*1000
  }
  function setVolume(value) {
    if (volume===value) return
    volume = value
    gain.gain.setTargetAtTime(value,audio.currentTime,.015)
  }
  function unlock() {
    if (audio.state!=='running' && audio.state!=='closed') audio.resume().catch(()=>{})
  }
  return {prepare,play,position,stop,pause,resume,unlock,setVolume,
    get state(){return audio.state},
    dispose() {stop(); buffer=cached=null; audio.close().catch(()=>{})}}
}
