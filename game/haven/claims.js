// The song clock never waits on persistence. Keep only this visit's work
// in the session so an update during a duel can finish the same attempt.
const messages = {
  sign_in:'Your session changed. Sign in before your next duel.',
  character_required:'Create a keeper in the register to record clears.',
  invalid_attempt:'This duel expired or another duel started on your account.',
  invalid_chart:'The server has a different arrangement. Check for an update.',
  invalid_replay:'The server could not verify this performance.',
  unavailable:'Couldn’t confirm this duel. Check your codex after reconnecting.'
}

function official(plan) {
  if (!plan || plan.local || plan.practice || plan.replay || plan.lesson ||
      plan.loop || plan.start || plan.end) return
  const chart = plan.chart
  if (!chart || chart.local || chart.tutorial || chart.modifiers != null ||
      chart.id !== 'bellhart' || chart.version !== 1 || chart.keys !== 4 ||
      chart.duration !== 66000 || chart.finalImpact !== 55034 || chart.phrases?.length !== 10) return
  const {id,version,keys,duration,weapon,seed,algorithmVersion} = chart
  const heads = weapon === 'longsword' ? 90 : weapon === 'hammer' ? 142 : weapon === 'daggers' ? 141 : 0
  // A seeded campaign arrangement is unranked (chart.practice). The
  // enclosing plan distinguishes campaign play from a rehearsal.
  if (!heads || chart.notes?.length !== heads || (seed == null ?
    chart.practice || weapon !== 'longsword' || algorithmVersion != null :
    !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || algorithmVersion !== 1)) return
  return {id,version,keys,duration,weapon,seed,algorithmVersion}
}

async function submit(action,body) {
  const timeout = new AbortController()
  const timer = setTimeout(()=>timeout.abort(),action === 'start' ? 3500 : 7000)
  try {
    const response = await fetch('/haven/character/'+action,{
      method:'POST',mode:'same-origin',credentials:'same-origin',redirect:'error',
      referrerPolicy:'no-referrer',cache:'no-store',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),signal:timeout.signal
    })
    const data = await response.json()
    if (response.ok && data && !data.error) return data
    if (typeof data?.error === 'string') return {error:data.error}
  } catch { /* Report the failed save through the active view only. */ }
  finally { clearTimeout(timer) }
  return {error:'unavailable'}
}

function loadGuest(name,mastery) {
  const guest = {name,key:'haven.guest.codex.1.'+name,entry:null}
  try {
    const raw = localStorage.getItem(guest.key)
    if (!raw || raw.length > 2048) return guest
    const {seen,clears,mastery:grade,best} = JSON.parse(raw)
    if (seen === true && Number.isSafeInteger(clears) && clears >= 0 &&
        mastery.grades.includes(grade) && Number.isFinite(best.accuracy) &&
        best.accuracy >= 0 && best.accuracy <= 1 && best.score === Math.round(best.accuracy*1e6) &&
        typeof best.fullCombo === 'boolean' && ['longsword','daggers','hammer'].includes(best.weapon)) {
      const {score,accuracy,fullCombo,weapon} = best
      guest.entry = {seen,clears,mastery:grade,best:{score,accuracy,fullCombo,weapon}}
    }
  } catch { /* Storage may be disabled or an old record damaged. */ }
  return guest
}

export function createClaims(ctx,session,passport,{notice}={}) {
  const mastery = ctx.modules['haven/mastery.js']
  const name = ctx.state.self?.name || ctx.state.name || 'Guest'
  const shared = session.keeperClaims ??= {attempt:null,queue:Promise.resolve()}
  if (shared.guest?.name !== name) shared.guest = loadGuest(name,mastery)
  const owner = shared.owner = {passport,notice}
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
    const accountId = passport?.account?.id
    const keeper = passport?.character
    if (!accountId) {
      shared.attempt = {chart:plan.chart,guest:shared.guest}
      return
    }
    if (!keeper?.id) return report('character_required')
    const current = {chart:plan.chart,accountId,id:keeper.id,cleared:!!keeper.enemies?.bellhart?.clears}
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
    shared.attempt = null
    run.finishing = true
    if (run.guest) {
      const prior = run.guest.entry
      const next = mastery.advance(prior,result)
      if (next === prior) return
      run.guest.entry = next
      try { localStorage.setItem(run.guest.key,JSON.stringify(next)) }
      catch { shared.owner?.notice?.('Guest codex updated for this visit. Device storage is unavailable.') }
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
      if (current?.account?.id === run.accountId && current.character?.id === run.id) {
        shared.confirmed = data.character
        if (!run.cleared && result.stats?.hp > 0 && result.stats.stamina === 0 &&
            data.character.enemies?.bellhart?.clears === 1)
          shared.owner.notice?.('Bellhart entered in your codex · 1 skill point earned')
      }
      // Updating the optional register must not defer the next song's start.
      shared.owner?.passport?.refresh?.()
    })
    return done
  }
  function progress() {
    if (passport?.account?.id) {
      let person = passport.character
      if (person && shared.confirmed?.id === person.id && shared.confirmed.revision > person.revision)
        person = shared.confirmed
      return {name:person?.name ?? passport.account.displayName,authenticated:true,
        enemies:person?.enemies ?? {},skillPoints:person?.skillPoints ?? 0}
    }
    const entry = shared.guest.entry
    return {name:shared.guest.name,authenticated:false,enemies:entry ? {bellhart:entry} : {},
      skillPoints:entry?.clears ? 1 : 0}
  }
  function dispose() {
    if (shared.owner === owner) shared.owner = null
  }
  return {start,finish,get progress(){return progress()},dispose}
}
