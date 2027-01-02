const doors=new Set(['mill','tavern'])
const arrows=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight']
const clamp=n=>Math.max(0,Math.min(1,n))
// Shared sky clock. Eighteen minutes per solar day. No abrupt crossfade
// when a traveller joins a different room during a shower.
export function weather(seconds) {
  const time=seconds/1080%1, sun=Math.sin(time*Math.PI*2)
  const cloud=Math.cos(seconds*(2*Math.PI/431))
  const rain=clamp((cloud-.79)*5)
  const light=clamp(.74+.74*sun)
  const daylight=.08+light*(.92-.18*rain)
  const watch=rain>.3?'Rain':time<.065||time>.94?'Dawn':time<.44?'Day':time<.59?'Dusk':'Night'
  return {daylight,rain,watch}
}

export function createExplore(ctx,root,s,ensemble,onAction,hunter) {
  const {modules,state,renderer}=ctx, settings=state.settings.haven
  const mod=name=>modules['haven/'+name+'.js']
  const name=state.self.name||state.name||'Guest'
  const journey=s.journey??={zone:'dunlin',pos:null}
  const books=mod('chapters').createChapters(s,name,mod('mastery'))
  const {chapter}=books
  let boarding=null,quayFocus=0,quayInset=0
  function relay(action,...args){
    if(action!=='boarding')return onAction(action,...args)
    const [event,index]=args
    const now=performance.now()+35
    const gain=.59*settings.effects
    bells??=ctx.sfx.bank('haven')
    // Leave a beat for a hand on the wheel. On the fourth stroke finish
    // the local call first. A higher reply travels back across the water.
    const answer=event==='answer', slab=town.signal==='slab'
    const at=now+(answer?500:0)
    boarding={event,index,at}
    if(event==='slip')bells.play('copper',{at:now,rate:.54,gain:.58*gain})
    if(event==='tap'||answer)bells.play(slab?'shipbell':'copper',{at:now,rate:slab?.83:.92,gain,pan:-.25})
    if(answer||event==='listen'){
      for(const beat of [0,2,3])bells.play(answer?'shipbell':'copper',{
        at:at+beat*500,rate:answer?1.17:.92,gain:gain*(answer?.83:1),pan:answer?.44-beat*.11:-.25})
    }
  }
  const openTown=()=>mod('dunlinQuest').createDunlinQuest({...chapter('story'),onAction:relay,hunter,
    drum:()=>lock.snapshot(),dry:()=>dry.snapshot()})
  let town=openTown()
  let signal=0,signalAt=-Infinity,kilns,bells,harbor
  const openWood=()=>mod('alderQuest').createAlderQuest({...chapter('alder'),ring(n){
    signal=n
    signalAt=Math.max(signalAt+1,performance.now())
    bells??=ctx.sfx.bank('haven')
    bells.play('shipbell',{rate:[0,.68,1,1.4][n],gain:.64*settings.effects})
  }})
  let wood=openWood()
  const port=mod('latchQuest')
  let knockAt=-Infinity
  const openCoast=()=>port.createLatchQuest({...chapter('latch'),
    qualify:result=>mod('catalog').campaignPlan(result,mod('catalog').windray,modules) &&
      mod('mastery').advance(null,result,mod('catalog').windray),
    onAction(action){
      if(action==='skiff')return goto('dunlin',{x:12,z:13,yaw:Math.PI})
      if(action!=='thimble')return onAction(action,{id:'windray'})
      // Use the output clock for the three brass studs and the water rings.
      knockAt=performance.now()+85
      for(const delay of [0,220,920])bells.play('copper',{at:knockAt+delay,rate:.68,gain:.64*settings.effects})
    }})
  let coast=openCoast()
  let cistern,peal=0,pealAt=-Infinity
  const openDry=()=>mod('dryQuest').createDryQuest({...chapter('dry'),onAction(action,n){
    if(action==='drum'&&dry.snapshot().answer)return goto('drum')
    const gain=.65*settings.effects
    if(action==='peal'){
      peal=n
      pealAt=performance.now()
      bells.play('shipbell',{rate:[0,.66,.92,1.32][n],pan:(n-2)*.39,gain})
    }else if(action==='answer'){
      const now=performance.now()+40
      for(const [i,rate] of [.71,1.062,1.42].entries())bells.play('shipbell',{gain:gain*.71,at:now+i*302,rate})
    }else bells.play('copper',{gain,rate:.59})
  }})
  let dry=openDry()
  const openDrum=()=>mod('drumQuest').createDrumQuest({...chapter('drum'),onAction:relay,
    qualify:result=>mod('catalog').campaignPlan(result,mod('catalog').dredger,modules) &&
      mod('mastery').advance(null,result,mod('catalog').dredger)})
  let lock=openDrum()
  const current=()=>journey.zone==='drum'?lock:journey.zone==='dry'?dry:
    journey.zone==='alder'?wood:journey.zone==='latch'?coast:town
  const chapters=fn=>[current(),...[town,wood,coast,dry,lock].filter(c=>c!==current())].flatMap(c=>c[fn]())
  const story={
    get dialogue(){return current().dialogue},
    get objective(){return current().objective},
    choose:id=>current().choose(id),talk:id=>current().talk(id),close:()=>current().close(),
    journal:()=>chapters('journal'),inventory:()=>chapters('inventory')
  }
  const stages=new Map(),keys=new Set()
  const openFolio=()=>mod('folio')?.createFolio?.(ctx,root,chapter('map'))
  let folio=openFolio()
  const echo=mod('echo').createEcho(ctx,root,()=>town.answer())
  const camera=mod('fieldCamera')
  let travelZoom=s.travelZoom??1,battleZoom=s.battleZoom??1
  function wheel(event,battle){
    if(hud.modal||folio?.isOpen||echo.isOpen||route)return false
    const key=battle?'battleZoom':'travelZoom'
    s[key]=camera.scrollZoom(s[key]??1,event,battle)
    return true
  }
  const music=ctx.sfx.bank('dunlin'),foley=ctx.sfx.bank('arena')
  let duellists,site,route,returnAge=99,canWatch=false,watchId
  // Bind effects to the stage the performer actually occupies. A distant
  // partner should never swing at an idle animal in the viewer's district.
  const actors={
    reset:()=>duellists?.reset(),
    strike:event=>duellists?.strike(event),
    finish:(...args)=>duellists?.finish(...args)
  }
  const observed=id=>{
    const area=Object.keys(camera.sites).find(key=>camera.sites[key].id===id)
    return stages.get(area)?.duellists
  }
  let padX=0,padY=0,run=false,near=null,stage,people,travel,otherWeapon,rain
  let lastPacket=-Infinity,stopped=true,step=0,pace=0,shown=false
  const hud=mod('dunlinHud').createDunlinHud(ctx,root,story,{
    interact,journal,style:customize,profile,arts,return:shortcut,map:folio&&openMap,saving:()=>books.saved,registered:()=>books.registered})
  function bindKeeper(character) {
    const change=books.bind(character)
    if(!change)return
    const reopen=hud.reading && change==='progress'
    hud.close()
    town=openTown()
    coast=openCoast()
    lock=openDrum()
    if(change==='switch'){
      boarding=null
      quayFocus=0
      echo.close()
      folio?.dispose()
      folio=openFolio()
      wood=openWood()
      dry=openDry()
      if(journey.zone==='dry'||journey.zone==='drum')goto('dry')
      knockAt=-Infinity
      signalAt=-Infinity
      if(journey.zone==='resonator' && !town.snapshot().solved)goto('dunlin',journey.outside)
    }
    if(reopen)hud.journal()
  }
  function openMap() {
    if (!folio || !shown || state.paused) return
    release()
    hud.close()
    folio.open(journey.zone)
  }
  function customize(){release();onAction('outfit')}
  function profile(){release();hud.close();onAction('profile')}
  function arts(){release();hud.close();onAction('arts')}
  function shortcut(){onAction(canWatch?'watch':'return',{id:canWatch?watchId:site?.id})}
  const releasePad=()=>{padX=padY=0;run=false}
  const release=()=>{keys.clear();releasePad()}
  function goto(zone,pos) {
    quayFocus=0
    boarding=null
    echo.close()
    release()
    hud.close()
    near=null
    returnAge=99
    site=camera.sites[zone]
    if (!stages.has(zone)) {
      const stage=zone==='dunlin'?mod('dunlin').createDunlin(ctx):zone==='alder'?
        mod('alder').createAlder(ctx):zone==='resonator'?mod('resonator').createResonator(ctx):
        zone==='dry'?mod('dry').createDry(ctx,dry.visual()):
        zone==='drum'?mod('drum').createDrum(ctx):
        zone==='latch'?mod('latch').createLatch(ctx):mod('interiors').createInterior(ctx,zone)
      const people=mod('dunlinPeople').createPeople(ctx,stage.scene,stage.camera)
      const duellists=site && mod('duellists').createDuellists(ctx,stage.scene,stage.camera,site.id)
      stages.set(zone,{stage,people,duellists})
    }
    ;({stage,people,duellists}=stages.get(zone))
    if(zone==='dry'){
      stage.reset(dry.visual())
      pealAt=-Infinity
      bells??=ctx.sfx.bank('haven')
      cistern??=ctx.sfx.bank('dry')
    }
    if(zone==='drum'){
      cistern??=ctx.sfx.bank('dry')
      lock.enter()
    }
    travel=mod('dunlinTravel').createTravel(stage,{spawn:pos})
    journey.zone=zone
    if(zone==='alder')kilns??=ctx.sfx.bank('alder')
    knockAt=-Infinity
    if(zone==='latch'){
      bells??=ctx.sfx.bank('haven')
      harbor??=ctx.sfx.bank('latch')
    }
    journey.pos=travel.player
    lastPacket=-Infinity
  }
  const savedRoom=journey.zone,savedPosition=journey.pos
  goto('dunlin',savedRoom==='dunlin'?savedPosition:journey.outside)
  if (savedRoom!=='dunlin') goto(savedRoom,savedPosition)
  function walkTo(goal) {
    const path=mod('wayfinding').createRoute(stage,travel.player,goal)
    if (path.failed) return Promise.resolve(false)
    if (!path.input(travel.player)) return Promise.resolve(true)
    return new Promise(done=>{route={path,done}})
  }
  function walkToPans() {
    if (!stage.practice) return Promise.resolve(false)
    release()
    hud.close()
    return walkTo(stage.practice.point)
  }
  async function walkToEncounter(id,watch=false) {
    release()
    hud.close()
    const zone=mod('catalog').encounters.find(entry=>entry.id===id)?.zone??'dunlin'
    const walkToDoor=key=>{
      const door=stage.landmarks.find(p=>p.id===key)
      return door?walkTo(door):false
    }
    if(zone==='drum'&&!dry.snapshot().answer)return false
    if(journey.zone==='drum'&&zone!=='drum'){
      if(!await walkToDoor('exit'))return false
      goto('dry',{x:0,z:-25,yaw:0})
    }
    if(journey.zone!==zone && journey.zone!=='dunlin' && !(zone==='drum'&&journey.zone==='dry')){
      if(!await walkToDoor('exit'))return false
      goto('dunlin',journey.outside)
    }
    if(zone!==journey.zone && journey.zone==='dunlin'){
      if(!await walkToDoor(zone==='drum'?'ferry':zone))return false
      journey.outside={...travel.player,yaw:0}
      goto(zone==='drum'?'dry':zone)
    }
    if(zone==='drum' && journey.zone==='dry'){
      if(!await walkToDoor('altar'))return false
      goto('drum')
    }
    return walkTo(watch?site.stand:site.home)
  }
  function cancelWalk() {
    route?.done(false)
    route=null
  }
  function show(flag) {
    if (flag===shown) return
    shown=flag
    if (!flag && folio?.isOpen) folio.close()
    if (!flag) echo.close()
    hud.visible(flag)
    release()
    if (!flag) near=null
  }
  function receive(msg) {
    if(msg.online===false)s.partnerLook=undefined
    if(msg.online===false||msg.op==='travel')
      s.partnerWeapon=msg.online!==false&&['longsword','hammer','daggers'].includes(msg.weapon)?msg.weapon:undefined
    if(msg.online===false||msg.op==='travel')s.partnerRelic=msg.online!==false&&[1,2,3].includes(msg.relic)?msg.relic:0
    if(msg.op==='travel'&&mod('appearance').validLook(msg.look))s.partnerLook=msg.look
    if (msg.op==='travel' && msg.zone===journey.zone) {
      if (travel.receive(msg)) otherWeapon=msg.weapon
      else if(journey.zone==='dry') travel.receive(null)
    } else if (msg.op==='travel'||msg.online===false) travel.receive(null)
  }
  function send(player,relic) {
    if (!state.channel?.online || !state.channel.peer) return
    const now=performance.now(), idle=player.speed<.01
    if (now-lastPacket<(idle&&stopped?840:75)) return
    lastPacket=now
    stopped=idle
    const {x,z,yaw,speed}=player
    state.channel.send({type:'haven',op:'travel',zone:journey.zone,x,z,yaw,speed,weapon:player.weapon,look:s.look,...(relic&&{relic})})
  }
  function nearby(npcs) {
    if (journey.zone==='dunlin' && Math.hypot(travel.player.x-43,travel.player.z-6)<3.72)
      return {id:'causeway',verb:'Approach ',name:'the Bellhart'}
    if (site?.id==='windray' && Math.hypot(travel.player.x-site.origin.x,travel.player.z-site.origin.z)<3.3)
      return {id:'windray',verb:'Approach ',name:'the Windray'}
    if(site?.id==='dredger'&&Math.hypot(travel.player.x+1.2,travel.player.z)<2.42)
      return {id:'dredger',verb:'Approach ',name:'the Dredger'}
    const person=travel.closest(npcs,2.16)
    const fixtures=stage.landmarks.filter(p=>p.id!=='tavi' && p.id!=='dessa' && !npcs.some(n=>n.id===p.id))
    const point=travel.closest(fixtures,2.04)
    const d=a=>Math.hypot(a.x-travel.player.x,a.z-travel.player.z)
    if (person && (!point || d(person)<d(point)+.26 && !(doors.has(point.id)&&d(point)<1.25)))
      return {...person,verb:person.id==='dog'?'Pet ':'Talk to '}
    if (point) return {...point,verb:point.id==='exit'?'Return to ':doors.has(point.id)?'Enter ':'Inspect '}
    return null
  }
  function interact() {
    if (!shown || state.paused || hud.modal || !near) return
    release()
    if(near.id==='exit'&&journey.zone==='drum')return goto('dry',{x:0,z:-25,yaw:0})
    if (near.id==='exit') return goto('dunlin',journey.outside)
    if (near.id==='bells') return echo.open()
    if (doors.has(near.id)) {
      journey.outside={...travel.player,yaw:0}
      return goto(near.id)
    }
    story.talk(near.id)
    hud.drawDialog()
  }
  function journal() {release();hud.journal()}
  function teach() {
    const next=town.nextLesson()
    if (!shown || !next || !stage.practice) return
    release()
    town.talk('hooks')
    town.choose('hooks')
    if(next.index>=2) town.choose('more')
    town.choose('hook-'+next.index)
    hud.drawDialog()
  }
  function keyEvent(e) {
    if (echo.isOpen) return echo.key(e)
    const code=e.code,down=e.type==='keydown'
    if (!down) {keys.delete(code);return}
    if (code==='Escape'&&!hud.modal) return false
    if (e.ctrlKey||e.metaKey||e.altKey) return
    if (code==='Tab') return
    if (arrows.includes(code) && !hud.modal) {
      e.preventDefault()
      if (!e.repeat) keys.add(code)
      return true
    }
    if (code==='Enter' && !hud.modal && e.target.closest?.('button')) return true
    if (code==='Enter' && hud.modal && e.target.closest?.('.rh-choices button,.rh-close,.rh-pages button')) return true
    e.preventDefault()
    if (e.repeat) return true
    if (code==='Escape') hud.close()
    else if (code==='KeyV'&&!hud.modal) customize()
    else if (code==='KeyM' && (!hud.modal || hud.reading)) openMap()
    else if (code==='KeyJ') journal()
    else if (code==='KeyP' && (!hud.modal||hud.reading)) profile()
    else if (code==='KeyK' && (!hud.modal||hud.reading)) arts()
    else if (hud.modal) {
      if (/^Arrow(Down|Right)$|^Key[SD]$/.test(code)) hud.navigate(1)
      else if (/^Arrow(Up|Left)$|^Key[WA]$/.test(code)) hud.navigate(-1)
      else if (!hud.reading && /^Digit[1-9]$/.test(code)) hud.choose(+code.slice(5)-1)
      else if (!hud.reading && ['Enter','Space','KeyE'].includes(code)) hud.choose()
    } else if (['Enter','Space','KeyE'].includes(code)) interact()
    else if (code==='KeyC') shortcut()
    return true
  }
  function pad(b,prev,dir,x,y) {
    if (echo.isOpen) return echo.pad(b,prev)
    if (folio?.isOpen) return folio.pad(b,prev,dir)
    const fresh=i=>b[i]&&!prev[i]
    if(fresh(4)&&hud.reading)return profile()
    if(fresh(5)&&hud.reading)return arts()
    if(fresh(4)&&!hud.modal)return customize()
    if (fresh(2)&&(!hud.modal||hud.reading)) return openMap()
    if (fresh(1)) return hud.modal?hud.close():shortcut()
    if (fresh(3)) return journal()
    if (hud.modal) {
      if (dir) hud.navigate(dir)
      if (fresh(0)&&!hud.reading) hud.choose()
      return
    }
    if (fresh(0)) return interact()
    padX=x||+!!b[15]-+!!b[14]
    padY=y||+!!b[13]-+!!b[12]
    run=b[5]
  }
  function sound(player,sky,dt,playing) {
    const level=state.paused?.24:hud.modal?.63:1, gain=level*settings.effects*(playing?.23:1)
    const wild=journey.zone==='alder',coastal=journey.zone==='latch',outdoors=journey.zone==='dunlin'||wild||coastal
    const underground=journey.zone==='dry'||journey.zone==='drum'
    music.loop('theme','canal',{gain:underground||playing||coastal||wild||journey.zone==='resonator'?0:level*settings.music*(outdoors?.66:.48),fade:playing?.85:1.4})
    const quiet=performance.now()-pealAt<1600
    cistern?.loop('cistern','cup',{gain:underground&&!playing?level*settings.music*(quiet?.26:.76):0,fade:quiet?.092:1.2})
    kilns?.loop('kilns','kilns',{gain:wild&&!playing?level*settings.music*.63:0,fade:playing?.32:1.4})
    const listening=performance.now()-knockAt<1810
    harbor?.loop('harbor','thimble',{gain:coastal&&!playing?level*settings.music*(listening?.14:.65):0,fade:listening?.085:1.4})
    const bank=coastal?.65+.35*clamp(-player.z/10):wild?.28:outdoors?clamp(1-Math.abs(player.x)/17):.075
    foley.loop('canal','surf2',{gain:gain*(.05+.28*bank),rate:.86,pan:-Math.sign(player.x)*.25})
    foley.loop('birds','birds',{gain:outdoors?gain*sky.daylight*(1-sky.rain)*.21:0,rate:.84,fade:1})
    if (sky.rain>0 && outdoors) rain??=ctx.sfx.bank('night')
    rain?.loop('rain','rain',{gain:gain*sky.rain*(outdoors?.33:.08),rate:.93,fade:.8})
    pace+=player.speed*dt/(.83+.345*clamp((player.speed-3)/2.4))
    if (pace>=1) {
      pace%=1
      const wood=coastal?stage.decks.some(d=>d.kind!=='stone'&&player.x>=d.x0&&player.x<d.x1&&player.z>=d.z0&&player.z<d.z1):
        !outdoors||player.z>=12.55
      foley.play('step'+(step++%4),{gain:gain*.2,pan:step%2?.055:-.055,rate:(wood?.76:.92)+.04*(step%3)})
    }
  }
  function frame(dt,t,view,watching) {
    if (state.paused) {release();echo.interrupt()}
    const playing=['intro','playing','results'].includes(view.phase)
    const move=(a,b)=>Number(keys.has(a)||keys.has(b))
    let auto=null
    if (route && !state.paused && !folio?.isOpen) {
      auto=route.path.input(travel.player)
      if (!auto) {
        route.done(!route.path.failed)
        route=null
      } else view.distance=Math.ceil(route.path.distance)
    }
    const player=travel.step(dt,auto??(!shown||state.paused||hud.modal||folio?.isOpen||echo.isOpen||view.blocked?{}:{
      right:padX+move('KeyD','ArrowRight')-move('KeyA','ArrowLeft'),
      down:padY+move('KeyS','ArrowDown')-move('KeyW','ArrowUp'),
      run:run||!!move('ShiftLeft','ShiftRight')}))
    const partner=travel.partner
    // Keep the equipped weapon in the existing appearance packet. This lets
    // private duet partners see each other's actual weapon during the count-in.
    player.weapon=s.plan?.duet&&s.plan.chart.local?s.plan.chart.weapon??s.weapon:s.weapon
    if (partner) partner.weapon=otherWeapon
    folio?.visit(journey.zone,player.x,player.z)
    send(player,view.relic)
    const seconds=ensemble.worldTime/1000
    const sky=weather(seconds)
    const tide=journey.zone==='latch'?port.tideAt(seconds):null
    if(tide!==null)coast.updateTide(tide)
    const npcs=current().npcs(stage,seconds,player)
    near=shown?nearby(npcs):null
    const {reduceMotion,reduceFlashes}=settings
    returnAge=playing?0:returnAge+dt
    const landing=journey.zone==='dunlin'&&!!town.signal
    const lean=Number(landing&&town.dialogue?.id==='ferry')
    // Keep the line, chimes and their answer in the clear band above the
    // dialogue. Leave the camera in place when a shorter page follows.
    if(lean)quayInset=Math.max(quayInset,Math.min(6.8,(.72-hud.conversationTop)*26))
    else if(quayFocus<.001)quayInset=0
    quayFocus=reduceMotion?lean:quayFocus+(lean-quayFocus)*(1-Math.exp(-dt*6.5))
    const automatic=echo.isOpen||quayFocus>.001||view.lesson||hud.modal||route
    travelZoom=camera.followZoom(travelZoom,automatic?1:s.travelZoom??1,dt,reduceMotion)
    battleZoom=camera.followZoom(battleZoom,s.battleZoom??1,dt,reduceMotion)
    view.battleZoom=battleZoom
    const aim=site&&(playing||returnAge<.71)?
      camera.frameCamera(view,playing?view.elapsed:returnAge,t,site.origin):quayFocus>.001?{
        frameCamera({position}){
          position.x+=(12.4-player.x)*quayFocus
          position.z+=(16+quayInset-player.z)*quayFocus
        }
      }:null
    watchId=watching?.id
    const spectator=!playing && site && watchId===site.id ? watching : null
    canWatch=!!watching&&!playing&&!ensemble.invited&&
      (!spectator||Math.hypot(player.x-site.origin.x,player.z-site.origin.z)>5)
    if (spectator && (near?.id==='causeway'||near?.id==='windray'||near?.id==='dredger'))near=null
    const acting=!!(playing||spectator)
    const drum=journey.zone==='drum'
    const songMs=acting?(spectator?.ms??view.songMs??0):0
    const coda=drum&&acting?duellists.coda?.():null
    const bell=drum?{songMs,coda,liberated:!acting&&lock.liberated,brood:!acting&&lock.brood,
      still:clamp((songMs-46669)/850)*clamp((66684-songMs)/1400),
      fury:clamp((songMs-90000)/3232)}:
      journey.zone==='dry'?{...dry.visual(),peal:performance.now()-pealAt<360?peal:0}:
      journey.zone==='alder'?{siphon:wood.siphon,order:wood.order,served:wood.served,
      signal:performance.now()-signalAt<650?signal:0,signalAt}:tide!==null?
      {tide,knockAge:(performance.now()-knockAt)/1000,...coast.visual()}:
      landing?{signal:town.signal,answered:town.answered,boarding:boarding&&{...boarding,
        age:(performance.now()-boarding.at)/1000}}:null
    const lesson=playing&&view.lesson
    stage.update(dt,t,{x:player.x,z:player.z,...sky,reduceMotion,reduceFlashes,...aim,...bell,lesson,shake:view.impactStrength??view.shake,
      frameCamera(lens){
        camera.focusKeeper(lens,travelZoom,player.x,stage.ground?.(player.x,player.z)??0,player.z)
        aim?.frameCamera(lens)
      },
      backgroundFx:playing?(settings.backgroundFx??1):1,
      resonance:echo.frame(dt)})
    const cast=lesson&&stage.practice?stage.practice.pose(player,npcs):{player:playing?null:player,npcs}
    const visitor=spectator||view.peer?null:camera.separateCast(site,cast.player??player,partner)
    people.update(dt,t,{...cast,look:s.look,partnerLook:s.partnerLook,
      relic:view.relic,partnerRelic:view.partnerRelic,
      partner:visitor,reduceMotion,ground:stage.ground,
      visitorFade:playing && visitor && site && visitor.z>=site.origin.z-.1 &&
        Math.abs(visitor.x-site.origin.x)<3.85?.7:0,
      ...(!doors.has(journey.zone)&&journey.zone!=='resonator'?journey.zone==='dry'||drum?{daylight:.6}:sky:{})})
    duellists?.update(view.paused||spectator?.paused?0:dt,t,{...view,origin:site.origin,
      art:spectator?spectator.art:view.art,
      look:s.look,partnerLook:s.partnerLook,
      liberated:!acting && coast.liberated,brood:!acting && coast.brood,
      ...(drum?bell:null),
      phase:spectator?'watching':view.phase,visible:acting||drum||(site.id==='windray'?player.z<-5&&player.x>10:player.x>=23),
      weapon:spectator?.weapon??view.weapon,idle:!acting,spectating:!!spectator,
      stance:spectator?clamp((spectator.age-.11)/.72):aim?.stance??0,
      fullCombo:spectator?.fullCombo??view.fullCombo})
    renderer.render(stage.scene,stage.camera)
    sound(player,sky,dt,playing)
    hud.frame({player,partner,look:s.look,partnerLook:s.partnerLook,zone:journey.zone,near,invited:ensemble.invited,
      watch:sky.watch,pad:state.gamepad,watching:watchId,canWatch})
  }
  function dispose() {
    cancelWalk()
    for(const {people,stage,duellists} of stages.values()){
      duellists?.dispose()
      people.dispose()
      stage.dispose()
    }
    music?.dispose()
    kilns?.dispose()
    harbor?.dispose()
    cistern?.dispose()
    bells?.dispose()
    foley?.dispose()
    rain?.dispose()
    folio?.dispose()
    echo.dispose()
    hud.dispose()
  }
  return {show,receive,key:keyEvent,pad,wheel,release,releasePad,frame,dispose,actors,observed,
    bindKeeper,encounter:result=>books.encounter(result.chart?.id==='windray'?coast:result.chart?.id==='dredger'?lock:town,result),get chapterOwner(){return books.owner},
    get drumOpen(){return !!dry.snapshot().answer},
    get mapOpen(){return !!folio?.isOpen},teach,nextLesson:()=>town.nextLesson(),
    interrupt:echo.interrupt,
    enterVault:()=>{journey.outside={...travel.player,yaw:0};goto('resonator')},
    enterDry:()=>{journey.outside={...travel.player,yaw:0};goto('dry')},
    enterLatch:()=>{journey.outside={...travel.player,yaw:0};goto('latch')},
    get pans(){return stage.practice},walkToPans,
    walkToEncounter,cancelWalk,enterAlder:()=>{journey.outside={...travel.player,yaw:0};goto('alder')}}
}
