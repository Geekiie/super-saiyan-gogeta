const notices=[
  'Wren & Co.   /   23:40     •     Nobody clocked out today.',
  'Find the Security safe room. Review the atrium camera.',
  'Security is safe. Watch the atrium monitor.',
  'Server key found. Head to the southwest wing.',
  'Access restored. The elevator needs an override card.',
  'Bring everyone to the elevator at the end of the hall.',
  ''
]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function initial(round=0) {
  return {officeVersion:3,round,stage:0,elapsed:0,down:[0,0],returns:[0,0],protectedUntil:[0,0],
    catches:0,mind:{},spider:null,map:false,light:true,review:0,wipe:0,webs:[],snared:[0,0]}
}
function disposeScene(scene) {
  const resources=new Set()
  scene.traverse(obj=>{
    if (obj.isInstancedMesh) resources.add(obj)
    if (obj.geometry) resources.add(obj.geometry)
    if (obj.material) for (const mat of [obj.material].flat()) {
      resources.add(mat)
      for (const v of Object.values(mat)) if (v?.isTexture) resources.add(v)
    }
  })
  for (const item of resources) item.dispose()
  scene.clear()
}

export function createNight(ctx,movement,firstPerson) {
  const {THREE:T,modules,state,renderer}=ctx
  const {self,channel}=state, slot=self.slot, other=1-slot
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(state.settings.fov,innerWidth/innerHeight,.035,55)
  scene.add(camera)
  const plan=modules['floorPlan.js'],{jobs}=plan
  const map=modules['office.js'].createOffice(T,scene,plan.walls)
  const furnishings=modules['furnishings.js'].createFurnishings(T,scene,plan.offices)
  const stations=modules['officeStations.js'].createOfficeStations(T,scene,jobs)
  const warehouse=modules['warehouse.js'].createWarehouse(T,scene)
  const atrium=modules['atrium.js'].createAtrium(T,scene)
  const silk=modules['silk.js'].createSilk(T,scene)
  const boxes=state.nightBoxes=[map,furnishings,stations,warehouse,atrium].flatMap(section=>section.boxes)
  const ai=modules['stalker.js'].createStalker(boxes,plan)
  const animal=modules['arachnid.js'].createArachnid(T,scene)
  const body=new T.Vector3(),orientation=new T.Euler()
  const scare=modules['arachnid.js'].createScare(T,scene,camera)
  const workers=modules['workerModel.js'].createWorkers(T,scene,camera)
  const screens=modules['hologram.js'].createHolograms(T,scene)
  const light=modules['nightLight.js'].createNightLight(T,scene,camera,renderer)
  const audio=modules['nightAudio.js'].createNightAudio(state)
  const hud=modules['nightHud.js'].createNightHud(state,plan)
  const room=p=>plan.room(p,modules['nightHud.js'].room)
  const s=state.shift ??= initial()
  // Never inherit a live monster from a shift without the CCTV sequence.
  if(s.officeVersion!==3) {
    Object.assign(s,initial())
    respawn()
  }
  s.webs??=[]
  s.snared??=[0,0]
  if(!s.expanded && s.spider) {s.mind={};s.spider=null}
  s.expanded=true
  let scareAge=Infinity,previousDown=s.down[slot]>0
  const events=new AbortController()
  for (const name of ['mousedown','keydown','pointerdown']) {
    window.addEventListener(name,audio.enable,{signal:events.signal})
  }
  audio.enable()
  let partner=null,remoteLight=true,remoteCrouch=false,drawSpider=null,lastSent=-Infinity
  let notice='',noticeTime=0,lastStage=-1,lastReturn=s.returns[slot],lastRound=s.round
  let lastPeer=0,remoteNoise=0,grounded=true,landing=0
  const host=()=>slot===0 || !channel.peer
  const send=data=>channel.send({type:'night',data:{...data,version:3,crouch:!!self.crouch,noise:self.noise}})
  const say=(text,duration=4)=>{notice=text;noticeTime=duration}
  const near=(p,j)=>j && room(p)===j.name && p.z>j.z && distance(p,j)<2.65
  function respawn() {
    movement.respawn()
    Object.assign(self,{x:slot?1.25:-.85,z:10.65,yaw:-.22,pitch:0,crouch:false,webbed:false})
    s.map=false
  }
  function interact(p,q) {
    if (!p || s.down[p.slot]>0 || s.review>0) return
    if (s.stage===6) {
      Object.assign(s,initial(s.round+1))
    } else if (near(p,jobs[s.stage])) {
      if (s.stage===5 && q && (room(q)!=='Elevator'||s.down[q.slot]>0)) return
      s.stage++
      if(s.stage===2) s.review=6
    }
    lastSent=-Infinity
  }
  state.nightInput=key=>{
    audio.enable()
    if (s.down[slot]>0) return
    if (key==='crouch') {self.crouch=!self.crouch;lastSent=-Infinity;return}
    if (key==='map') {s.map=!s.map;return}
    if (key==='light') {s.light=!s.light;lastSent=-Infinity;return}
    if (key!=='use') return
    if (s.map) {s.map=false;return}
    const goal=jobs[s.stage]
    if (goal && !near(self,goal)) {
      say(goal.objective+'   ·   '+(state.gamepad?'Y':'M')+' for map',2.2)
      return
    }
    if (s.stage===5 && partner && (room(partner)!=='Elevator'||partner.down)) {
      say('Both players must reach the elevator.',2.5)
      return
    }
    if (host()) interact(self,partner)
    else send({use:s.stage,round:s.round,light:s.light})
  }
  // One peer owns the encounter. The other sends use requests, never a
  // second simulation. A returning crew member can inherit the active shift.
  state.receiveNight=data=>{
    if (data?.version!==3 || !Number.isInteger(data.round) || data.round<0) return
    lastPeer=performance.now()
    remoteLight=data.light!==false
    remoteCrouch=!!data.crouch
    remoteNoise=Number.isFinite(data.noise)?Math.min(1,Math.max(0,data.noise)):0
    if (host() && data.use===s.stage && data.round===s.round && partner) interact(partner,self)
    if (host() || data.round<s.round) return
    if (!Number.isInteger(data.stage) || data.stage<0 || data.stage>6 ||
        ![data.elapsed,data.catches].every(Number.isFinite) ||
        ![data.down,data.returns].every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite))) return
    if (data.spider && !['x','y','z','yaw','attack','tilt'].every(k=>Number.isFinite(data.spider[k]))) return
    if (data.round!==s.round) Object.assign(s,initial(data.round))
    for (const k of ['stage','elapsed','catches','returns','down','spider','review','wipe']) s[k]=data[k]
    if(Array.isArray(data.webs)) s.webs=data.webs.slice(-7).filter(w=>[w?.x,w?.z,w?.age].every(Number.isFinite))
    if(Array.isArray(data.snared)&&data.snared.length===2&&data.snared.every(Number.isFinite)) s.snared=data.snared
  }
  function frame(dt,t,peer) {
    if (!channel.peer) lastPeer=0
    self.light=s.light && !s.down[slot]
    partner=peer && lastPeer && channel.peer ? {...peer,slot:other,light:remoteLight,crouch:remoteCrouch,noise:remoteNoise,down:s.down[other]>0} : null
    landing=!grounded && self.grounded ? .4 : Math.max(0,landing-dt)
    grounded=self.grounded
    self.noise=landing || s.snared[slot]>0 ? 1 : !grounded || self.speed<.1 ? 0 : self.crouch ? .06 : self.speed>3.55 ? 1 : .4
    if (host()) {
      if (s.stage<6) s.elapsed+=dt
      s.review=Math.max(0,s.review-dt)
      if(s.wipe>0) {
        s.wipe=Math.max(0,s.wipe-dt)
        if(!s.wipe) Object.assign(s,initial(s.round+1))
      }
      for (const i of [0,1]) if (s.down[i]>0 && !s.wipe) {
        s.down[i]=Math.max(0,s.down[i]-dt)
        if (!s.down[i]) s.returns[i]++
      }
      const players=[self,partner].filter(p=>p && !s.down[p.slot] && t>=s.protectedUntil[p.slot])
      const hunting=s.stage>=2 && s.stage<6 && !s.review && !s.wipe
      for(const i of [0,1])s.snared[i]=Math.max(0,s.snared[i]-dt)
      for(let i=s.webs.length-1;i>=0;i--) {
        const w=s.webs[i]
        w.age+=dt
        const p=players.find(p=>Math.abs(p.x-w.x)<(w.vertical?.45:1.1) && Math.abs(p.z-w.z)<(w.vertical?1.1:.45))
        if(!p || w.age<.8)continue
        s.webs.splice(i,1)
        s.snared[p.slot]=1.75
        p.noise=1
        lastSent=-Infinity
      }
      const {spider,caught,weave}=hunting ? ai.update(dt,t,s.stage,players,s.mind,{x:20,z:-18}) : {spider:null}
      if(weave) {
        s.webs=s.webs.filter(w=>distance(w,weave)>.2).slice(-6)
        s.webs.push({...weave,age:0})
      }
      s.spider=spider
      if(spider) {
        // The root follows the surface under the feet. Offset the body into
        // the room so the same hit volume works upside down and on a wall.
        body.set(0,.72,.05).applyEuler(orientation.set(spider.tilt,spider.yaw,spider.roll||0,'YXZ'))
        body.x+=spider.x
        body.y+=spider.y
        body.z+=spider.z
        for(const p of players) {
          if(room(p)==='Security')continue
          const dy=Math.max(0,p.y-body.y,body.y-p.y-(p.crouch?1.17:1.8))
          const touches=Math.hypot(body.x-p.x,body.z-p.z,dy*1.7)<1.3 && ai.visible(body,p)
          if(p.slot!==caught && !touches) continue
          s.down[p.slot]=5
          s.catches++
          s.protectedUntil[p.slot]=t+6.5
          lastSent=-Infinity
        }
      }
      if(!s.wipe && s.down[slot]>0 && (!channel.peer || s.down[other]>0)) s.wipe=5
    }
    if (channel.peer && performance.now()-lastSent>75) {
      const {round,stage,elapsed,down,returns,catches,spider}=s
      send(host()?{round,stage,elapsed,down,returns,catches,spider,light:s.light,review:s.review,wipe:s.wipe,
        webs:s.webs,snared:s.snared}:{round,light:s.light})
      lastSent=performance.now()
    }
    if (s.round!==lastRound || s.returns[slot]!==lastReturn) {
      respawn()
      lastReturn=s.returns[slot]
      lastRound=s.round
    }
    if (lastStage!==s.stage) {
      lastStage=s.stage
      s.map=false
      say(notices[s.stage],s.stage===2?5:4)
    }
    const down=s.down[slot]
    if(!self.webbed && s.snared[slot]>0)say('Web broken. It heard you.',2)
    self.webbed=s.snared[slot]>0
    self.down=down>0
    self.light=s.light && !down
    scareAge=self.down ? (previousDown ? scareAge+dt : 0) : Infinity
    previousDown=self.down
    if (down) s.map=false
    const scaring=scareAge<1.65
    state.frozen=self.down || s.stage===6
    const monster=s.stage>=2 && s.stage<6 && !s.review ? s.spider : null
    if (!monster) drawSpider=null
    else if (!drawSpider || host() || distance(drawSpider,monster)>3) drawSpider={...monster}
    else {
      const k=1-Math.exp(-dt*20)
      for (const name of ['x','y','z','attack']) drawSpider[name]+=(monster[name]-drawSpider[name])*k
      for (const name of ['yaw','tilt','roll']) drawSpider[name]=monster[name]||0
      drawSpider.mode=monster.mode
    }
    const threat=monster ? Math.max(0,1-distance(self,monster)/8) : 0
    // Use the same eye and aim as the arena. Only the held lamp sways.
    camera.position.copy(firstPerson.position)
    camera.quaternion.copy(firstPerson.quaternion)
    if (down && !scaring) camera.position.y=.54
    const aspect=innerWidth/innerHeight
    if (camera.aspect!==aspect || camera.fov!==firstPerson.fov) {
      camera.aspect=aspect
      camera.fov=firstPerson.fov
      camera.updateProjectionMatrix()
    }
    stations.update(dt,t,s.stage)
    map.update(dt,t,s.stage)
    furnishings.update(dt,t,s.stage)
    warehouse.update(dt,t)
    atrium.update(dt,t)
    silk.update(dt,t,s.webs)
    animal.update(dt,t,scaring?null:drawSpider)
    scare.update(dt,t,scareAge)
    workers.update(dt,t,self,partner)
    screens.update(dt,t,state.share.screens)
    audio.update(dt,t,s.stage,self,drawSpider,threat,animal.getSteps())
    light.render(dt,t,s.stage,self.light,partner,threat)
    const goal=jobs[s.stage]
    if (state.locked||state.gamepad) noticeTime-=dt
    hud.update({stage:s.stage,elapsed:s.elapsed,room:room(self),map:s.map,peer:partner,scaring,
      prompt:near(self,goal)?goal.use:'',down,threat,wipe:s.wipe,
      notice:noticeTime>0?notice:'',objective:s.review?'Watch the atrium CCTV':goal?.objective,goal,catches:s.catches})
  }
  function dispose() {
    events.abort()
    audio.dispose()
    light.dispose()
    hud.dispose()
    screens.dispose()
    disposeScene(scene)
  }
  return {frame,dispose}
}
