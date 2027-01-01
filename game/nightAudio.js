// Quiet, finite sounds separated by silence. No running oscillators or audio loops.
export function createNightAudio(state) {
  let ctx, master, noise, disposed = false, audible = false
  let stageBefore, lightBefore, downBefore, lastX, lastZ, spiderX, spiderZ
  let step = 0, side = 1, rainAt = .5, creakAt = 9, brushAt = 0, hushUntil = 0
  const random = (lo,hi) => lo + Math.random() * (hi-lo)
  const muted = () => state.settings?.sound === false
  function quiet() {
    if (ctx && document.hidden) {
      master.gain.setTargetAtTime(0, ctx.currentTime, .009)
      audible = false
    }
  }
  function enable() {
    if (disposed || muted() || !globalThis.AudioContext) return
    try {
      if (!ctx) {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.gain.value = 0
        // A gentle, absolute peak ceiling, even if several impacts overlap.
        const ceiling = ctx.createWaveShaper()
        ceiling.curve = Float32Array.from({length:2049}, (_,i) => .23*Math.tanh((i/1024-1)/.23))
        master.connect(ceiling).connect(ctx.destination)
        noise = ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i=0;i<samples.length;i++) samples[i] = random(-1,1)
        document.addEventListener('visibilitychange',quiet)
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(()=>{})
    } catch { dispose() }
  }

  // Sweep a narrow piece of room noise with a soft attack and a short decay.
  function sound(pan,from,to,duration,gain,attack,delay=0,q=.65) {
    const time = ctx.currentTime+delay
    const source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(from,time)
    filter.frequency.exponentialRampToValueAtTime(to,time+duration*.76)
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0,time)
    envelope.gain.linearRampToValueAtTime(gain,time+attack)
    envelope.gain.exponentialRampToValueAtTime(.000001,time+duration)
    const position = ctx.createStereoPanner()
    position.pan.value = Math.max(-1,Math.min(1,pan))
    source.connect(filter).connect(envelope).connect(position).connect(master)
    source.start(time,random(0,1.1))
    source.stop(time+duration)
  }

  function catchSound() {
    // A dry snap, a rush through the ears and the weight of the fall.
    sound(0,2400,550,.17,.46,.003)
    sound(-.45,560,3000,.26,.24,.043)
    sound(.45,1800,490,.33,.26,.035,.024)
    sound(0,290,63,.61,.77,.028,.038,.48)
    sound(0,630,105,.48,.31,.018,.13)
  }

  function update(dt,t,stage,self,spider,threat) {
    if (!ctx || disposed || !self) return
    const now = ctx.currentTime
    const active = !muted() && !state.paused && !document.hidden && ctx.state === 'running'
    if (active !== audible) {
      audible = active
      master.gain.setTargetAtTime(active ? .65 : 0,now,active ? .06 : .009)
    }

    const caught = self.down && downBefore === false
    const switched = stageBefore !== undefined && stageBefore !== stage
    const clicked = lightBefore !== undefined && lightBefore !== self.light
    downBefore = !!self.down
    stageBefore = stage
    lightBefore = self.light
    const travel = lastX == null ? 0 : Math.hypot(self.x-lastX,self.z-lastZ)
    const skitter = !spider || spiderX == null ? 0 : Math.hypot(spider.x-spiderX,spider.z-spiderZ)
    lastX = self.x
    lastZ = self.z
    spiderX = spider?.x
    spiderZ = spider?.z
    if (!active) return
    if (caught) {
      catchSound()
      hushUntil = now+1.6
      step = 0
    }
    if (self.down || now < hushUntil) return

    if (switched) {
      sound(.14,930,270,.16,.123,.006)
      sound(.12,670,210,.12,.068,.004,.096)
    } else if (clicked) {
      sound(.18,1900,810,.063,.067,.002)
    }
    if (stage === 6) return

    // Quiet heels followed by the drag of a shoe across carpet.
    if (travel > .0001 && travel < .75 && self.speed > .1) {
      step += travel
      if (step > Math.min(1.35,.65+.115*self.speed)) {
        step = 0
        side *= -1
        const weight = random(.86,1.08)*Math.min(1.2,.64+self.speed*.105)
        sound(side*.12,190,80,.25,.165*weight,.018)
        sound(side*.16,random(580,970),265,.19,.049*weight,.03,.034)
      }
    } else step = Math.min(.32,step)

    // Short irregular clusters of rain on a distant pane, then quiet again.
    if (now > rainAt) {
      const pan = random(-.8,.8)
      sound(pan,670,510,2.7,.015,.81)
      const drops = Math.floor(random(3,10))
      for (let i=0;i<drops;i++) {
        sound(pan+random(-.2,.2),random(1000,2700),740,random(.05,.14),
          random(.009,.025),.003,random(0,1.8),1.8)
      }
      rainAt = now+random(3.2,8.8)
    }
    if (now > creakAt) {
      const pan = random(-.92,.92)
      sound(pan,310,215,.73,.067,.09,0,5)
      sound(pan,590,390,.44,.055,.075,.11,9)
      sound(pan,405,240,.23,.052,.009,.49)
      creakAt = now+random(15,32)
    }

    // The spider is silent unless its feet actually travel close to the listener.
    if (spider && spider.mode !== 'freeze' && threat > .52 &&
        skitter > Math.max(.001,.22*dt) && skitter < .7 && now > brushAt) {
      const dx = spider.x-self.x, dz = spider.z-self.z
      const pan = (Math.cos(self.yaw)*dx-Math.sin(self.yaw)*dz)/Math.max(.01,Math.hypot(dx,dz))
      const amount = (spider.mode === 'stalk' ? .019 : .048) * threat
      sound(pan,1180,460,.21,amount,.032)
      sound(pan,690,320,.12,amount*.66,.012,.083)
      brushAt = now+random(2.4,5.3)
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    document.removeEventListener('visibilitychange',quiet)
    ctx?.close().catch(()=>{})
    ctx = master = noise = null
  }
  return {enable,update,dispose}
}
