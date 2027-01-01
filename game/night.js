const jobs=[
  [2.5,4.5,'Arrivals','Clock in for the night shift','Punch time card'],
  [10.5,4.5,'Security','Review the alarm in Security','Rewind camera 09'],
  [10.5,-3.5,'Archive','Find a spare fuse in Archive','Take ceramic fuse'],
  [-5.5,-11.5,'Switchgear','Restore power at Switchgear','Fit the fuse'],
  [10.5,-11.5,'Pumps','Release the pressure in Pumps','Open relief valve'],
  [2.5,-11.5,'Discharge','Meet at the Discharge airlock','Open airlock']
].map(([x,z,name,objective,use])=>({x,z,name,objective,use}))
const notices=[
  'Relay 09   /   23:40     •     The day crew left without signing out.',
  'Motion alert. Camera 09 has been looping the same eleven seconds.',
  'Emergency power. Keep your steps quiet. Break its line of sight.',
  'Fuse recovered. The footprints stop here.',
  'Power restored. Discharge lock is still under pressure.',
  'Pressure equalized. Get everyone to the airlock.',
  ''
]
const names=['Switchgear','Discharge','Pumps','Turbines','Exchange','Archive','Lockers','Arrivals','Security']
const cell=n=>Math.max(0,Math.min(2,Math.floor((n+12)/8)))
const room=p=>names[cell(p.x)+cell(p.z)*3]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function initial(round=0) {
  return {round,stage:0,elapsed:0,down:[0,0],returns:[0,0],catches:0,mind:{},spider:null,map:false,light:true}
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
  const map=modules['nightMap.js'].createNightMap(T,scene)
  const stations=modules['stations.js'].createStations(T,scene)
  const boxes=state.nightBoxes=[...map.boxes,...stations.boxes]
  const ai=modules['stalker.js'].createStalker(boxes)
  const animal=modules['arachnid.js'].createArachnid(T,scene)
  const workers=modules['workerModel.js'].createWorkers(T,scene,camera)
  const screens=modules['hologram.js'].createHolograms(T,scene)
  const light=modules['nightLight.js'].createNightLight(T,scene,camera,renderer)
  const audio=modules['nightAudio.js'].createNightAudio(state)
  const hud=modules['nightHud.js'].createNightHud(state)
  const s=state.shift ??= initial()
  const events=new AbortController()
  for (const name of ['mousedown','keydown','pointerdown']) {
    window.addEventListener(name,audio.enable,{signal:events.signal})
  }
  audio.enable()
  let partner=null,remoteLight=true,drawSpider=null,lastSent=-Infinity
  let notice='',noticeTime=0,lastStage=-1,lastReturn=s.returns[slot],lastRound=s.round
  let lastPeer=0
  const host=()=>slot===0 || !channel.peer
  const send=data=>channel.send({type:'night',data})
  const say=(text,duration=4)=>{notice=text;noticeTime=duration}
  const near=(p,j)=>j && room(p)===j.name && p.z>j.z && distance(p,j)<2.65
  const canRescue=(p,q)=>q && s.down[q.slot]>0 && distance(p,q)<2.15 && ai.visible(p,q)
  function respawn() {
    movement.respawn()
    Object.assign(self,{x:slot?1.25:-.85,z:10.65,yaw:-.22,pitch:0})
    s.map=false
  }
  function interact(p,q) {
    if (!p || s.down[p.slot]>0) return
    if (s.stage===6) {
      Object.assign(s,initial(s.round+1))
    } else if (canRescue(p,q)) {
      s.down[q.slot]=0
    } else if (near(p,jobs[s.stage])) {
      if (s.stage===5 && q && (room(q)!=='Discharge'||s.down[q.slot]>0)) return
      s.stage++
    }
    lastSent=-Infinity
  }
  state.nightInput=key=>{
    audio.enable()
    if (key==='map') {s.map=!s.map;return}
    if (key==='light') {s.light=!s.light;lastSent=-Infinity;return}
    if (key!=='use'||s.down[slot]>0) return
    if (s.map) {s.map=false;return}
    const goal=jobs[s.stage]
    if (!canRescue(self,partner) && goal && !near(self,goal)) {
      say(goal.objective+'   ·   '+(state.gamepad?'Y':'M')+' for map',2.2)
      return
    }
    if (s.stage===5 && partner && !canRescue(self,partner) && (room(partner)!=='Discharge'||partner.down)) {
      say('Both crew members must reach Discharge.',2.5)
      return
    }
    if (host()) interact(self,partner)
    else send({use:s.stage,round:s.round,light:s.light})
  }
  // One peer owns the encounter. The other sends use requests, never a
  // second simulation. A returning crew member can inherit the active shift.
  state.receiveNight=data=>{
    if (!data || !Number.isInteger(data.round) || data.round<0) return
    lastPeer=performance.now()
    remoteLight=data.light!==false
    if (host() && data.use===s.stage && data.round===s.round && partner) interact(partner,self)
    if (!(data.round>s.round || (data.round===s.round && (!host() || data.stage>s.stage)))) return
    if (!Number.isInteger(data.stage) || data.stage<0 || data.stage>6 ||
        ![data.elapsed,data.catches].every(Number.isFinite) ||
        ![data.down,data.returns].every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite))) return
    if (data.spider && !['x','y','z','yaw','attack','tilt'].every(k=>Number.isFinite(data.spider[k]))) return
    if (data.round!==s.round) Object.assign(s,initial(data.round))
    for (const k of ['stage','elapsed','catches','returns','down','spider']) s[k]=data[k]
  }
  function frame(dt,t,peer) {
    if (!channel.peer) lastPeer=0
    partner=peer && lastPeer && channel.peer ? {...peer,slot:other,light:remoteLight,down:s.down[other]>0} : null
    if (host()) {
      if (s.stage<6) s.elapsed+=dt
      for (const i of [0,1]) if (s.down[i]>0) {
        s.down[i]=Math.max(0,s.down[i]-dt)
        if (!s.down[i]) s.returns[i]++
      }
      const players=[self,partner].filter(p=>p && !s.down[p.slot])
      const {spider,caught}=ai.update(dt,t,s.stage,players,s.mind)
      s.spider=spider
      if (caught!=null) {s.down[caught]=partner?10:4;s.catches++;lastSent=-Infinity}
    }
    if (channel.peer && performance.now()-lastSent>75) {
      const {round,stage,elapsed,down,returns,catches,spider}=s
      send({round,stage,elapsed,down,returns,catches,spider,light:s.light})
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
    self.down=down>0
    self.light=s.light && !down
    state.frozen=self.down || s.stage===6
    const monster=s.spider
    if (!monster) drawSpider=null
    else if (!drawSpider || host() || distance(drawSpider,monster)>3) drawSpider={...monster}
    else {
      const k=1-Math.exp(-dt*20)
      for (const name of ['x','y','z','tilt','attack']) drawSpider[name]+=(monster[name]-drawSpider[name])*k
      const delta=monster.yaw-drawSpider.yaw
      drawSpider.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*k
      drawSpider.mode=monster.mode
    }
    const threat=monster ? Math.max(0,1-distance(self,monster)/8) : 0
    // Use the same eye and aim as the arena. Only the held lamp sways.
    camera.position.copy(firstPerson.position)
    camera.quaternion.copy(firstPerson.quaternion)
    if (down) camera.position.y=.54
    const aspect=innerWidth/innerHeight
    if (camera.aspect!==aspect || camera.fov!==firstPerson.fov) {
      camera.aspect=aspect
      camera.fov=firstPerson.fov
      camera.updateProjectionMatrix()
    }
    stations.update(dt,t,s.stage)
    map.update(dt,t,s.stage)
    animal.update(dt,t,drawSpider)
    workers.update(dt,t,self,partner)
    screens.update(dt,t,state.share.screens)
    audio.update(dt,t,s.stage,self,drawSpider,threat)
    light.render(dt,t,s.stage,self.light,partner,threat)
    const goal=jobs[s.stage], revive=canRescue(self,partner)
    if (state.locked||state.gamepad) noticeTime-=dt
    hud.update({stage:s.stage,elapsed:s.elapsed,room:room(self),map:s.map,peer:partner,
      prompt:revive?'Revive partner':near(self,goal)?goal.use:'',down,threat,revive,
      notice:noticeTime>0?notice:'',objective:goal?.objective,goal,catches:s.catches})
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
