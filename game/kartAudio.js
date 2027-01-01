// A compact synthesized kart motor, air flow, tire scrub and track signals.
export function createKartAudio(state) {
  let ctx, master, noise, engine, drive, exhaust, wind, tires, jet
  let disposed = false, audible = false, rpm = 0, gear = 0
  let previous = {}, lastBeat = null, nextTick = 0, lastHit = -1
  const clamp = v => Math.min(1, Math.max(0, v))
  const muted = () => state.settings?.sound === false
  function ramp(param, value, delay = .055) {
    param.setTargetAtTime(value, ctx.currentTime, delay)
  }
  function fader(value, out) {
    const gain = ctx.createGain()
    gain.gain.value = value
    gain.connect(out)
    return gain
  }
  function source(type, freq, q) {
    const src = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator()
    if (type === 'noise') {
      src.buffer = noise
      src.loop = true
    } else {
      src.type = type
      src.frequency.value = freq
    }
    const filter = ctx.createBiquadFilter()
    filter.type = type === 'noise' ? 'bandpass' : 'lowpass'
    filter.frequency.value = freq
    filter.Q.value = q
    const gain = fader(0, master)
    src.connect(filter).connect(gain)
    return { src, gain:gain.gain, freq:filter.frequency }
  }
  function loop(type, freq, q) {
    const node = source(type, freq, q)
    if (type === 'noise') node.src.start(0, Math.random())
    else node.src.start()
    return node
  }
  function hide() {
    if (ctx && document.hidden) {
      audible = false
      ramp(master.gain, 0, .015)
    }
  }
  function enable() {
    if (disposed || muted() || !globalThis.AudioContext) return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -13
        limiter.ratio.value = 5
        limiter.attack.value = .003
        limiter.release.value = .13
        limiter.connect(ctx.destination)
        master = fader(0, limiter)
        noise = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
        engine = loop('sawtooth', 52, .6)
        drive = loop('triangle', 110, .5)
        exhaust = loop('noise', 90, 2.6)
        wind = loop('noise', 460, .45)
        tires = loop('noise', 1700, 9)
        jet = loop('noise', 660, 1.8)
        document.addEventListener('visibilitychange', hide)
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
    } catch { dispose() }
  }
  function burst(type, from, to, duration, peak, rise = .004, delay = 0) {
    const a = source(type, from, .8)
    const start = ctx.currentTime + delay
    const pitch = type === 'noise' ? a.freq : a.src.frequency
    if (type !== 'noise') a.freq.value = 4200
    pitch.setValueAtTime(from, start)
    pitch.exponentialRampToValueAtTime(to, start + duration*.78)
    a.gain.setValueAtTime(0, start)
    a.gain.linearRampToValueAtTime(peak, start+rise)
    a.gain.exponentialRampToValueAtTime(.0001, start+duration)
    a.src.start(start)
    a.src.stop(start+duration)
  }
  function update(dt, {speed=0, throttle=0, drift, boost, hit, countdown, finished}) {
    if (!ctx || disposed) return
    const active = !document.hidden && !muted() && !state.paused
    if (active !== audible) {
      audible = active
      ramp(master.gain, active ? .43 : 0, .022)
    }
    const now = ctx.currentTime
    const beat = countdown == null ? null : Math.max(0,Math.ceil(countdown))
    const racing = beat === 0 && !finished
    if (active && ctx.state === 'running') {
      if (beat !== null && beat <= 3 && beat !== lastBeat && !finished && countdown > -.42) {
        const freq = beat ? 760 : 1380
        burst('sine',freq,freq,beat ? .24 : .52,.32,.018)
      }
      if (boost && !previous.boost) {
        burst('noise', 240, 3400, .6, .52, .095)
        burst('triangle', 185, 1150, .46, .18, .058)
      }
      if (hit && !previous.hit && now-lastHit > .15) {
        lastHit = now
        burst('noise', 2200, 110, .33, .68)
        burst('sine', 149, 36, .34, .52)
        burst('noise', 3100, 530, .16, .36, .002, .043)
      }
      if (finished && !previous.finished) {
        // Air horn and a short burst of fabric snapping across the line.
        burst('sawtooth', 460, 387, .82, .18, .048)
        burst('sawtooth', 477, 402, .78, .115, .03)
        for (let i=0;i<6;i++) burst('noise', 3200, 570, .16, .21, .014, .08*i)
      }
    }
    previous = { boost, hit, finished }
    lastBeat = beat
    const v = clamp(Math.abs(speed)/72)
    const load = clamp(throttle)
    // A drop in engine speed on each upshift, with hysteresis on deceleration.
    if (gear < 4 && v > (gear+1)*.185) gear++
    else if (gear > 0 && v < gear*.185-.045) gear--
    const target = racing ? 47 + 171*v - gear*22 + load*23 + (boost ? 21 : 0) : 46 + load*23
    rpm += (target-rpm)*(1-Math.exp(-Math.min(dt,.16)*12))
    if (!active || now < nextTick) return
    nextTick = now+.025
    const rev = Math.max(40,rpm) * (1+.016*Math.sin(now*39)+.009*Math.sin(now*93))
    const idle = finished || beat == null
    ramp(engine.src.frequency,rev,.025)
    ramp(engine.freq,rev*(2.2+load*2.3))
    ramp(engine.gain,idle ? .033 : .105+.087*load)
    ramp(drive.src.frequency,rev*2.054,.025)
    ramp(drive.freq,rev*4)
    ramp(drive.gain,idle ? 0 : .038+.045*v)
    ramp(exhaust.freq,rev*1.18)
    ramp(exhaust.gain,idle ? .06 : .28+.21*load)
    ramp(wind.freq,290+620*v)
    ramp(wind.gain,racing ? .29*v*v : 0)
    ramp(tires.freq,1120+720*v+Math.sin(now*27)*160+Math.random()*135,.022)
    ramp(tires.gain,racing && drift ? .51*clamp(v*4) : 0,.038)
    ramp(jet.freq,750+650*v+Math.sin(now*11)*175)
    ramp(jet.gain,racing && boost ? .37 : 0)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    document.removeEventListener('visibilitychange',hide)
    ctx?.close().catch(() => {})
    ctx = master = noise = engine = drive = exhaust = wind = tires = jet = null
  }
  return { enable, update, dispose }
}
