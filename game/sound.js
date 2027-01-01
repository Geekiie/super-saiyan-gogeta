// Synthesized combat transients and continuous energy effects. No audio downloads.
const profiles = {
  kame:    { base: 86,  edge: 840,  rate: 11, wave: 'triangle', bend: 3.3 },
  galick:  { base: 57,  edge: 470,  rate: 17, wave: 'sawtooth', bend: 4.7 },
  masenko: { base: 122, edge: 1280, rate: 23, wave: 'triangle', bend: 2.5 }
}
const power = level => Math.max(0, Math.min(1, ((level || 1) - 1) / 9))

export function createSound(state) {
  let audio, master, noise, disposed = false, volume = 0
  const voices = new Map()
  const muted = () => state.settings.sound === false

  function enable() {
    if (disposed || muted() || !globalThis.AudioContext) return
    try {
      if (!audio) {
        audio = new AudioContext()
        const limiter = audio.createDynamicsCompressor()
        limiter.threshold.value = -12
        limiter.ratio.value = 6
        limiter.knee.value = 9
        limiter.attack.value = .002
        limiter.release.value = .17
        master = audio.createGain()
        master.gain.value = volume = .32
        master.connect(limiter).connect(audio.destination)
        noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {})
    } catch { dispose() }
  }

  // A swept resonator for air and debris, or a fast oscillator dive for impacts.
  function sweep(type, start, end, length, peak, rise = .004, q = .8, delay = 0) {
    const t = audio.currentTime + delay
    const gain = audio.createGain()
    let src, freq
    if (type === 'noise') {
      src = audio.createBufferSource()
      src.buffer = noise
      const filter = audio.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      src.connect(filter).connect(gain)
      freq = filter.frequency
      src.start(t, Math.random() * .5)
    } else {
      src = audio.createOscillator()
      src.type = type
      freq = src.frequency
      src.connect(gain)
      src.start(t)
    }
    freq.setValueAtTime(start, t)
    freq.exponentialRampToValueAtTime(end, t + length * .74)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(peak, t + rise)
    gain.gain.exponentialRampToValueAtTime(.0001, t + length)
    gain.connect(master)
    src.stop(t + length)
  }

  function play(kind, remote = false, move, level) {
    if (!audio || muted() || disposed) return
    const action = state.battle?.[remote ? 'remote' : 'local']
    const p = profiles[move || action?.kind] || profiles.kame
    const strength = power(level ?? action?.level)
    const v = remote ? .46 : 1
    const air = (a,b,d,g,r,q,delay) => sweep('noise',a,b,d,g*v,r,q,delay)
    const thud = (g,d) => sweep('sine',162,37,d,g*v)
    switch (kind) {
      case 'punch': air(450,1850,.19,.42,.069); break
      case 'hit': air(3400,190,.13,.65); thud(.57,.21); break
      case 'hurt': air(1150,150,.23,.64); thud(.5,.28); break
      case 'ki':
        sweep('triangle',1740,126,.15,.23*v,.008)
        air(5200,310,.15,.48,.008,3)
        thud(.22,.11)
        break
      case 'charge':
        sweep(p.wave,p.base*.42,p.base*2.6,.27,.23*v,.048)
        air(160,p.edge*3,.3,.38,.11,2)
        break
      case 'fire':
        sweep(p.wave,p.edge*1.8,p.base*.8,.29+.16*strength,.26*v,.012)
        sweep('sine',p.base*1.7,p.edge*2.6,.13,.16*v,.034)
        air(4500,175,.58,.76,.015)
        thud(.49+.2*strength,.39)
        break
      case 'clash':
        sweep('triangle',110,1350,.3,.19*v,.12)
        air(350,4100,.48,.62,.085)
        thud(.46,.35)
        break
      case 'explosion':
      case 'result':
        thud(.63,.75)
        air(4900,110,.73,.76,.007)
        air(510,63,1.23,.82,.08,.48,.045)
        sweep('triangle',p.edge*.53,45,.44,.27*v,.009)
        for (let i=0;i<6;i++) air(3500,420,.09,.31,.003,1.3,.02+Math.random()*.31)
        break
    }
  }

  // Each fighter gets a separate pulsing carrier, frequency-modulated whine
  // and moving noise band. Smooth targets follow the actual hold duration.
  function createVoice(key, p, firing) {
    const bus = audio.createGain()
    bus.gain.value = 0
    bus.connect(master)
    const sources = []
    function osc(type, frequency, gain, output) {
      const src = audio.createOscillator()
      src.type = type
      src.frequency.value = frequency
      const amp = audio.createGain()
      amp.gain.value = gain
      src.connect(amp).connect(output)
      sources.push(src)
      src.start()
      return src
    }
    const bass = osc(p.wave,p.base,firing ? .22 : .15,bus)
    const edge = osc('sine',p.edge*.34,.066,bus)
    const wobble = osc('sine',p.rate,p.base*.38,edge.frequency)
    const pulse = osc('triangle',p.rate*.63,.08,bus.gain)
    const src = audio.createBufferSource()
    src.buffer = noise
    src.loop = true
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = p.edge
    filter.Q.value = firing ? .45 : 2.6
    const air = audio.createGain()
    air.gain.value = firing ? .64 : .21
    src.connect(filter).connect(air).connect(bus)
    src.start(0,Math.random())
    sources.push(src)
    return { key, bus, bass, edge, wobble, pulse, filter, sources, spark:0, tick:0 }
  }

  function fade(voice) {
    const t = audio.currentTime
    voice.bus.gain.setTargetAtTime(0,t,.018)
    voice.pulse.stop(t+.01)
    for (const src of voice.sources) if (src !== voice.pulse) src.stop(t+.11)
  }

  function update({ local, remote, clash }) {
    if (!audio || disposed) return
    const t = audio.currentTime
    const next = muted() ? 0 : .32
    if (volume !== next) master.gain.setTargetAtTime(volume = next,t,.012)
    for (const slot of ['local','remote']) {
      const a = slot === 'local' ? local : remote
      const p = profiles[a?.kind]
      const key = next && p && a.kind + (a.firing ? ':fire' : ':charge')
      let voice = voices.get(slot)
      if (voice && voice.key !== key) {
        fade(voice)
        voices.delete(slot)
        voice = null
      }
      if (!key) continue
      if (!voice) {
        voice = createVoice(key,p,a.firing)
        voices.set(slot,voice)
      }
      if (voice.tick > t) continue
      voice.tick = t+.025
      const h = Math.max(0,Math.min(1,a.charge ?? power(a.level)))
      const v = slot === 'remote' ? .45 : 1
      const firing = a.firing
      const surge = Math.sin(t*12.8)*.09 + Math.sin(t*21.3)*.06
      const target = (param,x) => param.setTargetAtTime(x,t,.035)
      target(voice.bus.gain, v*(firing ? .7+.24*h : .4+.32*h))
      target(voice.bass.frequency,p.base*(firing ? .86+surge : 1+p.bend*h))
      target(voice.edge.frequency,p.edge*(firing ? .38+surge : .37+.96*h))
      target(voice.pulse.frequency,p.rate*(clash ? 1.65 : .58+h*.7))
      target(voice.wobble.frequency,p.rate*(firing ? 3.2 : 1+h))
      target(voice.filter.frequency,p.edge*(firing ? .76+surge*2 : .5+h*2))
      if (t >= voice.spark) {
        voice.spark = t+(.055+Math.random()*.14)/(1+h+(clash?1:0))
        sweep('noise',3800+Math.random()*1900,570,.047,v*(.09+.13*h),.002,1.8)
      }
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    voices.clear()
    audio?.close().catch(() => {})
  }
  return {enable,play,update,dispose}
}
