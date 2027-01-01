// Short, generated transients. All sources share one noise buffer and a master fader.
export function createSound(state) {
  let audio, master, noise, beam, volume = 0, level = 0
  let disposed = false
  const muted = () => state.settings.sound === false

  function filteredNoise(start, end, duration, q) {
    const source = audio.createBufferSource()
    source.buffer = noise
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(start, audio.currentTime)
    filter.frequency.exponentialRampToValueAtTime(end, audio.currentTime + duration)
    source.connect(filter)
    return { source, filter }
  }

  // Only called from a user gesture. Audio is optional on locked-down browsers.
  function enable() {
    if (disposed || muted() || !globalThis.AudioContext) return
    try {
      if (!audio) {
        audio = new AudioContext()
        master = audio.createGain()
        master.gain.value = volume = .32
        master.connect(audio.destination)
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {})
    } catch { dispose() }
  }

  function burst(start, end, length, peak, rise = .004, q = .8) {
    const { source, filter } = filteredNoise(start, end, length, q)
    const gain = audio.createGain()
    const t = audio.currentTime
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(peak, t + rise)
    gain.gain.exponentialRampToValueAtTime(.0001, t + length)
    filter.connect(gain).connect(master)
    source.start(t, Math.random() * (1 - length))
    source.stop(t + length)
  }

  function impact(power, length) {
    const t = audio.currentTime
    const thump = audio.createOscillator()
    const gain = audio.createGain()
    thump.frequency.setValueAtTime(152, t)
    thump.frequency.exponentialRampToValueAtTime(39, t + length * .62)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(power, t + .004)
    gain.gain.exponentialRampToValueAtTime(.0001, t + length)
    thump.connect(gain).connect(master)
    thump.start(t)
    thump.stop(t + length)
  }

  function play(kind, remote = false) {
    if (!audio || muted() || disposed) return
    const p = remote ? .42 : 1
    switch (kind) {
      case 'punch': burst(450, 1850, .19, .42*p, .069); break
      case 'hit': burst(3400, 190, .13, .65*p); impact(.57*p, .21); break
      case 'hurt': burst(1150, 150, .23, .64*p); impact(.5*p, .28); break
      case 'ki': burst(4900, 320, .24, .52*p, .012, 3); break
      case 'charge': burst(160, 2500, .48, .45*p, .43, 3.5); break
      case 'fire': burst(3200, 290, .4, .68*p, .024); impact(.32*p, .24); break
      case 'clash': burst(350, 4100, .48, .62*p, .085); impact(.46*p, .35); break
      case 'result': burst(3900, 120, .75, .72*p, .016); impact(.65*p, .5); break
    }
  }

  function update({ local, remote, clash }) {
    if (!audio || disposed) return
    const t = audio.currentTime
    const next = muted() ? 0 : .32
    if (volume !== next) master.gain.setTargetAtTime(volume = next, t, .012)
    const target = !next ? 0 : clash ? .2 : local?.firing ? .13 : remote?.firing ? .06 : 0
    if (level === target) return
    level = target
    if (!target) {
      beam.gain.gain.setTargetAtTime(0, t, .025)
      beam.source.stop(t + .15)
      beam = null
      return
    }
    if (!beam) {
      beam = filteredNoise(530, 880, .75, .9)
      beam.gain = audio.createGain()
      beam.gain.gain.value = 0
      beam.filter.connect(beam.gain).connect(master)
      beam.source.loop = true
      beam.source.start()
    }
    beam.gain.gain.setTargetAtTime(level, t, .04)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    audio?.close().catch(() => {})
  }
  return { enable, play, update, dispose }
}
