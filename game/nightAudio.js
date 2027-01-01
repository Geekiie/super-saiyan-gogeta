// All noises, mechanical transients and room reflections are synthesized locally.
export function createNightAudio(state) {
  let ctx, master, room, noise, motor, ballast, ducts, breath, legs
  let disposed = false, audible = false, lastStage, lastMode, lastLight
  let stride = 0, foot = 1, lastAttack = 0
  let dripAt = .75, pipeAt = 3.8, crawlAt = 0, biteAt = 0, tickAt = 0, pulseAt = 0
  const random = (lo, hi) => lo + (hi - lo) * Math.random()
  const clamp = x => Math.min(1, Math.max(0, x))
  const muted = () => state.settings?.sound === false
  const ramp = (param, value, time = .09) => param.setTargetAtTime(value, ctx.currentTime, time)

  function fader(gain, output) {
    const node = ctx.createGain()
    node.gain.value = gain
    node.connect(output)
    return node
  }

  function stereo(pan) {
    const node = ctx.createStereoPanner()
    node.pan.value = pan
    node.connect(room)
    return node
  }

  function band(frequency, q) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    return filter
  }

  function bed(freq, q, output = room, type = 'noise') {
    const gain = fader(0, output)
    const filter = band(freq, q)
    filter.connect(gain)
    const src = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator()
    if (type === 'noise') {
      src.buffer = noise
      src.loop = true
      src.start(0, random(0, 2))
    } else {
      src.type = type
      src.frequency.value = freq
      src.start()
    }
    src.connect(filter)
    return { src, filter, gain: gain.gain }
  }

  function enable() {
    if (disposed || muted() || !globalThis.AudioContext) return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -16
        limiter.knee.value = 8
        limiter.ratio.value = 5
        limiter.attack.value = .003
        limiter.release.value = .18
        limiter.connect(ctx.destination)
        master = fader(0, limiter)
        room = fader(1, master)

        // A short direct path, hard tile reflections and a dark diffuse tail.
        const rate = ctx.sampleRate
        noise = ctx.createBuffer(1, 4 * rate, rate)
        const samples = noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)
        const reverb = ctx.createConvolver()
        const impulse = ctx.createBuffer(2, Math.floor(rate * 1.72), rate)
        for (let ear = 0; ear < 2; ear++) {
          const data = impulse.getChannelData(ear)
          for (let i = Math.floor(rate * .023); i < data.length; i++) {
            data[i] = random(-1, 1) * Math.exp(-4.1 * i / rate)
          }
          for (const d of [.016, .035, .059, .088]) {
            data[Math.floor(rate * (d + random(0, .006)))] = random(4, 10)
          }
        }
        reverb.buffer = impulse
        const walls = ctx.createBiquadFilter()
        walls.type = 'lowpass'
        walls.frequency.value = 3300
        room.connect(walls).connect(reverb).connect(fader(.56, master))

        motor = bed(61, 1.7, master, 'sawtooth')
        ballast = bed(119, .36, stereo(-.28), 'sawtooth')
        ducts = bed(170, .54)
        breath = bed(710, 1.45, master)
        legs = stereo(0)
        document.addEventListener('visibilitychange', quietHidden)
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
    } catch { dispose() }
  }

  function quietHidden() {
    if (document.hidden && audible) {
      audible = false
      ramp(master.gain, 0, .02)
    }
  }

  // A burst of filtered noise or a short decaying resonance from an impact.
  function transient(out, from, to, length, volume, rise = .003, delay = 0, q = .9, tone = false) {
    const start = ctx.currentTime + delay
    const env = fader(0, out)
    const src = tone ? ctx.createOscillator() : ctx.createBufferSource()
    let freq
    if (tone) {
      freq = src.frequency
      src.connect(env)
    } else {
      const filter = band(from, q)
      src.buffer = noise
      src.connect(filter).connect(env)
      freq = filter.frequency
    }
    freq.setValueAtTime(from, start)
    freq.exponentialRampToValueAtTime(to, start + length * .72)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(volume, start + rise)
    env.gain.exponentialRampToValueAtTime(.00001, start + length)
    if (tone) src.start(start)
    else src.start(start, random(0, 1))
    src.stop(start + length)
  }

  function clunk(out, weight, delay = 0) {
    transient(out, 1800, 235, .16, .48 * weight, .002, delay)
    transient(out, 145, 45, .34, .32 * weight, .005, delay, 1, true)
    transient(out, 538, 485, .32, .25 * weight, .003, delay + .011, 12)
  }

  function stageChange(stage) {
    const cabinet = stereo(-.38)
    switch (stage) {
      case 1:
        transient(cabinet, 4100, 630, .15, .25)
        transient(cabinet, 980, 3400, .43, .15, .022, .06, 5)
        break
      case 2:
        clunk(cabinet, 1.12)
        transient(room, 166, 23, 1.32, .29, .045, .015, 1, true)
        transient(legs, 650, 2700, .86, .38, .34, .52, 4)
        break
      case 3:
        clunk(cabinet, .39)
        transient(cabinet, 4200, 1500, .21, .25, .003, .074, 5)
        break
      case 4:
        clunk(cabinet, .85)
        clunk(room, .64, .14)
        transient(room, 31, 116, 1.48, .24, .68, .17, 1, true)
        transient(room, 570, 2300, 1.42, .28, .48, .12, 2)
        break
      case 5:
        clunk(cabinet, .91)
        transient(room, 1500, 340, 2.8, .45, .17, .07, .36)
        transient(room, 4000, 710, 2.28, .24, .16, .19, 1.8)
        break
      case 6:
        clunk(room, 1.06)
        transient(room, 350, 120, .87, .39, .2)
        clunk(room, .64, .54)
        break
    }
  }

  function update(dt, t, stage, self, spider, threat) {
    if (disposed || !ctx || !self) return
    const now = ctx.currentTime
    const active = !muted() && !state.paused && !document.hidden
    if (active !== audible) {
      audible = active
      ramp(master.gain, active ? .42 : 0, active ? .09 : .009)
    }
    if (!active || ctx.state !== 'running') {
      lastStage = stage
      lastLight = self.light
      lastMode = spider?.mode
      return
    }
    if (stage !== lastStage && lastStage !== undefined) stageChange(stage)
    lastStage = stage
    if (lastLight !== undefined && lastLight !== self.light) {
      transient(master, 3000, 940, .05, .24)
      transient(master, 1360, 580, .052, .16, .002, .032)
    }
    lastLight = self.light

    const danger = spider && stage !== 6 ? clamp(threat || 0) : 0
    const speed = Math.max(0, self.speed || 0)
    if (speed > .18 && stage !== 6) {
      stride += Math.min(.12, dt) * speed
      if (stride >= Math.min(1.45, .68 + .135 * speed)) {
        stride = 0
        foot *= -1
        const boot = stereo(foot * .17)
        const weight = random(.65, .9) + Math.min(.48, speed * .07)
        transient(boot, 153, 53, .18, .22 * weight, .008, 0, 1, true)
        transient(boot, 840, 116, .24, .32 * weight, .005)
        transient(boot, random(2100, 3700), 780, .13, .17 * weight, .013, .043)
      }
    } else stride = .36

    if (spider && stage !== 6) {
      const dx = spider.x - self.x, dz = spider.z - self.z
      const range = Math.max(.1, Math.hypot(dx, dz))
      const pan = (Math.cos(self.yaw) * dx - Math.sin(self.yaw) * dz) / range
      const facing = -(Math.sin(self.yaw) * dx + Math.cos(self.yaw) * dz) / range
      const closing = spider.mode === 'lunge'
      const chasing = closing || spider.mode === 'hunt'
      const weight = (.14 + .84 * danger) * (spider.mode === 'retreat' ? .44 : 1)
      if (now >= tickAt) ramp(legs.pan, pan * .95, .036)
      if (now >= crawlAt && spider.mode !== 'freeze' && spider.mode !== 'reveal') {
        // Two groups of legs land in quick uneven clusters on the wet floor.
        crawlAt = now + (chasing ? random(.12, .21) : random(.26, .58))
        for (let i = 0; i < 4; i++) {
          const delay = i * random(.017, .035)
          const high = random(2500, 3950) * (1 + facing * .36)
          const amp = weight * random(.22, .55)
          transient(legs, high, 830, .063, amp, .001, delay, 2)
          transient(legs, 340, 90, .096, amp * .85, .004, delay)
        }
        if (Math.random() < .44) transient(legs, 630, 1800, .23, weight * .23, .06, .025, 3)
      }
      if ((closing && lastMode !== 'lunge' || spider.attack > .64 && lastAttack <= .64) && now > biteAt) {
        biteAt = now + .75
        transient(legs, 380, 3400, .48, .63, .096)
        transient(legs, 970, 125, .7, .7, .13, .042, 3)
        clunk(legs, .91, .18)
      }
      if (spider.mode === 'reveal' && lastMode !== 'reveal') {
        transient(legs, 1940, 260, .81, .46, .06, .1, 2)
        clunk(legs, .88, .58)
        transient(legs, 390, 2300, .38, .52, .066, 1.68)
        for (let i = 0; i < 12; i++) {
          transient(legs, random(1700, 3900), 430, .1, random(.13, .38), .003, 2.02 + i * .074)
        }
      }
      if (danger > .45 && now >= pulseAt) {
        pulseAt = now + .98 - .56 * danger
        transient(master, 94, 44, .23, .26 * danger, .024, 0, 1, true)
        transient(master, 82, 43, .15, .15 * danger, .015, .13, 1, true)
      }
    }
    lastMode = spider?.mode
    lastAttack = spider?.attack || 0
    if (now < tickAt) return
    tickAt = now + .04
    const powered = stage < 2 || stage === 4 || stage === 5
    const operating = powered && stage !== 5
    const piston = .5 + .5 * Math.sin(t * 5.4 + Math.sin(t * .51))
    ramp(motor.src.frequency, operating ? 58 + 3 * piston : 25, .17)
    ramp(motor.gain, operating ? .067 + .044 * piston : 0, .18)
    ramp(ballast.gain, powered ? random(.013, .028) : 0, .035)
    ramp(ducts.gain, stage === 6 ? .048 : operating ? .31 : .17)
    ramp(ducts.filter.frequency, 140 + 49 * Math.sin(t * .57) + 32 * piston)
    ramp(breath.gain, danger * (.05 + .18 * Math.max(0, Math.sin(t * 4.8))))
    ramp(breath.filter.frequency, 480 + 210 * Math.sin(t * 4.8 + .9))

    if (stage === 6) return
    if (now > dripAt) {
      const pipe = stereo(random(-.95, .95))
      const size = random(480, 1190)
      const amp = random(.05, .13)
      transient(pipe, size, size * 1.86, .085, amp, .003, 0, 1, true)
      transient(pipe, 4800, 1200, .15, amp, .004)
      if (Math.random() < .36) transient(pipe, size * 1.3, size * 2.07, .065, amp * .6, .003, .13, 1, true)
      dripAt = now + random(1.2, 4.7)
    }
    if (now > pipeAt) {
      const shell = stereo(random(-1, 1))
      clunk(shell, random(.22, .46))
      transient(shell, 319, 180, 1.41, .22, .16, .016, 9)
      pipeAt = now + random(6, 16)
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    document.removeEventListener('visibilitychange', quietHidden)
    ctx?.close().catch(() => {})
    ctx = master = room = noise = motor = ballast = ducts = breath = legs = null
  }

  return { enable, update, dispose }
}
