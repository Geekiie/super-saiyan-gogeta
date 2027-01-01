// The song clock never waits on persistence. Keep only this visit's work
// in the session so an update during a duel can finish the same attempt.
const messages = {
  sign_in:'Your session changed. Sign in before your next duel.',
  character_required:'Create a keeper in the register to record clears.',
  invalid_attempt:'This duel expired or another duel started on your account.',
  invalid_chart:'The server has a different arrangement. Check for an update.',
  invalid_arts:'Your keeper’s arts changed. Check the register and try again.',
  invalid_relic:'That relic isn’t available. Check your rescues and reopen the book.',
  rank_required:'Pass All Hands in the Knotted Oar to unlock the center bell.',
  invalid_replay:'The server could not verify this performance.',
  unavailable:'Couldn’t confirm this duel. Check your codex after reconnecting.'
}


async function submit(action,body) {
  const timeout = new AbortController()
  const timer = setTimeout(()=>timeout.abort(),action === 'start' ? 3500 : 7000)
  try {
    const response = await fetch('/haven/character/'+action,{
      method:'POST',mode:'same-origin',credentials:'same-origin',redirect:'error',
      referrerPolicy:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),signal:timeout.signal
    })
    const data = await response.json()
    if (response.ok && data && !data.error) return data
    if (typeof data?.error === 'string') return {error:data.error}
  } catch { /* Report the failed save through the active view only. */ }
  finally { clearTimeout(timer) }
  return {error:'unavailable'}
}

function loadGuest(name,mastery,id) {
  // Preserve the original Bellhart key verbatim. Put new creature IDs
  // before the version so even a nickname containing dots cannot collide.
  const prefix=id==='bellhart'?'':id+'.'
  const guest = {name,key:'haven.guest.codex.'+prefix+'1.'+name,entry:null}
  try {
    const raw = localStorage.getItem(guest.key)
    if (!raw || raw.length > 2048) return guest
    const {seen,clears,mastery:grade,best,fullComboClear} = JSON.parse(raw)
    if (seen === true && Number.isSafeInteger(clears) && clears >= 0 &&
        mastery.grades.includes(grade) && Number.isFinite(best.accuracy) &&
        best.accuracy >= 0 && best.accuracy <= 1 && best.score === Math.round(best.accuracy*1e6) &&
        typeof best.fullCombo === 'boolean' && ['longsword','daggers','hammer'].includes(best.weapon)) {
      const {score,accuracy,fullCombo,weapon} = best
      guest.entry = {seen,clears,mastery:grade,best:{score,accuracy,fullCombo,weapon,
        ...(id==='bellhart'&&best.keys===5&&{keys:5})},
        fullComboClear:mastery.storyFacts({clears,mastery:grade,fullComboClear}).crossing}
    }
  } catch { /* Storage may be disabled or an old record damaged. */ }
  return guest
}

function guestHunter(name){
  const key='haven.guest.hunter.1.'+name
  let entry=null
  try{
    const raw=localStorage.getItem(key)
    if(raw && raw.length<=256){
      const {rank,score,accuracy,fullCombo}=JSON.parse(raw)
      if(rank==='F' && Number.isFinite(accuracy) && accuracy>=.8 && accuracy<=1 &&
        score===Math.round(accuracy*1e6) && typeof fullCombo==='boolean')
        entry={rank,score,accuracy,fullCombo}
    }
  }catch{}
  return {key,name,entry}
}

export function createClaims(ctx,session,passport,{notice,confirmed}={}) {
  const mastery = ctx.modules['haven/mastery.js']
  const catalog=ctx.modules['haven/catalog.js']
  const oar=ctx.modules['haven/oar.js']
  const skills=ctx.modules['haven/musicianship.js']
  function official(plan) {
    const chart=plan?.chart
    if(plan?.trial){
      if(!oar || !plan.pans || plan.rehearsal || plan.practice || plan.replay || plan.duet || plan.loop ||
          plan.start || plan.end || !chart || chart.id!==oar.chart.id || chart.keys!==4 ||
          (chart!==oar.chart && JSON.stringify(chart)!==JSON.stringify(oar.chart)))return
      const {id,version,keys,duration,weapon}=chart
      return {id,version,keys,duration,weapon}
    }
    const entry=chart && catalog.encounter(chart.id,chart.version)
    return entry && catalog.campaignPlan(plan,entry,ctx.modules)
  }
  const name = ctx.state.self?.name || ctx.state.name || 'Guest'
  const shared = session.keeperClaims ??= {attempt:null,queue:Promise.resolve()}
  if(shared.arts?.name!==name){
    const key='haven.arts.1.'+name
    let mask=0
    try{mask=Number(localStorage.getItem(key))}catch{}
    shared.arts={name,key,mask}
  }
  if(shared.relic?.name!==name){
    const key='haven.relic.1.'+name
    let id=0
    try{id=Number(localStorage.getItem(key))}catch{}
    shared.relic={name,key,id}
  }
  if(shared.hunter?.name!==name)shared.hunter=guestHunter(name)
  if(skills && shared.scores?.name!==name){
    const key='haven.guest.marks.1.'+name
    let entries
    try{
      const raw=localStorage.getItem(key)
      if(raw?.length<=8192)entries=JSON.parse(raw)
    }catch{}
    shared.scores={key,name,marks:skills.improve(entries)}
  }
  if (shared.guest?.name !== name) {
    shared.guest = loadGuest(name,mastery,catalog.opening.id)
    shared.volumes = null
  }
  // An in-flight attempt from the previous client can still hold a
  // reference to the original guest object. Retain that object on reload.
  const volumes=shared.volumes??=new Map([[catalog.opening.id,shared.guest]])
  for(const {id} of catalog.encounters)if(!volumes.has(id))volumes.set(id,loadGuest(name,mastery,id))
  const owner = shared.owner = {passport,notice,confirmed}
  function remember(account,character) {
    shared.identity=account?.id && character?.id ? {accountId:account.id,id:character.id} : null
    if (shared.confirmed?.id!==character?.id) shared.confirmed=null
    return shared.confirmed?.revision>character?.revision?shared.confirmed:character
  }
  if(!passport?.restoring)remember(passport?.account,passport?.character)
  // Serialise starts with preceding finishes. A quick retry must not
  // supersede a preceding, completed performance still being saved.
  function schedule(task) {
    const job = shared.queue.then(task)
    shared.queue = job.catch(()=>{})
    return job
  }
  function report(code) {
    shared.owner?.notice?.(Object.hasOwn(messages,code) ? messages[code] : messages.unavailable)
    if (code === 'sign_in') shared.owner?.passport?.refresh?.()
  }
  function start(plan) {
    if (shared.owner !== owner) return
    shared.attempt = null
    const chart = official(plan)
    if (!chart) return
    if(plan.arts&&!plan.trial)chart.arts=plan.arts
    if(plan.relic&&!plan.trial){
      if(!owned().includes(plan.relic)||plan.relic!==relic())return report('invalid_relic')
      chart.relic=plan.relic
    }
    // During an update, retain the previous claim binding strictly as
    // the expected account. The Worker still checks the HttpOnly session
    // on both requests. Never downgrade this attempt to a guest clear.
    const prior=passport?.restoring?shared.identity:null
    const accountId = passport?.account?.id ?? prior?.accountId
    const keeper = passport?.character ?? (prior && session.activeKeeper?.id===prior.id?session.activeKeeper:null)
    if (!accountId) {
      if(chart.keys===5&&shared.hunter.entry?.rank!=='F')return report('rank_required')
      shared.attempt = {chart:plan.chart,arts:chart.arts,relic:chart.relic,guest:plan.trial?shared.hunter:volumes.get(chart.id),scores:shared.scores}
      return
    }
    if (!keeper?.id) return report('character_required')
    const current = {chart:plan.chart,accountId,id:keeper.id,cleared:!!keeper.enemies?.[chart.id]?.clears}
    shared.attempt = current
    current.ready = schedule(async ()=>{
      if (shared.attempt !== current && !current.finishing) return
      const data = await submit('start',{accountId,chart})
      if (typeof data.attempt === 'string' && data.attempt) current.token = data.attempt
      else current.error = data.error || 'unavailable'
    })
    return current.ready
  }
  function finish(result,replay) {
    const run = shared.attempt
    if (!run || result?.chart !== run.chart || !official(result) ||
        !replay?.finished || replay.chartId !== run.chart.id ||
        !Array.isArray(replay.inputs)) return
    const entry=catalog.encounter(run.chart.id,run.chart.version)
    shared.attempt = null
    run.finishing = true
    if (run.guest) {
      if(run.arts!==replay.arts||run.relic!==replay.relic)return
      const prior = run.guest.entry
      if(result.trial){
        if(!oar.assessment(result.stats).passed)return
        const {score,accuracy,fullCombo}=result.stats
        if(prior && (accuracy<prior.accuracy || accuracy===prior.accuracy && (!fullCombo || prior.fullCombo)))return
        run.guest.entry={rank:'F',score,accuracy,fullCombo}
        try{localStorage.setItem(run.guest.key,JSON.stringify(run.guest.entry))}
        catch{shared.owner?.notice?.('Rank earned for this visit. Device storage is unavailable.')}
        return
      }
      const next = mastery.advance(prior,result,entry)
      if (next === prior) return
      run.guest.entry = next
      try { localStorage.setItem(run.guest.key,JSON.stringify(next)) }
      catch { shared.owner?.notice?.('Guest codex updated for this visit. Device storage is unavailable.') }
      if(!prior?.clears&&next.clears){
        result.loot=enemyIds.indexOf(entry.id)
        shared.owner?.notice?.('1 skill point earned · Press K in Dunlin to equip arts and relics')
      }
      if(skills && run.scores){
        const mark=skills.measure(run.chart,result.stats,result.events)
        if(mark){
          run.scores.marks=skills.improve(run.scores.marks,mark)
          try{localStorage.setItem(run.scores.key,JSON.stringify(run.scores.marks))}
          catch{shared.owner?.notice?.('Training marks kept for this visit only.')}
        }
      }
      return
    }
    const done = schedule(async ()=>{
      if (!run.token) return report(run.error)
      const body = {accountId:run.accountId,attempt:run.token,replay}
      let data = await submit('finish',body)
      // A lost reply may have committed. Retry the identical nonce and
      // journal, never issue a replacement start for a completed duel.
      if (data.error === 'unavailable' || data.error === 'too_early') {
        await new Promise(resolve=>setTimeout(resolve,data.error === 'too_early' ? 1500 : 350))
        data = await submit('finish',body)
      }
      if (!data.character || data.character.id !== run.id) return report(data.error)
      const current = shared.owner?.passport
      if (current?.restoring && shared.identity?.accountId===run.accountId && shared.identity.id===run.id) {
        shared.confirmed=data.character
      } else if (current?.account?.id === run.accountId && current.character?.id === run.id) {
        shared.confirmed = data.character
        shared.owner.confirmed?.(data.character)
        if (entry && !run.cleared && result.stats?.hp > 0 && result.stats.stamina === 0 &&
            data.character.enemies?.[entry.id]?.clears === 1) {
          result.loot=enemyIds.indexOf(entry.id)
          shared.owner.notice?.(entry.name.replace(/^The /,'')+' entered in your codex · 1 skill point earned')
        }
      }
      // Updating the optional register must not defer the next song's start.
      shared.owner?.passport?.refresh?.()
    })
    return done
  }
  function registered(){
    if(passport?.restoring)return shared.identity?session.activeKeeper:null
    const person=passport?.character
    return person && shared.confirmed?.id===person.id && shared.confirmed.revision>person.revision ?
      shared.confirmed : person
  }
  function progress() {
    if (passport?.restoring) return {name,authenticated:false,enemies:{},skillPoints:0}
    if (passport?.account?.id) {
      const person=registered()
      return {name:person?.name ?? passport.account?.displayName ?? name,authenticated:true,
        enemies:person?.enemies ?? {},skillPoints:person?.skillPoints ?? 0}
    }
    const enemies={}
    let skillPoints=0
    for(const [id,{entry}] of volumes) if(entry){
      enemies[id]=entry
      if(entry.clears)skillPoints++
    }
    return {name:session.guestStyle?.name||name,authenticated:false,enemies,skillPoints}
  }
  function dispose() {
    if (shared.owner === owner) shared.owner = null
  }
  const privateBook=()=>!!passport?.account?.id
  function validMask(mask,points){
    return Number.isInteger(mask)&&mask>=0&&mask<16&&[1,2,4,8].filter(bit=>bit&mask).length<=points
  }
  function arts(){
    const keeper=registered()
    const mask=keeper?.arts??(privateBook()?0:shared.arts.mask)
    return validMask(mask,keeper?.skillPoints??progress().skillPoints)?mask:0
  }
  const enemyIds=[null,'bellhart','windray','dredger']
  function owned(){
    const enemies=progress().enemies
    return [1,2,3].filter(i=>enemies[enemyIds[i]]?.clears>0)
  }
  function relic(){
    const id=registered()?.relic??(privateBook()?0:shared.relic.id)
    return owned().includes(id)?id:0
  }
  async function equip(mask,id=relic()){
    if(shared.owner!==owner||passport?.restoring)throw Error('Wait for your keeper to return.')
    if(!validMask(mask,progress().skillPoints))throw Error('Earn a point by clearing a new creature.')
    if(id!==0&&!owned().includes(id))throw Error(messages.invalid_relic)
    if(!privateBook()){
      shared.arts.mask=mask
      shared.relic.id=id
      try{
        localStorage.setItem(shared.arts.key,String(mask))
        localStorage.setItem(shared.relic.key,String(id))
      }catch{notice?.('Equipment saved for this visit only. Device storage is unavailable.')}
      return
    }
    const accountId=passport.account.id,person=registered()?.id
    if(!person)throw Error('Create a keeper before assigning points.')
    const artChanged=arts()!==mask,relicChanged=relic()!==id
    if(!artChanged&&!relicChanged)return
    const body={accountId,...(artChanged&&{arts:mask}),...(relicChanged&&{relic:id})}
    const data=await schedule(()=>submit(artChanged?'arts':'relic',body))
    const keeper=data.character
    if(!keeper||keeper.id!==person||passport?.account?.id!==accountId||registered()?.id!==person||
        shared.owner!==owner||keeper.revision<registered().revision||(keeper.arts??0)!==mask||(keeper.relic??0)!==id){
      passport?.refresh?.()
      throw Error(messages[data.error]??'The keeper changed. Reopen Arts and try again.')
    }
    shared.confirmed=keeper
    confirmed?.(keeper)
    passport.refresh?.()
  }
  return {start,finish,remember,get progress(){return progress()},dispose,
    equip,get arts(){return arts()},
    get relic(){return relic()},get owned(){return owned()},
    get restoring(){return !!passport?.restoring},
    get hunter(){return passport?.restoring?null:privateBook()?registered()?.hunter:shared.hunter.entry},
    get marks(){return passport?.restoring?[]:(privateBook()?registered()?.marks:shared.scores?.marks)??[]}}
}
