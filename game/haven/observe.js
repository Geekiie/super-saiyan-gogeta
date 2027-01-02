// A solo performance is a world animation. Observers keep their own
// camera, movement and music. No chart data, inputs or rewards cross this wire.
const heads = new Map([['longsword',90], ['hammer',142], ['daggers',141]])
const poses = new Set(['playing','paused','rescue','ferry','retreat','defeat'])
const grades = new Set(['perfect','great','good','miss'])
const phases = new Set(['head','tap','release'])
const positive = n => Number.isSafeInteger(n) && n > 0
const interval = .75, timeout = 2.5

// Preserve the original four-key packet sizes. Extra lanes and new encounters
// identify themselves on every packet, including after a lost start.
function identity(msg,catalog) {
  const {id,version,keys=4} = msg
  if (keys!==4 && !(keys===5 && (id??'bellhart')==='bellhart' && [1,2].includes(version??1))) return
  if (id===undefined && version===undefined) return catalog?.opening??{id:'bellhart',version:1}
  if (catalog) return catalog.encounter(id,version)
  if (id==='bellhart' && version===2) return msg
  if (version===1 && (id==='bellhart'||id==='windray'||id==='dredger')) return msg
}
function wire({id,version},keys) {
  if (id==='bellhart' || id===undefined) return keys===5?{keys}:{}
  return {id,version}
}
function same(view,packet) {
  return (view.id??'bellhart')===(packet.id??'bellhart') && (view.version??1)===(packet.version??1) &&
    (view.keys??4)===(packet.keys??4)
}

function visual(event,keys=4) {
  const {lane,grade,defense,phase='tap'} = event ?? {}
  if (!Number.isInteger(lane) || lane<0 || lane>=keys || !grades.has(grade) ||
      typeof defense!=='boolean' || !phases.has(phase)) return
  const hit={lane,grade,defense,phase}
  if (event.ghost===true && grade==='miss') hit.ghost=true
  if (event.bonus===true && grade!=='miss' && (!defense || grade==='perfect')) hit.bonus=true
  return hit
}

// A spectator only needs the active seal and its animation age. Keep the
// player's key presses, SP, cooldown, equipment and actual damage private.
function seal(active,ms) {
  if (Number.isInteger(active) && active>=0 && active<4 && Number.isFinite(ms) && ms>=0 && ms<10000)
    return {active,ms:Math.floor(ms)}
}

// This pure allowlist is used on both sides of the socket. Construct a new
// packet even for the host. A position, name, file or score has no place here.
export function readPerformance(msg,catalog) {
  if (msg?.type!=='haven' || msg.op!=='performance') return
  const {run,seq,age,weapon,pose} = msg
  const kind=msg.kind==='scene'?msg.action:msg.kind
  const encounter=identity(msg,catalog)
  if (!positive(run) || !positive(seq) || !encounter) return
  if (msg.kind==='scene' && encounter.id==='bellhart') return
  const packet = {type:'haven',op:'performance',kind,run,seq,...wire(encounter,msg.keys)}
  if (kind==='stop') return packet
  if (kind==='strike') {
    const event = visual(msg.event,packet.keys)
    if (event) return {...packet,event}
  } else if (kind==='pose' && heads.has(weapon) && (!catalog || Object.hasOwn(encounter.heads,weapon)) && poses.has(pose) &&
             Number.isFinite(age) && age>=0 && age<=(encounter.id==='dredger'?140:120)) {
    const body={...packet,weapon,pose,age:Math.round(age*100)/100}
    const art=seal(msg.art?.active,msg.art?.ms)
    if (art && (pose==='playing'||pose==='paused')) body.art=art
    if(encounter.id==='dredger'&&Number.isFinite(msg.ms)&&msg.ms>=-10000&&msg.ms<=129000)
      body.ms=Math.round(msg.ms)
    return body
  }
}

function publicPose(plan,catalog) {
  // The caller may provide an already classified descriptor or pass its whole
  // launch plan. Practice is a mode on the plan. Alternate campaign charts
  // carry their own "practice" marker for record eligibility only.
  if (!plan || plan.local || plan.replay || plan.duet || plan.lesson || plan.practice ||
      plan.loop || plan.start || plan.end) return
  const c = plan.chart ?? plan
  const encounter=identity(c,catalog)
  if (!heads.has(c.weapon) || !encounter || (catalog && !Object.hasOwn(encounter.heads,c.weapon))) return
  const pose={weapon:c.weapon,...wire(encounter,c.keys)}
  if (!plan.chart && Object.keys(plan).every(k=>k==='weapon'||k==='id'||k==='version'||k==='keys')) return pose
  if (catalog) return catalog.campaignPlan(plan,encounter) && pose
  if (!c.local && !c.tutorial && c.id==='bellhart' && [1,2].includes(c.version) &&
      (c.keys===4||c.keys===5) && c.duration===66000 && c.finalImpact===(c.version===2?55012:55034) &&
      c.notes?.length===heads.get(c.weapon) && c.phrases?.length===10) return pose
}

export function createObserver(state,callbacks={}) {
  const now = callbacks.now ?? (()=>performance.now())
  const s = state.havenObserver ??= {mine:null,busy:false,other:null,last:0,seq:0,closed:0,connected:false}
  const owner = s.owner = {}
  const current = ()=>s.owner===owner
  const online = ()=>state.channel?.online && state.channel.peer
  let rebind = !!s.other
  if (s.other && !s.other.view.id) Object.assign(s.other.view,{id:'bellhart',version:1})

  function clear() {
    if (!s.other) return
    const {id,version}=s.other.view
    s.other = null
    rebind = false
    callbacks.end?.(id,version)
  }
  function disconnect() {
    s.connected = false
    s.last = s.seq = s.closed = 0
    clear()
  }
  function emit(kind,fields) {
    const a = s.mine
    if (!a || !online()) return false
    return state.channel.send({type:'haven',op:'performance',kind,run:a.run,seq:++a.seq,...wire(a,a.keys),...fields})
  }
  function pose() {
    const a = s.mine
    a.elapsed = 0
    a.sent = now()
    const sent = emit('pose',{...(a.id==='dredger'?{ms:a.ms}:{}),...(a.art&&{art:a.art}),
      age:Math.round(a.age*100)/100,weapon:a.weapon,pose:a.pose})
    s.connected = !!online() && sent!==false
  }
  function stop() {
    if (!current()) return
    if (s.mine) emit('stop')
    s.mine = null
    s.busy = false
  }
  function start(plan) {
    if (!current()) return false
    stop()
    clear()
    s.busy = true
    const descriptor = publicPose(plan,callbacks.catalog)
    if (!descriptor) return false
    const run = state.havenRun = (state.havenRun ?? 0)+1
    s.mine = {...descriptor,run,seq:0,age:0,pose:'playing',ended:false}
    pose()
    return true
  }
  function strike(hit) {
    if (!current() || !s.mine || s.mine.ended || hit?.remote || !online()) return false
    const event = visual({...hit,bonus:Number.isFinite(hit?.bonus)&&hit.bonus>0},s.mine.keys)
    if (!event) return false
    if (!s.connected || s.mine.pose==='paused') {
      s.mine.pose = 'playing'
      pose()
    }
    return emit('strike',{event})
  }
  function finish(won,survived=false,fullCombo=false) {
    if (!current() || !s.mine || s.mine.ended) return
    s.mine.ended = true
    s.mine.art = null
    s.mine.pose = won ? (fullCombo?'ferry':'rescue') : survived?'retreat':'defeat'
    pose()
  }

  function restore() {
    if (!rebind || !s.other) return
    rebind = false
    const v = s.other.view
    callbacks.begin?.(v.id,v.version)
    if (v.finished) callbacks.finish?.(v.won,v.survived)
  }
  function receive(msg) {
    if (!current()) return
    if (msg?.type==='peer' && msg.online===false) return disconnect()
    if (s.busy || !online()) return
    const m = readPerformance(msg,callbacks.catalog)
    if (!m || m.run<=s.closed || m.run<s.last || (m.run===s.last && m.seq<=s.seq)) return
    let b = s.other
    if (b?.run===m.run && !same(b.view,m)) return
    if (m.kind!=='pose') {
      if (m.kind==='stop') {
        s.closed = m.run
        return clear()
      }
      if (!b || b.run!==m.run) return
      s.seq = m.seq
      if (b.view.finished) return
      restore()
      b.received = now()
      b.elapsed = 0
      if (m.event.ghost && b.view.art?.active===0) delete b.view.art
      callbacks.strike?.(m.event)
      return
    }
    if (!b || b.run!==m.run) {
      clear()
      s.last = m.run
      b = s.other = {run:m.run,view:{id:m.id??'bellhart',version:m.version??1,weapon:m.weapon,age:m.age,finished:false}}
      if (m.keys===5) b.view.keys=5
      rebind = true
    }
    if (b.view.weapon!==m.weapon) return
    s.seq = m.seq
    b.received = now()
    b.elapsed = 0
    const v = b.view
    v.age = m.age
    if(m.ms!=null)v.ms=m.ms
    v.paused = m.pose==='paused'
    if (m.art && !v.finished) v.art={active:m.art.active,start:0,time:m.art.ms,until:10000}
    else delete v.art
    restore()
    if (!v.finished && !v.paused && m.pose!=='playing') {
      v.finished = true
      v.won = m.pose==='rescue' || m.pose==='ferry'
      v.fullCombo = m.pose==='ferry'
      v.survived = m.pose!=='defeat'
      callbacks.finish?.(v.won,v.survived)
    }
  }
  function update(dt,songMs,art) {
    if (!current()) return
    const delta = Number.isFinite(dt) && dt>0 ? dt : 0
    const a = s.mine, b = s.other, previous = a?.pose, priorSeal=a?.art?.active
    if (a) {
      a.age = Math.min(a.id==='dredger'?140:120,a.age+delta)
      if(a.id==='dredger' && Number.isFinite(songMs)) a.ms=Math.round(songMs)
      a.art=!a.ended && art ? seal(art.active,art.time-art.start) : null
      a.elapsed += delta
      if (!a.ended) a.pose = dt===0?'paused':'playing'
    }
    if (!online()) return disconnect()
    // A paused solo still sends liveness. A missed start or a new socket
    // can reconstruct the pose without waiting for a fresh attack.
    if (a && (!s.connected || previous!==a.pose || priorSeal!==a.art?.active ||
        a.elapsed>=interval || now()-a.sent>=interval*1000)) pose()
    if (b) {
      b.elapsed += delta
      if (b.elapsed>=timeout || now()-b.received>=timeout*1000) return clear()
      if (!b.view.paused) {
        b.view.age += delta
        if(b.view.ms!=null)b.view.ms+=1000*delta
        if(b.view.art && (b.view.art.time+=1000*delta)>=b.view.art.until) delete b.view.art
      }
      restore()
    }
  }
  function dispose() {
    if (!current()) return
    stop()
    clear()
    s.owner = null
    delete state.havenObserver
  }
  return {start,strike,finish,stop,update,receive,dispose,
    get watching() { return current() ? s.other?.view ?? null : null }}
}
