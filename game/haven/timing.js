// Song milliseconds at the boundary. Integer microseconds inside, including
// on the server and during replay. Rendering never advances a note by a delta.
export const defaultRules = Object.freeze({
  version: 1,
  windows: Object.freeze({ perfect: 22, great: 50, good: 100 }),
  commitMs: 700,
  graceMs: 40
})

function check(ok, message) {
  if (!ok) throw new RangeError(message)
}
function us(ms) {
  check(Number.isFinite(ms) && Math.abs(ms) < 1e10, 'Invalid song timestamp')
  return Math.round(ms * 1000) || 0
}
function rules(options) {
  const {perfect, great, good} = {...defaultRules.windows, ...options.windows}
  const commitMs = options.commitMs ?? defaultRules.commitMs
  const graceMs = options.graceMs ?? defaultRules.graceMs
  check(us(perfect) > 0 && us(perfect) < us(great) && us(great) < us(good) &&
    good <= 300, 'Expected increasing positive timing windows in milliseconds')
  check(us(graceMs) >= 0 && us(commitMs) >= 600000 && graceMs <= 100,
    'Invalid commitment or input grace period')
  return {version: defaultRules.version, windows:{perfect,great,good}, commitMs, graceMs}
}

const points = {perfect:10, great:8, good:5, miss:0}
function grade(accuracy) {
  if (accuracy === 1) return 'SS+'
  if (accuracy >= .98) return 'SS'
  if (accuracy >= .95) return 'S'
  if (accuracy >= .9) return 'A'
  if (accuracy >= .8) return 'B'
  if (accuracy >= .7) return 'C'
  return accuracy >= .6 ? 'D' : 'F'
}

// An editor can change a local arrangement in place. This lightweight
// checksum catches stale replays even if the chart version did not change.
// It is not a signature. Servers have to supply the trusted chart and rules.
export function chartInfo(chart) {
  const ratio=chart.staminaRatio ?? .8
  check(Number.isFinite(ratio) && ratio>=.5 && ratio<=1, 'Invalid chart stamina ratio')
  const staminaRatio=Math.round(ratio*1000000)/1000000
  let hash=2166136261
  const mix=value=>{
    hash=Math.imul(hash ^ value,16777619)
    hash=Math.imul(hash ^ Math.floor(value/4294967296),16777619)
  }
  mix(chart.keys)
  mix(chart.duration == null ? -1 : us(chart.duration))
  mix(Math.round(staminaRatio*1000000))
  for (const n of chart.notes) {
    mix(us(n.time))
    mix(n.end==null ? -1 : us(n.end))
    mix(n.lane+(n.defense ? 8 : 0))
  }
  return {
    chartId:chart.id ?? null, chartVersion:chart.version ?? null, keys:chart.keys, staminaRatio,
    chartChecksum:(hash>>>0).toString(16).padStart(8,'0'),
    weapon:chart.weapon ?? null, practice:!!chart.practice,
    seed:chart.seed ?? null, generatorVersion:chart.generatorVersion ?? chart.algorithmVersion ?? null,
    modifiers:chart.modifiers ?? null
  }
}

function compile({keys, notes, duration}) {
  check(Number.isInteger(keys) && keys >= 4 && keys <= 7, 'Expected 4 to 7 lanes')
  check(Array.isArray(notes) && notes.length, 'No notes in chart')
  const lanes = Array.from({length:keys}, () => [])
  let total=0, strength=0, previous=-1, last=0
  const heads = notes.map((n,index) => {
    const time=us(n.time), end=n.end == null ? null : us(n.end)
    check(time >= 0 && time >= previous, 'Notes must be sorted by song time')
    check(end == null || end > time, 'Invalid hold length')
    check(Number.isInteger(n.lane) && n.lane >= 0 && n.lane < keys, 'Invalid note lane')
    const list=lanes[n.lane], prev=list.at(-1)
    check(!prev || (prev.end ?? prev.time) < time, 'Overlapping notes in a lane')
    const note = {time, end, index, lane:n.lane, defense:!!n.defense}
    list.push(note)
    previous=time
    last=Math.max(last, end ?? time)
    const units=end == null ? 1 : 2
    total+=units
    strength+=units*(note.defense ? 4 : 10)
    return note
  })
  check(duration == null || us(duration) >= last, 'Notes extend beyond the chart')
  return {lanes, heads, total, strength, last, duration:duration == null ? last : us(duration)}
}

// SP is measured by the song time at which the pool will next be full.
// This preserves fractional regeneration even when two casts straddle
// a fractional millisecond. Never add a frame delta to the pool.
const pointUs=500000, cost=40*pointUs, capacity=100*pointUs
const span=10000000, windup=700000
function equipped(mask) {
  check(Number.isInteger(mask) && mask>=0 && mask<=15,'Invalid arts mask')
  return mask
}
function reserve(mask,stop,previous,slot,t) {
  if (!Number.isInteger(slot) || slot<0 || slot>3 || !(mask & (1<<slot)) ||
      t<0 || t>=stop || previous && t<previous.t+span) return
  const full=Math.max(t,previous?.full??0)+cost
  if (full-t<=capacity) return {slot,t,full}
}
function after(rows,t) {
  let lo=0,hi=rows.length
  while (lo<hi) {
    const mid=(lo+hi)>>>1
    if (rows[mid].t<=t) lo=mid+1
    else hi=mid
  }
  return lo
}

export function createJudge(chart, options={}) {
  const config=rules(options)
  const {lanes, heads, total, strength, last, duration}=compile(chart)
  const metadata=chartInfo(chart)
  const mask=equipped(options.arts===undefined?0:options.arts)
  // A relic changes combat work, never the authored stamina target or the
  // timing score. The IDs are part of the replay format.
  const {relic=0}=options
  check(Number.isInteger(relic) && relic>=0 && relic<=3,'Invalid relic')
  const clapper=relic===1, needle=relic===2, ratchet=relic===3
  const guardWork=clapper ? 3 : ratchet ? 6 : 4
  const stop=mask && chart.finalImpact!=null ? us(chart.finalImpact) : last
  const schedule=[],casts=[],gains=[]
  function artsAt(ms) {
    const t=us(ms),uses=after(schedule,t)
    const art=schedule[uses-1],earned=gains[after(gains,t)-1]
    const sp=art?100-Math.ceil(Math.max(0,art.full-t)/pointUs):100
    const start=art?art.t/1000:0, until=art?(art.t+span)/1000:0
    const active=art && t<art.t+span && !(art.slot===0 && earned?.spent>=art.t) ? art.slot : -1
    return {sp,mask,active,until,start,uses,ghosts:earned?.ghosts??0,bonus:earned?.bonus??0}
  }
  function cast(slot,ms) {
    if (finished || !mask || !Number.isFinite(ms) || ms<0 || ms>=1e10) return false
    const t=us(ms),i=after(schedule,t)
    const art=reserve(mask,stop,schedule[i-1],slot,t)
    if (!art) return false
    // An earlier browser event can arrive after a later one. Only accept
    // the insertion if every already granted cast can still be honored.
    const edits=[]
    let previous=art
    for (let k=i;k<schedule.length;k++) {
      const later=schedule[k]
      previous=reserve(mask,stop,previous,later.slot,later.t)
      if (!previous) return false
      if (previous.full===later.full) break
      edits.push(previous)
    }
    schedule.splice(i,0,art)
    for (let j=0;j<edits.length;j++) schedule[i+1+j]=edits[j]
    casts.splice(i,0,Object.freeze({slot,time:t/1000,until:(t+span)/1000}))
    journal(t,-1-slot,1)
    return true
  }
  const staminaTarget=Math.ceil(strength*10*Math.round(metadata.staminaRatio*1000000)/1000000)
  const commit=us(config.commitMs), grace=us(config.graceMs)
  const tap = Object.values(config.windows).map(us)
  const tail = tap.map(window => Math.round(window*1.25))
  const down = new Uint8Array(lanes.length), cursor = new Uint32Array(lanes.length)
  const states = new Array(heads.length)
  const inputs=[], events=[], changes=[], checkpoints=[]
  const stats={}
  const baseDamage=Math.max(3, Math.min(14, Math.ceil(100/(total*.12))))
  const damage=clapper ? Math.max(1,baseDamage-1) : ratchet ? baseDamage+1 : baseDamage
  let horizon=null, finished=false, earned, work, guarding, recovered, prior

  function reset() {
    down.fill(0)
    cursor.fill(0)
    states.fill('pending')
    events.length=changes.length=gains.length=0
    earned=work=recovered=0
    guarding=false
    Object.assign(stats,{
      total, judged:0, combo:0, maxCombo:0, misses:0,
      accuracy:1, score:0, counts:{perfect:0,great:0,good:0,miss:0},
      early:0, late:0, grade:'—', fullCombo:false,
      hp:100, stamina:100, damageDealt:0, damageTaken:0, damageAvoided:0
    })
  }
  reset()

  // Retain one small checkpoint per 128 edges. A burst of OS events after
  // a render stall should cost about the same late in a song as at its start.
  // Only the changed note states need to be undone, in reverse order.
  function checkpoint(count) {
    if (count%128) return
    checkpoints.push({
      count, eventCount:events.length, changeCount:changes.length, gainCount:gains.length,
      earned, work, guarding, recovered, down:down.slice(), cursor:cursor.slice(),
      stats:{...stats,counts:{...stats.counts}}
    })
  }
  function rewind(index,time) {
    while (checkpoints.length) {
      const snap=checkpoints.at(-1)
      if (snap.count<=index && !(events[snap.eventCount-1]?.time>time/1000)) break
      checkpoints.pop()
    }
    const snap=checkpoints.at(-1)
    prior=new Map()
    while (events.length>(snap?.eventCount??0)) {
      const e=events.pop()
      const release=e.phase==='release'
      prior.set(e.index*2+Number(release),e)
      states[e.index]=release ? 'held' : 'pending'
    }
    if (!snap) { reset(); return 0 }
    changes.length=snap.changeCount
    gains.length=snap.gainCount
    earned=snap.earned
    work=snap.work
    guarding=snap.guarding
    recovered=snap.recovered
    down.set(snap.down)
    cursor.set(snap.cursor)
    Object.assign(stats,snap.stats,{counts:{...snap.stats.counts}})
    return snap.count
  }

  // Decisions are time-stamped by the musical event causing them. A hold's
  // head commits its entire body, including its release. Forced phrases stay
  // red independent of initiative. Chords cross the boundary together.
  function defense(index) {
    const n=heads[index]
    if (!n || n.defense) return !!n
    let low=0, high=changes.length
    while (low<high) {
      const mid=(low+high)>>>1
      if (changes[mid] <= n.time) low=mid+1
      else high=mid
    }
    return low%2===1
  }
  function resolve(n, time, reason) {
    const {index,lane,end}=n
    const release=states[index]==='held'
    const target=release ? end : n.time
    const phase=release ? 'release' : end == null ? 'tap' : 'head'
    const delta=time-target, offset=Math.abs(delta)
    const [perfect,great,good]=release ? tail : tap
    const result = reason!=='input' || offset>good ? 'miss'
      : offset<=perfect ? 'perfect' : offset<=great ? 'great' : 'good'
    const missed=result==='miss', red=defense(index)
    const held=phase==='head' && !missed
    states[index]=held ? 'held' : missed ? 'miss' : 'hit'
    if (!held) cursor[lane]++

    // A missed head also loses the release's possible points, without a
    // second automatic hit to HP. A successfully started hold scores twice.
    const weight=missed && phase==='head' ? 2 : 1
    const value=points[result]*weight
    const oldHp=stats.hp, oldStamina=stats.stamina
    // Only initiative and stamina depend on arts. The original grade,
    // accuracy, combo, HP cost and authored guard passages are inviolate.
    const art=mask?schedule[after(schedule,time)-1]:null
    const slot=art && time<art.t+span ? art.slot : -1
    const lastGain=gains.at(-1)
    const ghost=missed && slot===0 && !(lastGain?.spent>=art.t)
    // Riposte brings a perfect guard up to a normal strike. Overclock
    // adds its original bonus independently of the Sail Needle.
    const bonus=slot===2 && !red && time>=art.t+windup ? value*1.5 :
      slot===3 && red && result==='perfect' ? value*(10-guardWork) : 0
    if (ghost || bonus) gains.push({t:time,spent:ghost?time:lastGain?.spent,
      ghosts:(lastGain?.ghosts??0)+Number(ghost),bonus:(lastGain?.bonus??0)+bonus})
    stats.counts[result]++
    stats.judged+=weight
    if (missed) {
      stats.misses++
      stats.combo=0
      if (red) stats.hp=Math.max(0,stats.hp-damage)
      if (!ghost) {
        if (!guarding) changes.push(time+commit)
        guarding=true
        recovered=0
      }
    } else {
      if (delta<0) stats.early++
      if (delta>0) stats.late++
      stats.maxCombo=Math.max(stats.maxCombo,++stats.combo)
      if (red) {
        stats.damageAvoided+=damage
        if (guarding && target>=changes.at(-1) && ++recovered===2) {
          changes.push(time+commit)
          guarding=false
        }
      }
      // Parrying adds a smaller measure of stagger. Normalize by the
      // authored arrangement, so a defense-heavy song is still beatable.
      const strikeWork=needle ? (result==='perfect' ? 11 : 8) : 10
      work+=value*(red ? guardWork : strikeWork)+bonus
      stats.stamina=work>=staminaTarget ? 0 : Math.max(.01,Math.round(10000*(1-work/staminaTarget))/100)
    }
    earned+=value
    stats.accuracy=earned/(stats.judged*10)
    stats.score=Math.round(100000*earned/total)
    stats.fullCombo=stats.judged===total && stats.misses===0
    stats.grade=grade(stats.accuracy)
    stats.damageDealt=Math.round((100-stats.stamina)*100)/100
    stats.damageTaken=100-stats.hp
    const event = {index, lane, phase, defense:red, grade:result, reason,
      target:target/1000, time:time/1000, delta:delta/1000, combo:stats.combo,
      weight, earned:value/10, damageTaken:oldHp-stats.hp,
      damageDealt:Math.round((oldStamina-stats.stamina)*100)/100}
    if (ghost) event.ghost=true
    if (bonus) event.bonus=bonus
    events.push(event)
    const old=prior?.get(index*2+Number(release))
    if (!old || old.time!==event.time || old.grade!==result || old.defense!==red)
      options.onJudge?.(event)
    return event
  }

  // Each lane is a queue. Merge just its next deadline with the others,
  // so no frame scans the whole chart, even after a long pause.
  function expire(until) {
    for (;;) {
      let next, deadline=Infinity
      // On dense charts a hold's wider release window can outlast the
      // following tap's deadline. That tap cannot expire *before* the
      // release which unblocked it, even when a single frame crosses both.
      const previous=events.at(-1)
      const floor=previous ? us(previous.time) : -Infinity
      for (let lane=0; lane<lanes.length; lane++) {
        const n=lanes[lane][cursor[lane]]
        if (!n) continue
        const at=Math.max(floor,(states[n.index]==='held' ? n.end+tail[2] : n.time+tap[2])+1)
        if (at<deadline) { next=n; deadline=at }
      }
      if (!next || deadline>until) return
      resolve(next,deadline,'timeout')
    }
  }
  function feed([time,lane,pressed]) {
    expire(time)
    if (lane<0) return
    if (down[lane]===pressed) return null
    down[lane]=pressed
    const list=lanes[lane]
    let n=list[cursor[lane]]
    if (!n) return null
    if (!pressed) {
      if (states[n.index]!=='held') return null
      return resolve(n,time,time<n.end-tail[2] ? 'early-release' : 'input')
    }
    // Nearest playable head wins a dense jack. Do not drag the rest of the
    // run one note behind when a player has skipped a single strike.
    while (cursor[lane]+1<list.length) {
      const later=list[cursor[lane]+1]
      if (Math.abs(time-later.time)>=Math.abs(time-n.time)) break
      resolve(n,time,'skipped')
      n=later
    }
    return time<n.time-tap[2] ? null : resolve(n,time,'input')
  }
  function input(lane,timeMs,pressed) {
    check(Number.isInteger(lane) && lane>=0 && lane<lanes.length,'Invalid input lane')
    if (finished) return null
    return journal(us(timeMs),lane,pressed)
  }
  function journal(time,lane,pressed) {
    const sample=[time,lane,pressed]
    horizon=horizon===null ? time : Math.max(horizon,time)
    // At exactly the same microsecond a cast precedes lane events and
    // timeout judgements, even if they were displayed by an earlier frame.
    const before=lane<0?time-1:time
    const stale = inputs.at(-1)?.[0]>before || events.at(-1)?.time>before/1000
    if (!stale) {
      inputs.push(sample)
      const event=feed(sample)
      checkpoint(inputs.length)
      return event
    }
    // A frame can run before the browser dispatches an earlier key event.
    // Keep authoritative results equivalent to chronological input delivery.
    // Avoid replaying effects for past strikes when recovering a late input.
    let index=inputs.length
    while (index && inputs[index-1][0]>before) index--
    inputs.splice(index,0,sample)
    let result
    try {
      for (let i=rewind(index,before);i<inputs.length;i++) {
        const item=inputs[i]
        const event=feed(item)
        checkpoint(i+1)
        if (item===sample) result=event
      }
      expire(horizon-grace)
    } finally { prior=null }
    return result
  }
  function advance(timeMs) {
    if (finished) return stats
    const time=us(timeMs)
    horizon=horizon===null ? time : Math.max(horizon,time)
    // Delay only timeout presentation. Actual press/release windows are
    // applied at input time, with no delay or per-frame quantization.
    expire(horizon-grace)
    return stats
  }
  function finish() {
    if (!finished) {
      horizon=Math.max(horizon??0,duration,last+tail[2]+1)
      expire(horizon)
      finished=true
    }
    return stats
  }
  function releaseAll(timeMs) {
    for (let lane=0;lane<lanes.length;lane++) if (down[lane]) input(lane,timeMs,0)
  }
  function replay() {
    return {
      ...config, windows:{...config.windows}, ...metadata, time:horizon==null ? null : horizon/1000,
      ...(mask?{arts:mask}:{}),...(relic?{relic}:{}),
      finished, inputs:inputs.map(([t,lane,value])=>[t/1000,lane,value])
    }
  }
  return {
    press:(lane,ms)=>input(lane,ms,1), release:(lane,ms)=>input(lane,ms,0),
    advance, finish, releaseAll, status:index=>states[index], defense, stats,
    events, replay, cast, casts, artsAt,
    get changesMs() { return changes.map(t=>t/1000) },
    // Preserve uncapped contribution for cooperative stamina scaling.
    get work() { return work },
    get staminaTarget() { return staminaTarget }
  }
}

function verify(chart,record) {
  check(record?.version===defaultRules.version &&
    Object.entries(chartInfo(chart)).every(([key,value]) =>
      JSON.stringify(record[key])===JSON.stringify(value)), 'Incompatible replay')
  check(['perfect','great','good'].every(key=>Number.isFinite(record.windows?.[key])) &&
    record.graceMs!=null && record.commitMs!=null &&
    typeof record.finished==='boolean' && Array.isArray(record.inputs),'Invalid replay')
  const end=record.time===null ? -Infinity : us(record.time)
  const mask=record.arts===undefined ? 0 : equipped(record.arts)
  check(record.arts!==0,'Empty arts mask in replay')
  check(record.relic!==0,'Empty relic in replay')
  let previous=-Infinity,reservation,stop
  for (const sample of record.inputs) {
    check(Array.isArray(sample) && sample.length===3,'Invalid replay input')
    const [time,lane,value]=sample
    const t=us(time)
    check(t>=previous && t<=end && Number.isInteger(lane) && lane<chart.keys &&
      (value===0 || value===1),'Invalid replay sequence')
    if (lane<0) {
      stop??=chart.finalImpact==null ?
        chart.notes.reduce((last,n)=>Math.max(last,us(n.end??n.time)),0) : us(chart.finalImpact)
      reservation=reserve(mask,stop,reservation,-1-lane,t)
      check(value===1 && t>previous && time===t/1000 && reservation,'Invalid replay cast')
    }
    previous=t
  }
}

function playSample(judge,[time,lane,value]) {
  if (lane<0) check(judge.cast(-1-lane,time),'Invalid replay cast')
  else if (value) judge.press(lane,time)
  else judge.release(lane,time)
}

// Replay from physical edges, never saved scores. Ranked verification must
// independently compare the recorded rules with the allowed competition rules.
export function createPlayback(chart,record,options={}) {
  verify(chart,record)
  const judge=createJudge(chart,{...rules(record),arts:record.arts,relic:record.relic,onJudge:options.onJudge})
  let cursor=0
  function advance(timeMs) {
    const time=us(timeMs)
    while (cursor<record.inputs.length && us(record.inputs[cursor][0])<=time) {
      playSample(judge,record.inputs[cursor++])
    }
    return judge.advance(timeMs)
  }
  function finish() {
    if (record.time!==null) advance(record.time)
    return judge.finish()
  }
  return {advance,finish,status:judge.status,defense:judge.defense,stats:judge.stats,
    casts:judge.casts,artsAt:judge.artsAt,get changesMs(){return judge.changesMs},
    events:judge.events,replay:judge.replay}
}

export function replayJudge(chart,record,options={}) {
  verify(chart,record)
  const judge=createJudge(chart,{...rules(record),arts:record.arts,relic:record.relic,onJudge:options.onJudge})
  for (const sample of record.inputs) playSample(judge,sample)
  if (record.time!==null) judge.advance(record.time)
  if (record.finished) judge.finish()
  return judge
}
