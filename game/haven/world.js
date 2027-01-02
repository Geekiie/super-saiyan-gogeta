// Runtime boundary for the encounter. The session survives live module swaps.
// Only the last mounted view owns the song and its player input journal.
export function createHaven(ctx) {
  const {state,modules,sources}=ctx
  const mod=name=>modules['haven/'+name+'.js']
  const catalog=mod('catalog')
  const songbook=new Map()
  function campaign(id) {
    const opponent=catalog.encounters.find(song=>song.id===id)??catalog.opening
    if(!songbook.has(opponent.id)){
      const chart=catalog.campaignChart(modules,opponent)
      const recording=ctx.sourceVersion?.(opponent.music)
      songbook.set(opponent.id,{chart,recording})
    }
    return songbook.get(opponent.id)
  }
  if (!state.settings.haven || typeof state.settings.haven!=='object' || Array.isArray(state.settings.haven))
    state.settings.haven=mod('settings').defaults()
  const settings=state.settings.haven
  const session=state.havenSession ??= {
    tracks:[campaign()], index:0, phase:'town',
    audio:mod('transport').createTransport(), pressed:new Set(), holds:new Map(),
    owner:null, frozen:false, selecting:false, weapon:'longsword'
  }
  const s=session, {pressed,holds}=s
  const localPart=s.localPart??={weapon:'longsword',mirror:false,guards:false}
  let audio=s.audio
  const active=()=>s.phase==='intro'||s.phase==='playing'
  const entry=()=>s.tracks[s.index]
  // Keep one official track beside local songs. An encounter belongs to
  // its actual patch of ground, even when a duet calls us from far away.
  function refreshScore(id=s.tracks[0].chart.id) {
    const current=s.tracks[0],next=campaign(id)
    if(current.chart!==next.chart || current.recording!==next.recording)s.tracks[0]=next
  }
  const events=new AbortController()
  const {signal}=events
  const bank=ctx.sfx.bank('arena')
  const bell=ctx.sfx.bank('haven')
  const records=mod('records').createRecords(mod('timing'))
  const root=document.createElement('div')
  root.className='rh-root'
  document.body.insertBefore(root,document.getElementById('ui'))
  const ensemble=mod('ensemble').createEnsemble(state,{
    catalog,
    practiceProof:mod('library').practiceProof,
    reconnect:true,
    rejoined:()=>ctx.toast('Duet reconnected.'),
    verdict:result=>{
      if (!current() || !s.plan?.duet) return
      s.verdict=result
      if (s.phase==='results' && s.result) {
        s.result.duet=result
        explore.encounter(s.result)
        results.duet(result)
      }
    },
    start:at=>launch(s.plan,at),
    cancel:reason=>{ if (s.plan?.duet) back(); hud.status(reason) },
    status:text=>{ if (active() && text.startsWith('Partner left')) ctx.toast(text); else hud.status(text) },
    peerHit:event=>{ if (active() && s.plan.duet) actors.strike({...event,remote:true}) }
  })
  const hud=mod('hud').createHud(ctx,root,{
    start:begin,back:leavePerformance,select,practice,import:importSongs,solo:()=>prepare({chart:s.selected}),
    drill:practiceDrill,finishLoop,
    part:weapon=>{
      const base=entry().chart
      if(!weapon||base.local)return withBell(base)
      return withBell(mod('quantum').arrange(base,{weapon,seed:crypto.getRandomValues(new Uint32Array(1))[0]}))
    },
    explore:()=>{ if (s.phase==='ready' && !s.selecting && !ensemble.waiting) phase('town') },
    learn:()=>{
      const chart=mod('tutor').lesson(entry().chart)
      prepare({chart,practice:true,lesson:true,end:chart.duration})
    },
    weapon:id=>{
      if(s.selecting||ensemble.waiting)return
      if(entry().chart.local)localPart.weapon=id
      else s.weapon=id
      select(s.index)
    },
    localMod:name=>{
      if(s.selecting||ensemble.waiting||!entry().chart.local)return
      localPart[name]=!localPart[name]
      select(s.index)
    },
    unlocked:()=>claims?.hunter?.rank==='F',
    fifth:()=>{
      if(!s.selecting&&!ensemble.waiting&&claims.hunter?.rank==='F'){
        s.fifth=s.selected.keys!==5
        select(s.index)
      }
    },
    duet:()=>prepare({chart:s.selected,practice:true,duet:true}),
    decline:()=>{ensemble.decline();hud.status('')},
    settings:()=>tuning.open(s.selected.keys),
    best:()=>s.best && prepare({chart:s.selected,replay:s.best.replay})
  })
  const highway=mod('highway').createHighway(ctx,root)
  const tuning=mod('settings').createSettings(ctx,root,settings,()=>select(s.index))
  let claims,profile
  const explore=mod('explore').createExplore(ctx,root,s,ensemble,journeyAction,()=>claims?.hunter)
  const tailor=mod('tailor').createTailor(ctx,root,s)
  const appearance=mod('appearance')
  const defaultLook=state.self.slot===1?'110111':appearance.defaultLook
  const guestKey='haven.appearance.1.'+(state.self.name||state.name||'Guest')
  if(!s.guestStyle||s.guestStyle.key!==guestKey){
    let saved
    try{saved=JSON.parse(localStorage.getItem(guestKey))}catch{}
    s.guestStyle={key:guestKey,look:appearance.validLook(saved?.look)?saved.look:null,
      name:mod('passport').keeperName(saved?.name)}
  }
  function wear(person) {
    s.look=person?(appearance.validLook(person.look)?person.look:defaultLook):s.guestStyle.look??defaultLook
    s.alias=person?.name||s.guestStyle.name
  }
  wear(s.activeKeeper)
  function dress(){
    if(state.paused||s.selecting||ensemble.waiting||!['ready','town'].includes(s.phase))return
    explore.release()
    const person=passport?.character
    if(passport?.restoring)return ctx.toast('Checking keeper register…')
    if(passport?.account&&!person)return passport.open()
    if(person)return tailor.open(s.look,look=>passport.saveLook(look,person.id),{help:'Saved to '+person.name+' in the keeper register.'})
    const style=s.guestStyle
    tailor.open(s.look,(look,name)=>{
      if(passport?.account||s.guestStyle!==style)throw Error('Keeper changed. Reopen Character to continue.')
      Object.assign(style,{name,look})
      try{localStorage.setItem(guestKey,JSON.stringify({name,look}))}
      catch{ctx.toast('Outfit kept for this visit. Storage unavailable.')}
      wear()
    },{name:style.name||mod('passport').keeperName(state.self.name)||'Keeper',
      create:!style.look,help:'Saved on this browser for your lobby nickname.'})
  }
  root.querySelector('#rh-dress').onclick=dress
  const signIn=root.querySelector('#rh-passport')
  const passport=ctx.localRooms && mod('passport').passportAvailable()?
    mod('passport').createPassport(ctx,root,{customize:tailor.open,changed(account,character){
      signIn.textContent=character?'My keeper':account?'Create keeper':'Sign in'
      const person=claims.remember(account,character)
      explore.bindKeeper(person)
      wear(person)
      if(profile?.isOpen)profile.refresh()
    }}):null
  if (passport) {
    signIn.hidden=false
    signIn.onclick=()=>passport.open()
  }
  const refreshCard=()=>{if(profile?.isOpen)profile.refresh()}
  claims=mod('claims').createClaims(ctx,s,passport,{notice:text=>ctx.toast(text),confirmed(person){
    explore.bindKeeper(person)
    refreshCard()
  }})
  const cards=mod('callingCard').createCards(ctx,claims,s,refreshCard)
  profile=mod('profile').createProfile(ctx,root,cards)
  const arts=mod('arts').createArts(ctx,root,s,claims,bell)
  function openArts(){
    if(state.paused||s.selecting||ensemble.waiting||!['ready','town'].includes(s.phase))return
    explore.release()
    arts.open()
  }
  root.querySelector('#rh-equip').onclick=openArts
  const codex=mod('codex').createCodex(ctx,root,()=>claims.progress)
  root.querySelector('#rh-codex').onclick=()=>codex.open(entry().chart.id)
  const actors=explore.actors
  let performanceId
  const observer=mod('observe').createObserver(state,{
    catalog,
    begin(id){performanceId=id;explore.observed(id)?.reset()},
    end(id){explore.observed(id)?.reset();performanceId=null},
    strike:event=>explore.observed(performanceId)?.strike(event),
    finish:(...args)=>explore.observed(performanceId)?.finish(...args)
  })
  const setlist=mod('setlist')?.createSetlist?.(ctx,root,s,{select,import:()=>root.querySelector('#rh-files').click()})
  if (setlist) {
    const button=root.querySelector('#rh-library')
    button.hidden=false
    button.onclick=()=>setlist.open()
  }
  const results=mod('results').createResults(ctx,root,{
    retry:()=>{const {replay,takes,...plan}=s.plan; back(); prepare(plan)},
    replay:()=>{const plan={...s.plan,duet:false,loop:false,replay:s.judge.replay()}
      back(); prepare(plan)},
    rehearse:ms=>{
      const {chart,lesson,source}=s.plan
      const idx=chart.phrases?.findIndex(p=>p.start===ms)??-1
      back()
      if (lesson || idx<0) return prepare({chart,lesson,practice:true})
      const full=source??chart
      practice(ms,full.phrases?.find(p=>p.start>ms)?.start??full.duration,false,'',full)
    },
    drill:(source,item)=>{back();practiceDrill(source,item,false)},
    back:leavePerformance,practice:()=>{const original=s.plan.source??s.plan.chart;back();hud.rehearse(original)},
    teach:()=>{leavePerformance();explore.teach()}
  })
  const owner=s.owner={}
  const current=()=>s.owner===owner
  const paired=()=>!!(state.channel?.online && state.channel.peer)
  const keyCodes=()=>settings.bindings[(s.plan?.chart??entry().chart).keys]
  const padButtons=n=>({4:[6,4,5,7],5:[6,4,0,5,7],6:[6,4,14,2,5,7],7:[6,4,14,0,2,5,7]})[n]
  const padKeys=n=>state.gamepad?padButtons(n).map(i=>['A','','X','','LB','RB','LT','RT'][i]??'←'):null
  let focus, shaking=0, zoom=0, lastSound=-Infinity, previousPad=state.gamepad
  let impactAt=-Infinity,drive=0
  const clear=()=>{pressed.clear();holds.clear();focus=null;arts.reset()}
  function phase(name) {
    s.phase=name
    hud.phase(name)
    if (name==='town') {focus=null;document.activeElement?.blur?.()}
    explore.show(name==='town')
    if (name!=='results') results.hide()
  }
  function journeyAction(action,{phrase=0,id='bellhart',keys=4}={}) {
    if (!current() || s.phase!=='town') return
    if (action==='outfit')return dress()
    if (action==='arts')return openArts()
    if (action==='profile'){
      if(claims.restoring)return ctx.toast('Checking keeper register…')
      explore.release()
      return profile.open()
    }
    if (action==='alder') return explore.enterAlder()
    if (action==='latch') return explore.enterLatch()
    if (action==='resonator') return explore.enterVault()
    if (action==='dry') return explore.enterDry()
    if (action==='trial' && explore.pans){
      if(passport?.restoring)return ctx.toast('Checking keeper register…')
      const rehearsal=keys===5
      if(rehearsal && claims.hunter?.rank!=='F')return ctx.toast('Pass All Hands with four keys first.')
      const chart=mod('oar')[rehearsal?'rehearsal':'chart']
      phase('ready')
      return prepare({chart,trial:true,pans:true,rehearsal,practice:rehearsal})
    }
    const target=action==='return'?(ensemble.invitedId??id):id
    if(target==='dredger'&&!explore.drumOpen){
      if(ensemble.invitedId==='dredger')ensemble.decline()
      return ctx.toast('Take the ferry lift and send a cup at the sun wheel to open the Chain Drum.')
    }
    if (action==='watch') {
      const token=s.request={watch:id}
      s.selecting=true
      phase('approach')
      return explore.walkToEncounter(id,true).then(arrived=>{
        if (!current() || s.request!==token) return
        s.selecting=false
        s.request=null
        phase('town')
        if (!arrived) ctx.toast(id==='dredger'?'Follow the ferry lift down to the sun wheel.':'The path is blocked. Follow the road east.')
      })
    }
    phase('ready')
    if (action==='return' && !ensemble.invitedId && (s.selected?.local && s.tracks[0].chart.id===target||entry().chart.id===target))return
    refreshScore(target)
    select(0)
    const {chart}=entry()
    if (action==='duel' && !paired() && id==='bellhart') begin()
    if (action==='tuning') tuning.open(chart.keys)
    if (action==='practice') practice(chart.phrases[phrase].start,
      chart.phrases[phrase+1]?.start??chart.duration,false,'',chart,!!explore.pans)
  }
  function withBell(chart) {
    if(!s.fifth||chart.local||chart.keys!==4||chart.id!=='bellhart'||claims.hunter?.rank!=='F')return chart
    return mod('bellhartFive').arrangeFive(chart)
  }
  function arrangement(chart,weapon=s.weapon) {
    if (chart.local) return mod('library').practicePart(chart,localPart)
    const part=!weapon||weapon==='longsword'?chart:
      mod('quantum').arrange(chart,{weapon,seed:crypto.getRandomValues(new Uint32Array(1))[0]})
    return withBell(part)
  }
  function select(index) {
    s.index=index
    const track=entry()
    s.best=null
    const chart=s.selected=s.phase==='ready' && ensemble.waiting ? s.plan.chart : arrangement(track.chart)
    hud.select(s.tracks,index,settings,padKeys(chart.keys),chart)
    if (!chart.local && !chart.practice) records.get(chart).then(best=>{
      if (current() && chart===s.selected) s.best=best
    })
  }
  async function importSongs(files) {
    s.selecting=true
    hud.status('Reading local beatmaps…')
    try {
      const notices=[]
      const tracks=await mod('library').loadLibrary(files,{onWarning:text=>notices.push(text)})
      if (!current()) return
      if (!tracks.length) throw Error(notices[0]||'Choose a 4–7 key osu!mania map and its recording.')
      s.tracks=[s.tracks[0],...tracks]
      select(1)
      setlist?.refresh(notices)
      hud.status('Private practice · '+tracks.length+' arrangement'+(tracks.length===1?'':'s')+' on this device.')
    } catch(error) {hud.status(error.message);setlist?.refresh([error.message])}
    finally {if (current()) s.selecting=false}
  }
  function leavePerformance() {
    const pans=s.plan?.pans
    back()
    if(pans) phase('town')
  }
  function finishLoop() {
    if (active() && s.plan.loop) s.plan.loop=false
  }
  function back() {
    explore.cancelWalk()
    observer.stop()
    actors.reset()
    explore.pans?.reset()
    s.request=null
    s.selecting=false
    s.frozen=false
    s.retake=null
    ensemble.cancel()
    audio.stop()
    clear()
    phase('ready')
    s.plan=s.judge=s.result=s.verdict=null
    s.ending=false
    s.finalPose=false
    refreshScore()
    select(s.index)
  }
  function begin() {
    if (ensemble.waiting) { ensemble.cancel();s.plan=null;hud.status('');return }
    if (s.selecting) return
    const chart=s.selected
    prepare({chart,practice:!!chart.local,duet:!chart.local && paired() && !ensemble.privateInvite})
  }
  function practiceDrill(source,item,loop) {
    const {id,name,notes,start,end,tip}=item
    const finalImpact=notes.reduce((last,n)=>Math.max(last,n.end??n.time),0)
    const chart={...source,practice:true,drill:id,notes,finalImpact,
      duration:end,phrases:[{start,name,first:0,count:notes.length}]}
    return prepare({chart,source,start,end,practice:true,loop,drill:{name,tip}})
  }
  function practice(start,end,loop,weapon,source=entry().chart,pans=false) {
    try {
      let chart=source
      if (weapon && !chart.local) chart=mod('quantum').arrange(chart,{weapon,seed:crypto.getRandomValues(new Uint32Array(1))[0]})
      if(!pans && source===entry().chart)chart=withBell(chart)
      const full=chart
      if (start>0 || end<chart.duration) {
        const notes=chart.notes.filter(n=>n.time>=start && n.time<end)
        if (!notes.length) throw Error('This section has no notes.')
        chart={...chart,notes,phrases:chart.phrases?.filter(p=>p.start>=start && p.start<end),
          finalImpact:notes.reduce((last,n)=>Math.max(last,n.end??n.time),0)}
      }
      prepare({chart,start,end,practice:true,loop,pans,source:full})
    } catch(error) {hud.status(error.message)}
  }
  async function prepare(plan) {
    if (s.selecting || s.phase!=='ready') return
    // A hot update during a take keeps its old source, judge and replay.
    // Never launch the old score on top of the newly installed recording.
    if(!plan.chart.local && plan.chart.id==='bellhart' && plan.chart.version!==catalog.opening.version) {
      refreshScore('bellhart')
      select(0)
      if(plan.replay||plan.practice) {
        hud.status('Bellhart timing updated. Choose a new practice passage or start a new run.')
        return
      }
      plan.chart=s.selected
    }
    if(plan.chart.id==='bellhart'&&plan.chart.keys===5&&!plan.chart.local&&!plan.replay&&claims.hunter?.rank!=='F'){
      select(s.index)
      hud.status('Pass All Hands at the Knotted Oar to unlock five keys.')
      return
    }
    if (observer.watching && !plan.pans && !plan.practice && !plan.replay) {
      hud.status(observer.watching.id==='dredger'?'Your partner is at the Chain Drum beyond the sun wheel.':
        observer.watching.id==='windray'?
        'Your partner is fighting the Windray. Watch from the sea lookout or rehearse a phrase.':
        'Your partner is fighting the Bellhart. Watch at the east crossing or rehearse a phrase.')
      return
    }
    const token=s.request={}
    const eligible=catalog.campaignPlan(plan,catalog.encounter(plan.chart.id,plan.chart.version),modules)
    plan.arts=plan.replay?.arts??(eligible?claims.arts:0)
    plan.relic=plan.replay?.relic??(eligible?claims.relic:0)
    s.selecting=true
    s.plan=plan
    hud.status('')
    try {
      // An Update can land midway through a held note. Keep that source
      // running, then adopt the new audio code at the next song boundary.
      if(audio.rhythmPart!==mod('transport').rhythmPart) {
        const next=mod('transport').createTransport()
        audio.dispose()
        s.audio=audio=next
      }
      const prepared=audio.prepare(plan.trial?mod('oar'):entry(),sources,ctx.readSource,plan.chart)
      phase('approach')
      const [,arrived]=await Promise.all([prepared,plan.pans?explore.walkToPans():explore.walkToEncounter(s.tracks[0].chart.id)])
      if (!current()||s.request!==token) return
      if (!arrived)throw Error(plan.pans?'Move closer to the copper pans and try again.':
        s.tracks[0].chart.id==='dredger'?'Send a cup at the Dry Bell’s sun wheel first.':
        s.tracks[0].chart.id==='windray'?'Follow the east stairs past the loft and try again.':
        'The path is blocked. Approach the east crossing on foot.')
      if (observer.watching && !plan.pans && !plan.practice && !plan.replay) {
        back(); phase('town'); return
      }
      if (plan.duet && paired()) {
        phase('ready')
        // A private duet matches the source files. Each player may mirror
        // lanes or add guards independently on the shared song clock.
        const original=plan.chart.local?entry().chart:plan.chart
        if (original.id!==plan.chart.id || !ensemble.ready(original,plan.arts,plan.relic))
          throw Error('Could not request a duet. Try again.')
      } else {
        ensemble.decline()
        plan.duet=false
        launch(plan)
      }
    } catch(error) {
      if (current() && s.request===token) {
        leavePerformance()
        const message=error.message || 'Unable to decode this recording.'
        if (plan.pans) ctx.toast(message)
        else hud.status(message)
      }
    } finally {if (current() && s.request===token) s.selecting=false}
  }
  function judgeEvent(event) {
    if (!active() || !current() || !s.judge) return
    const hit={...event,combo:s.judge.stats.combo}
    highway.hit(hit)
    if(s.plan.pans) {
      explore.pans.hit(hit)
      if(hit.grade!=='miss') {
        const fifth=s.plan.rehearsal,center=fifth && hit.lane===2
        const pan=fifth && hit.lane>2?hit.lane-1:hit.lane
        bell.play(center?'vault':'copper',{gain:settings.effects*(hit.phase==='release'?.16:center?.26:.42),
          rate:center?1.36:[.73,.87,1.095,1.3][pan],pan:center?0:(pan-1.5)*.23})
      }
      return
    }
    actors.strike(hit)
    observer.strike(hit)
    if (s.plan.duet) ensemble.strike(hit)
    // Use the musical clock for the lens. A rolled chord strengthens the
    // same move. Dense runs keep the camera steady between accents.
    const at=audio.position()
    const gap=at-impactAt
    if(gap<58&&gap>=0)drive=Math.sign(drive)
    else if(gap>320||event.phase==='release'||event.defense!==(drive<0)){
      impactAt=at
      drive=event.grade==='miss'?-.38:event.defense?-.82:
        s.plan.chart.weapon==='hammer'?.89:event.phase==='release'?.83:gap>700?.65:.39
    }
    shaking=Math.max(shaking,event.grade==='miss'?.28:event.defense?.14:.19)
    const now=performance.now()
    if (now-lastSound<48) return
    lastSound=now
    const missed=event.grade==='miss'
    // The score carries the on-beat accent. Retain a softer reactive
    // weapon sound, starting at its transient rather than its lead-in.
    bank.play(missed?'block':event.defense?'guard':'swish'+(event.index%3),
      {offset:missed?.021:event.defense?.042:[.043,.049,.041][event.index%3],
        gain:settings.effects*(missed?.21:.15),rate:.93+(event.lane%4)*.07,pan:event.lane===0?-.17:.09})
  }
  function launch(plan,at) {
    clear()
    impactAt=-Infinity
    drive=0
    s.chapterOwner=explore.chapterOwner
    s.ending=false
    s.finalPose=false
    s.retake=null
    s.verdict=null
    s.cursor=0
    s.frozen=false
    s.plan=plan
    const timeline=mod('timing'), options={arts:plan.arts,relic:plan.relic,onJudge:event=>s.onJudge(event)}
    if(plan.loop) plan.takes??={count:0,best:0}
    s.judge=plan.replay ? timeline.createPlayback(plan.chart,plan.replay,options) :
      timeline.createJudge(plan.chart,options)
    const from=plan.start||0
    s.lead=from
    s.impact=plan.chart.finalImpact??plan.chart.duration
    s.until=Math.min(plan.end??Infinity,s.impact+ (plan.trial?2350:plan.loop||plan.pans?800:plan.chart.id==='dredger'?6400:3200))
    s.until=Math.max(s.until,s.impact+500)
    const pickup=Math.min(from,2000)
    const beginAt=at??performance.now()+Math.max(settings.approach+1200,2850)
    s.preRoll=beginAt-performance.now()
    audio.play(beginAt-pickup,from-pickup)
    const publicChart=!plan.duet&&catalog.campaignPlan(plan,catalog.encounter(plan.chart.id,plan.chart.version),modules)
    observer.start(publicChart?{id:publicChart.id,version:publicChart.version,weapon:publicChart.weapon,
      ...(publicChart.keys===5&&{keys:5})}:null)
    claims.start(plan)
    if (plan.pans) explore.pans.reset()
    actors.reset()
    phase('intro')
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (state.paused && !plan.duet) pause(true)
  }
  function finish() {
    const {chart,practice,replay}=s.plan
    const judge=s.judge
    if (!s.ending) {
      s.ending=true
      judge.finish()
      if (s.plan.takes && !replay) {
        const takes=s.plan.takes
        takes.count++
        takes.last=judge.stats.accuracy
        takes.best=Math.max(takes.best,takes.last)
      }
      if (s.plan.duet && !chart.local && ensemble.active) {
        if (ensemble.submit(judge.replay())) s.verdict ??= {pending:true}
        else {
          ensemble.cancel()
          s.verdict ??= {verified:false,reason:'Unable to send the duet replay. Your solo result is available.'}
        }
      }
      if (!s.plan.trial && !practice && !replay && !chart.local && !chart.practice) {
        s.record=records.submit(chart,judge.stats,judge.replay())
      } else s.record=null
    }
    if(s.plan.trial)return
    if (!s.finalPose && !s.plan.loop && s.until-s.impact>=2100) {
      // Never show one player's local result as a shared rescue while the
      // pair is still being scored. Slow verdicts can settle on the ledger.
      if (s.verdict?.pending) return
      s.finalPose=true
      const won=s.verdict?.verified?s.verdict.victory:judge.stats.hp>0 && judge.stats.stamina<=0
      const paired=s.verdict?.verified && won ? {paired:true,synchronized:s.verdict.synchronized,
        fullCombo:s.verdict.personal?.fullCombo && s.verdict.partner?.fullCombo}:null
      if(paired)s.until=Math.max(s.until,audio.position()-settings.audioOffset+(chart.id==='dredger'?6000:3000))
      actors.finish(won,judge.stats.hp>0,paired)
      observer.finish(won,judge.stats.hp>0,judge.stats.fullCombo)
      if (won) {
        bank.play('flash',{gain:settings.effects*.42,rate:.9})
        if(chart.id==='dredger'){
          bank.play('crack',{gain:settings.effects*.45,delay:.18,rate:.72})
          bell.play('vault',{gain:settings.effects*.39,delay:.84,rate:.78})
          bell.play('shipbell',{gain:settings.effects*.38,delay:2.65,rate:.91})
        }else if(chart.id==='windray') {
          bank.play('crack',{gain:settings.effects*.32,delay:.18,rate:1.42})
          bell.play('vault',{gain:settings.effects*.54,delay:.84,rate:1.52})
        }else{
          bank.play('slam',{gain:settings.effects*.32,delay:.18})
          bell.play('shipbell',{gain:settings.effects*.85,delay:.79})
        }
        shaking=.9
      }
    }
  }
  async function resolve() {
    const {chart,practice,replay}=s.plan
    const judge=s.judge
    if (practice) audio.stop()
    clear()
    if (!ensemble.verifying) ensemble.cancel()
    observer.stop()
    phase('results')
    const outcome=await s.record
    if (s.judge!==judge || s.phase!=='results') return
    s.result={chart,chapterOwner:s.chapterOwner,stats:judge.stats,events:judge.events,previous:outcome?.previous??null,
      takes:replay?null:s.plan.takes,
      won:s.plan.trial?mod('oar').assessment(judge.stats).passed:
        judge.stats.hp>0 && (s.plan.pans?judge.stats.accuracy>=.7:judge.stats.stamina<=0),
      trial:s.plan.trial,rehearsal:s.plan.rehearsal,arts:arts.report(),relic:s.plan.relic,
      pans:s.plan.pans,saved:!!outcome?.saved,
      duet:s.verdict,practice:!!practice,replay:!!replay,reduceMotion:settings.reduceMotion}
    if (!practice && !replay && !chart.local) {
      const shown=s.result
      claims.finish(shown,judge.replay())?.then(()=>{
        // A signed reward arrives after the score. Keep focus and the note log.
        if(shown.loot && s.result===shown && s.phase==='results')s.displayLoot(shown)
      })
    }
    s.show(s.result)
  }
  function press(lane,on,stamp,source) {
    if (lane<0 || !active() || s.ending || s.plan.replay || state.paused) return
    if (s.frozen) {
      if (!s.retake?.has(lane)) return
      if (on) { holds.set(source,lane); pressed.add(lane) }
      else { holds.delete(source); if (![...holds.values()].includes(lane)) pressed.delete(lane) }
      if (pressed.size===s.retake.size) {
        s.retake=null
        pause(false)
      }
      return
    }
    if (on===holds.has(source)) return
    const time=audio.position(stamp)-settings.audioOffset-settings.inputOffset
    if (on) {
      holds.set(source,lane)
      if (pressed.has(lane)) return
      pressed.add(lane)
      s.judge.press(lane,time)
    } else {
      holds.delete(source)
      if ([...holds.values()].includes(lane)) return
      pressed.delete(lane)
      s.judge.release(lane,time)
    }
  }
  function release() {
    if (s.frozen) return clear()
    if (active() && !s.plan.replay && pressed.size) s.judge.releaseAll(audio.position()-settings.audioOffset-settings.inputOffset)
    clear()
  }
  function pause(paused) {
    if (!active()) return
    if (s.plan.duet && ensemble.active) {
      if (paused && pressed.size) release()
      return
    }
    if (paused===s.frozen) return
    if (paused) {
      audio.pause()
      if (!s.ending && !s.plan.replay && pressed.size) {
        // Keep active hold heads in the judgement journal. A key lifted
        // while the pause overlay is up must never count as an early tail.
        const held=new Set()
        s.plan.chart.notes.forEach((n,i)=>{if(s.judge.status(i)==='held') held.add(n.lane)})
        for (const lane of pressed) if (!held.has(lane))
          s.judge.release(lane,audio.position()-settings.audioOffset-settings.inputOffset)
        s.retake=held.size?held:null
        clear()
      }
    } else {
      if (s.retake?.size) return
      audio.unlock()
      audio.resume()
    }
    s.frozen=paused
  }
  function togglePause() {
    state.controls.pause()
    pause(state.paused)
  }
  // Finish any held pad button before switching the controller poller off.
  function keyboardMode(event){
    if(!current()||state.paused||state.settingsOpen||!state.gamepad||event.repeat||
      state.padInput?.previous?.some(Boolean))return
    state.controls.gamepad(false)
  }
  for(const name of ['keydown','pointerdown'])
    window.addEventListener(name,keyboardMode,{capture:true,signal})
  function key(event) {
    if (!current()||state.settingsOpen||state.havenModal()||event.isComposing) return
    const down=event.type==='keydown'
    if (s.phase==='town' && !state.paused && explore.key(event)!==false) return
    if (s.phase==='approach' && !state.paused && down && !event.repeat &&
      ['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyC'].includes(event.code)) {
      event.preventDefault()
      back()
      phase('town')
      return
    }
    if (event.code==='Escape' && down && !event.repeat) {
      event.preventDefault()
      togglePause()
      return
    }
    if (state.paused || (down && (event.metaKey||event.altKey||event.ctrlKey))) return
    if (down && !event.repeat && event.code==='KeyV' && s.phase==='ready') {
      event.preventDefault();dress();return
    }
    if (down && !event.repeat && event.code==='KeyK' && s.phase==='ready') {
      event.preventDefault();openArts();return
    }
    if (down && !event.repeat && event.code==='Enter' && s.phase==='ready' &&
        !event.target.closest?.('button,select,input')) {
      event.preventDefault();begin();return
    }
    if (!active()) return
    if (arts.key(event,down)) {event.preventDefault();return}
    const lane=keyCodes().indexOf(event.code)
    if (lane<0) return
    event.preventDefault()
    if (!event.repeat) press(lane,down,event.timeStamp,event.code)
  }
  function pad(buttons,prev,dir,x,y) {
    if (!current()) return
    if (arts.book.isOpen) return arts.book.pad(buttons,prev,dir)
    if (tailor.isOpen) return tailor.pad(buttons,prev)
    if (setlist?.isOpen) return setlist.pad(buttons,prev,dir)
    if (passport?.isOpen) return passport.pad(buttons,prev,dir)
    if (codex.isOpen) return codex.pad(buttons,prev,dir)
    if (profile.isOpen) return profile.pad(buttons,prev,dir)
    if (s.phase==='town') return explore.pad(buttons,prev,dir,x,y)
    if (s.phase==='approach') {
      if (buttons[1]&&!prev[1]) {back();phase('town')}
      return
    }
    if (tuning.isOpen) return tuning.pad(buttons,prev,dir)
    if (hud.modal) {
      if (buttons[1]&&!prev[1]) root.querySelector('.rh-dialog').close()
      else if (buttons[0]&&!prev[0]) root.querySelector('#rh-rehearse').click()
      else if (buttons[3]&&!prev[3]) root.querySelector('#rh-loop').click()
      else if (buttons[4]&&!prev[4]) hud.changePart(-1)
      else if (buttons[5]&&!prev[5]) hud.changePart(1)
      else if (dir) {
        hud.browse(dir)
      }
      return
    }
    if (s.phase==='ready' && buttons[4]&&!prev[4]) return dress()
    if (s.phase==='ready' && buttons[1]&&!prev[1] && !s.selecting && !ensemble.waiting) return phase('town')
    if (active()) {
      if (buttons[1] && !prev[1] && (s.plan.pans || s.plan.practice && !s.plan.duet)) return leavePerformance()
      if (buttons[3] && !prev[3] && s.plan.loop) return finishLoop()
      arts.pad(buttons,prev)
      padButtons(s.plan.chart.keys).forEach((i,lane)=>{
        if (!!buttons[i]!==!!prev[i]) press(lane,!!buttons[i],performance.now(),i)
      })
      return
    }
    if (s.phase==='results' && buttons[1] && !prev[1]) return leavePerformance()
    const available=s.phase==='results'?results.buttons():hud.buttons()
    if (!available.length) return
    const pos=available.indexOf(focus)
    const defaultIndex=available.findIndex(button=>button.id==='rh-start')
    const idx=pos<0?(s.phase==='results'?available.length-1:Math.max(0,defaultIndex)):pos
    focus=available[(idx+dir+available.length)%available.length]
    if (dir) focus.focus({preventScroll:true})
    if (buttons[0]&&!prev[0]) focus.click()
  }
  for (const name of ['keydown','keyup']) window.addEventListener(name,key,{capture:true,signal})
  window.addEventListener('wheel',event=>{
    if(!current()||state.paused||state.settingsOpen||state.havenModal()||event.defaultPrevented||
      event.ctrlKey||event.metaKey||!event.deltaY||s.frozen||s.plan?.pans&&active())return
    if(s.phase!=='town'&&!active())return
    if(explore.wheel(event,active()))event.preventDefault()
  },{passive:false,signal})
  for (const name of ['pointerdown','keydown']) window.addEventListener(name,()=>audio.unlock(),{signal})
  function loseFocus() {
    explore.interrupt()
    explore.release()
    if (active() && !state.paused && !(s.plan.duet && ensemble.active)) togglePause()
    else release()
  }
  window.addEventListener('blur',loseFocus,{signal})
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) loseFocus()
  },{signal})
  state.havenPad=pad
  state.havenInDuet=()=>active() && !!s.plan?.duet && ensemble.active
  state.havenModal=()=>tailor.isOpen||tuning.isOpen||hud.modal||!!setlist?.isOpen||!!passport?.isOpen||codex.isOpen||explore.mapOpen||profile.isOpen||arts.book.isOpen
  state.havenPacket=m=>{
    if (m.op==='profile'||m.online===false) cards.receive(m,profile.isOpen)
    if (m.op==='profile') return
    if (m.op==='performance'||m.online===false) observer.receive(m)
    if (m.op==='travel' || m.online===false) explore.receive(m)
    if (m.op!=='travel') ensemble.receive(m)
  }
  s.onJudge=judgeEvent
  s.displayLoot=results.displayLoot
  s.show=result=>{
    if(!result.trial){
      explore.encounter(result)
      if(result.pans) result.nextHook=explore.nextLesson()?.name
    }
    results.show(result)
  }
  if (s.selecting) {
    s.selecting=false;s.request=null
    if (s.phase==='approach') {s.phase='town';s.plan=null}
  }
  if (s.phase==='town' || (s.phase==='ready' && !ensemble.waiting)) refreshScore()
  select(s.index)
  phase(s.phase)
  if (s.phase==='results' && s.result) s.show(s.result)

  function frame(dt,t) {
    ensemble.update(dt)
    cards.update(profile.isOpen)
    const songMs=active()?audio.position()-settings.audioOffset:s.phase==='results'?s.until:0
    root.hidden=!!state.paused
    if (previousPad!==state.gamepad) {
      if(!state.gamepad){
        // A disconnect can strand numeric button sources. The keyboard
        // can still be holding the same lane, so preserve its edges.
        for(const [source,lane] of holds)if(typeof source==='number')
          press(lane,false,performance.now(),source)
        arts.releasePad()
        explore.releasePad()
      }
      previousPad=state.gamepad
      if (tailor.isOpen)tailor.hints()
      if (s.phase==='ready')hud.select(s.tracks,s.index,settings,padKeys(s.selected.keys),s.selected)
    }
    audio.setVolume(state.settings.sound===false || document.hidden?0:settings.music,settings.noteGuide)
    let upcoming=null,elapsed=99
    if(s.phase==='ready'&&!s.selecting&&!ensemble.waiting&&!claims.restoring&&
        s.selected?.id==='bellhart'&&!s.selected.local&&
        (s.selected.keys===5)!==!!(s.fifth&&claims.hunter?.rank==='F'))select(s.index)
    if(s.phase==='ready' && !s.selecting && !ensemble.waiting && ensemble.invitedId &&
        (ensemble.invitedId!=='dredger'||explore.drumOpen)&&
        !state.havenModal() && !entry().chart.local && entry().chart.id!==ensemble.invitedId){
      refreshScore(ensemble.invitedId)
      select(0)
      hud.status('Your partner is ready for a duet.')
    }
    if (s.phase==='ready') hud.readyView({peer:paired(),waiting:ensemble.waiting,
      invited:ensemble.invited,privateInvite:ensemble.privateInvite,
      canSync:entry().chart.local && mod('library').canPracticeSync?.(entry().chart),
      busy:s.selecting,best:!!s.best})
    if (active()) {
      if (audio.state!=='running' && !state.paused && !s.plan.duet) togglePause()
      pause(!!state.paused)
      const pos=audio.position()-settings.audioOffset
      elapsed=Math.max(0,(pos+settings.audioOffset-s.lead+(s.preRoll??3000))/1000)
      const {chart,replay,practice,duet,loop}=s.plan
      if (s.phase==='intro' && pos>=s.lead) phase('playing')
      if (!s.frozen) {
        const judgedTime=pos-(replay?0:settings.inputOffset)
        s.judge.advance(judgedTime)
        if (Math.min(pos,judgedTime)>s.impact+200) finish()
      }
      const notes=chart.notes
      while (s.cursor<notes.length && s.judge.status(s.cursor)!=='pending') s.cursor++
      const note=notes[s.cursor]
      if (note) upcoming={inMs:note.time-pos,lane:note.lane,defense:s.judge.defense(s.cursor)}
      const phrase=chart.phrases?.findLast(p=>p.start<=Math.max(pos,s.lead))
      const clock=pos-s.lead
      const total=Math.max(1,s.impact-s.lead)
      const labels=padKeys(chart.keys)??keyCodes()
      const hint=s.retake?.size?'Hold '+Array.from(s.retake,i=>labels[i].replace(/^Key/,'')).join(' + ')+' to resume':
        clock<0 && s.plan.takes?.count && !replay?
          'Last '+(s.plan.takes.last*100).toFixed(2)+'%   ·   Best '+(s.plan.takes.best*100).toFixed(2)+'%':
        s.plan.drill?s.plan.drill.tip:
        s.plan.rehearsal && pos<2450?'Ring the center bell with '+mod('settings').legend(labels[2])+'.':
        s.plan.trial && pos<1750?'Listen for four knocks. Come in with the fiddle.':
        s.plan.lesson?mod('tutor').hint(chart,s.judge,pos-(replay?0:settings.inputOffset),labels):
        !s.judge.stats.hp?'Downed · Keep playing to practice, or return to retry.':''
      hud.battle({alias:s.alias,stats:s.judge.stats,song:chart.title,title:phrase?.name,clock:Math.min(clock,total),pans:s.plan.pans,
        take:!replay&&s.plan.takes?Math.max(1,s.plan.takes.count+Number(!s.ending)):0,pad:state.gamepad,
        trial:s.plan.trial,rehearsal:s.plan.rehearsal,
        hint,total,mode:ensemble.reconnecting?'Rejoining · '+ensemble.secondsLeft+'s':
          replay?'Replay':duet&&(ensemble.active||s.verdict?.verified)?(practice?'Practice duet':'Duet'):practice?'Practice':'',loop})
      if (!s.frozen && pos>=s.until) {
        if (loop) launch(s.plan)
        else resolve()
      }
    }
    const {reduceMotion,reduceFlashes}=settings
    const paused=s.frozen && active()
    const age=Math.max(0,(songMs+settings.audioOffset-impactAt)/1000)
    const impact=active()&&!s.finalPose&&age<.42?drive*Math.sin(Math.PI*age/.42)*Math.exp(-age*4.7):0
    const view={phase:s.phase,impact,blocked:tailor.isOpen||profile.isOpen||arts.book.isOpen,weapon:(s.plan?.chart??s.selected).weapon??'longsword',
      relic:s.plan?.relic??claims.relic,partnerRelic:s.partnerRelic,
      partnerWeapon:ensemble.partnerWeapon??s.verdict?.partner?.weapon??(s.plan?.chart.local?s.partnerWeapon:undefined),
      fullCombo:s.plan?.chart?.id==='dredger'&&s.plan.duet&&(s.verdict||ensemble.active)?
        !!(s.verdict?.verified&&s.verdict.personal?.fullCombo&&s.verdict.partner?.fullCombo):s.judge?.stats.fullCombo??false,
      upcoming,reconnecting:ensemble.reconnecting,peer:!!(s.plan?.duet && (ensemble.active||s.verdict?.verified)),reduceMotion,
      reduceFlashes,flashes:!reduceFlashes,reducedMotion:reduceMotion,impactStrength:shaking,shake:shaking*(settings.cameraShake??1),
      zoom:reduceMotion?0:zoom*(settings.cameraMotion??1),cameraMotion:settings.cameraMotion,
      personalFx:settings.personalFx,partyFx:settings.partyFx,enemyFx:settings.enemyFx,
      elapsed,paused,songMs}
    shaking*=Math.exp(-dt*16)
    zoom+=((s.finalPose&&active() ? .67 : active() ? .15 : 0)-zoom)*(1-Math.exp(-dt*3.5))
    if(s.plan?.pans) view.lesson={active:true,elapsed,phase:s.phase,paused,upcoming,
      trial:s.plan.trial,rehearsal:s.plan.rehearsal,
      passed:!!(s.plan.trial && !s.plan.rehearsal && !s.plan.replay && s.ending && s.judge && mod('oar').assessment(s.judge.stats).passed),
      labels:padKeys(s.plan.chart.keys)??keyCodes().map(mod('settings').legend)}
    const showNotes=elapsed>=.85
    const artTime=songMs-(s.plan?.replay?0:settings.inputOffset)
    view.art=arts.frame(artTime,showNotes&&active()&&!s.ending)
    observer.update(s.frozen?0:dt,songMs,view.art)
    explore.frame(dt,t,view,observer.watching)
    hud.travel(view.distance,state.gamepad,s.plan?.pans,s.request?.watch??s.tracks[0].chart.id)
    root.classList.toggle('rh-forming',!showNotes)
    const chart=s.plan?.chart??entry().chart
    highway.draw({chart,phase:showNotes?s.phase:'forming',settings,pressed,keys:padKeys(chart.keys)??keyCodes(),
      judge:s.judge,artTime,time:active()?audio.position()-settings.audioOffset+settings.visualOffset:0})
  }
  function dispose() {
    events.abort()
    if (current()) {
      ensemble.dispose()
      audio.dispose()
      s.owner=null
      state.havenSession=state.havenPacket=state.havenPad=state.havenModal=state.havenInDuet=null
    }
    records.dispose()
    observer.dispose()
    arts.dispose()
    explore.dispose()
    tailor.dispose()
    passport?.dispose()
    claims.dispose()
    codex.dispose()
    profile.dispose()
    setlist?.dispose()
    bell.dispose()
    bank.dispose()
    results.dispose()
    tuning.dispose()
    hud.dispose()
    highway.dispose()
    root.remove()
  }
  return {frame,dispose}
}
