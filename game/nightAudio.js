// Night Shift uses the recorded effects in audio/night.json. The shared mixer
// owns the context and master volume; only the rain and CCTV need loop voices.
export function createNightAudio(state, sfx) {
  const bank = sfx.bank('night')
  const random = (lo, hi) => lo + Math.random() * (hi - lo)
  const play = (name, gain, rate = 1, pan = 0, delay = 0) =>
    bank.play(name, {gain, rate, pan, delay})
  const tracks = [{stride:0, side:1}, {stride:0, side:-1}]
  let stageBefore, webBefore, lightBefore, downBefore, lastSteps, spiderX, spiderZ
  let nextCreak = 10, nextBrush = 0, quietUntil = 0, time = 0, reviewing = false
  let disposed = false
  function silenceHidden() {
    if (!document.hidden) return
    bank.stop('window', .06)
    bank.stop('monitor', .06)
    reviewing = false
  }
  document.addEventListener('visibilitychange', silenceHidden)

  function direction(self, dx, dz) {
    return Math.max(-1, Math.min(1,
      (Math.cos(self.yaw)*dx - Math.sin(self.yaw)*dz) / Math.max(.05, Math.hypot(dx,dz))))
  }

  function walk(track, p, self, active) {
    const travel = !p || track.x == null ? 0 : Math.hypot(p.x-track.x,p.z-track.z)
    const landed = track.grounded === false && p?.grounded
    const lift = track.grounded && p?.grounded === false
    const shifted = p && track.crouch != null && track.crouch !== p.crouch
    const switched = p && track.light != null && track.light !== p.light
    track.crouch = p?.crouch
    track.light = p?.light
    track.x = p?.x
    track.z = p?.z
    track.grounded = p?.grounded
    if (!active || !p || p.down || travel > 1.25) {
      track.stride = 0
      return
    }
    const distance = Math.hypot(p.x-self.x,p.z-self.z)
    const spatial = p === self ? 1 : .72 * Math.max(0, 1-distance/10) ** 1.8
    if (spatial === 0) return
    const pan = p === self ? 0 : direction(self,p.x-self.x,p.z-self.z)
    if (lift || shifted) play('rustle', spatial*(lift?.22:.11), lift?1.14:.89, pan)
    if (p!==self && switched) play(p.light?'switchOn':'switchOff',spatial*.21,1,pan)
    if (p.grounded===false) { track.stride=0; return }
    const speed = p.speed || 0
    if (travel > .001 && speed > .1) track.stride += travel
    // Partner poses arrive at 20 Hz. Preserve distance between packets.
    else if (speed<.1) track.stride = Math.min(.31, track.stride)
    if (!landed && track.stride < (p.crouch ? .83 : .66+.113*speed)) return
    track.stride = 0
    track.side *= -1
    const side = p === self ? track.side*.12 : pan
    const level = spatial * (landed ? 1.12 : p.crouch ? .24 : speed > 3.55 ? .97 : .73)
    const rate = random(.92,1.065) * (p.crouch ? .88 : 1)
    play('step' + (track.side > 0 ? 1 : Math.random()<.5 ? 2 : 3), level*.55, rate, side)
    play('weight', level*(landed ? .39 : .13), rate*.91, side, .01)
    if (landed || speed > 3.55) play('rustle', .11*level, rate, pan, .03)
  }

  function station(stage) {
    switch (stage) {
      case 1: // Insert the time card and stamp it.
        play('card', .28)
        play('punch', .51, .8, 0, .17)
        play('lock', .31, .78, 0, .19)
        break
      case 2: play('knob', .35, .93); break
      case 3: play('key', .39, 1.08); break
      case 4:
        play('key', .3, .82)
        play('lock', .44, .81, 0, .19)
        play('scan', .11, .84, 0, .47)
        break
      case 5: play('card', .37, .95); break
      case 6:
        play('card', .31)
        play('scan', .18, 1, 0, .15)
        play('bell', .26, .93, 0, .48)
        play('elevator', .46, .91, 0, .92)
        break
    }
  }

  let weaving=false
  function update(dt, t, stage, self, spider, threat, steps, partner) {
    if (disposed || !self) return
    const active = !state.paused && !document.hidden && state.settings?.sound !== false
    const caught = self.down && downBefore === false
    const switched = lightBefore != null && self.light !== lightBefore
    const snared = self.webbed && webBefore === false
    const changed = stageBefore != null && stage !== stageBefore
    const planted = lastSteps != null && steps > lastSteps
    const moved = spider && spiderX != null ? Math.hypot(spider.x-spiderX,spider.z-spiderZ) : 0
    lastSteps = spider ? steps : undefined
    spiderX = spider?.x
    spiderZ = spider?.z
    stageBefore = stage
    lightBefore = self.light
    webBefore = !!self.webbed
    downBefore = !!self.down
    if (active) time += dt

    if (active && caught) {
      // One short attack on the local capture frame, followed by silence.
      play('snap', .36, .76)
      play('shriek', .43, .83)
      play('growl', .55, .94, 0, .038)
      play('weight', .41, .72, 0, .14)
      quietUntil = time+1.7
    }
    const free = active && !self.down && time >= quietUntil
    const inside = free && stage < 6
    walk(tracks[0], self, self, inside)
    walk(tracks[1], partner, self, inside)
    if (inside) {
      bank.loop('window','rain',{gain:.04+.012*Math.sin(time*.38), rate:.94, pan:.22, fade:.45})
    } else bank.stop('window',.15)
    const cctv = inside && stage === 2 && state.shift?.review > 0
    if (cctv) {
      bank.loop('monitor','hiss',{gain:.038, rate:.94, pan:0, fade:.07})
    } else if (reviewing) {
      bank.stop('monitor',.045)
      if (inside && stage === 2) play('knob', .18, .79)
    }
    reviewing = cctv
    if (!free) return
    if (changed) station(stage)
    if (!inside) return
    if (spider?.mode==='weave' && !weaving && threat>.3)
      play('silk',.13*threat,.8,direction(self,spider.x-self.x,spider.z-self.z))
    weaving=spider?.mode==='weave'
    if (switched) play(self.light ? 'switchOn' : 'switchOff', .25, random(.96,1.06))
    if (snared) {
      play('silk', .35, .67)
      play('rustle', .23, .73, 0, .06)
      play('snap', .31, 1.03, 0, .24)
    }
    if (time > nextCreak && !cctv && threat < .36) {
      play('creak', random(.056,.091), random(.71,.96), random(-.92,.92))
      nextCreak = time + random(16,31)
    }
    // A planted foot is audible only when the body is also moving nearby.
    if (!spider || !planted || spider.mode === 'freeze' || time < nextBrush ||
        moved < Math.max(.0005,.06*dt) || moved > .75) return
    const dx = spider.x-self.x, dz = spider.z-self.z
    const distance = Math.hypot(dx, dz, (spider.y || 0) - (self.y || 0))
    if (distance >= 3.8) return
    const stealth = spider.mode === 'stalk'
    const gain = (stealth ? .14 : .29) * (1-distance/3.8) ** .8
    const pan = direction(self,dx,dz)
    play('weight',gain,random(.7,.86),pan)
    play('rustle',gain*.58,random(1,1.26),pan,.027)
    nextBrush = time + (stealth ? random(.9,1.85) : random(.36,.66))
  }

  return {
    enable: () => { if (!disposed) bank.enable() },
    update,
    dispose() {
      if (disposed) return
      disposed = true
      document.removeEventListener('visibilitychange', silenceHidden)
      bank.dispose()
    }
  }
}
