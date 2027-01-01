// Personal bests are local to this browser. Store just the replay and derive
// the result from the installed chart on every read. No accounts or ranking.
const database = 'ssg:rhythm-haven:records'
const storeName = 'best'
const maxChars = 3_000_000
const maxInputs = 100_000

// Keep a small session fallback even across world changes when storage is
// unavailable. Persisted records don't need a second, potentially stale copy.
const memory = new Map()
let used = 0
function remember(key, text) {
  used -= memory.get(key)?.length ?? 0
  memory.delete(key)
  if (!text) return
  memory.set(key, text)
  used += text.length
  while (used > 2*maxChars || memory.size > 100) {
    const oldest = memory.keys().next().value
    used -= memory.get(oldest).length
    memory.delete(oldest)
  }
}

function identity(timing, chart) {
  // Only standard, authored charts are eligible. A practice arrangement may
  // retain the base chart's identifier and version.
  const validId = value => typeof value === 'string' && /^[\w.-]{1,80}$/.test(value)
  if (!chart || chart.local || chart.practice || chart.seed != null ||
      chart.generatorVersion != null || chart.algorithmVersion != null || chart.modifiers != null ||
      !validId(chart.id) || chart.id.startsWith('local-') ||
      (chart.weapon != null && !validId(chart.weapon)) ||
      !Number.isSafeInteger(chart.version) || chart.version < 1 ||
      !Number.isInteger(chart.keys) || chart.keys < 4 || chart.keys > 7 ||
      !Number.isFinite(chart.duration) || chart.duration <= 0 || chart.duration > 86_400_000 ||
      !Array.isArray(chart.notes) || !chart.notes.length || chart.notes.length > 50_000) return null
  const info = timing.chartInfo(chart)
  const rules = timing.defaultRules
  return {info, rules, key:JSON.stringify([info, rules])}
}

function verify(timing, chart, {info, rules}, replay) {
  if (!replay || replay.finished !== true || !Number.isFinite(replay.time) ||
      replay.time < chart.duration-.001 || replay.time > chart.duration+120000 ||
      !Array.isArray(replay.inputs) || replay.inputs.length > maxInputs ||
      Object.keys(info).some(key => replay[key] !== info[key]) ||
      replay.version !== rules.version || replay.commitMs !== rules.commitMs ||
      replay.graceMs !== rules.graceMs ||
      Object.keys(rules.windows).some(key => replay.windows?.[key] !== rules.windows[key])) return null
  // replayJudge verifies chart compatibility, timing order, lanes and edges.
  // Supply only known metadata, never arbitrary properties from local storage.
  if (replay.inputs.length) {
    const first = replay.inputs[0]?.[0]
    if (!Number.isFinite(first) || first < -120000) return null
  }
  const judge = timing.replayJudge(chart, {
    ...info, ...rules, time:replay.time, finished:true, inputs:replay.inputs,
    ...(replay.arts!==undefined?{arts:replay.arts}:{}),
    ...(replay.relic!==undefined?{relic:replay.relic}:{})
  })
  return {stats:judge.stats, replay:judge.replay()}
}

function better(candidate, prior) {
  return candidate && (!prior || candidate.score > prior.score ||
    (candidate.score === prior.score && candidate.accuracy > prior.accuracy))
}

// IndexedDB serializes overlapping readwrite transactions across tabs. The
// read, comparison and possible replacement must happen in ONE transaction.
function transact(key, writing, choose) {
  return new Promise(resolve => {
    let done = false, tx, stored, result, pending
    const timer = setTimeout(fallback, 2000)
    function fallback() {
      if (done) return
      done = true
      clearTimeout(timer)
      try { tx?.abort() } catch {}
      const choice = choose(stored)
      if (choice.write) remember(key, choice.write)
      resolve(choice.result)
    }
    try {
      const open = globalThis.indexedDB.open(database, 1)
      open.onupgradeneeded = () => open.result.createObjectStore(storeName)
      open.onerror = open.onblocked = fallback
      open.onsuccess = () => {
        const db = open.result
        try {
          if (done) return
          tx = db.transaction(storeName, writing ? 'readwrite' : 'readonly')
          tx.onabort = fallback
          const store = tx.objectStore(storeName)
          const read = store.get(key)
          read.onsuccess = () => {
            if (done) return
            stored = read.result
            pending = memory.get(key)
            const choice = choose(stored)
            result = choice.result
            if (choice.write) {
              try { store.put(choice.write, key) }
              catch { fallback() }
            }
          }
          tx.oncomplete = () => {
            if (done) return
            done = true
            clearTimeout(timer)
            // A separate failed submission may have queued a newer best.
            if (writing && pending === memory.get(key)) remember(key, null)
            resolve(result)
          }
        } catch { fallback() }
        finally { db.close() }
      }
    } catch { fallback() }
  })
}

export function createRecords(timing) {
  let closed = false
  async function run(chart, submission) {
    const unavailable = submission ? {previous:null, saved:false} : null
    try {
      if (closed) return unavailable
      const scope = identity(timing, chart)
      if (!scope) return unavailable
      let candidate, text
      if (submission) {
        candidate = verify(timing, chart, scope, submission.replay)
        if (!candidate || ['score','accuracy','judged','total'].some(
          key => submission.stats?.[key] !== candidate.stats[key])) return unavailable
        text = JSON.stringify(candidate.replay)
        if (text.length > maxChars) return unavailable
      }
      function decode(value) {
        if (typeof value !== 'string' || value.length > maxChars) return null
        try { return verify(timing, chart, scope, JSON.parse(value)) }
        catch { return null }
      }
      return await transact(scope.key, !!submission, stored => {
        const disk = decode(stored)
        const session = decode(memory.get(scope.key))
        const useSession = better(session?.stats, disk?.stats)
        const best = useSession ? session : disk
        if (!submission) return {result:best}
        const previous = best?.stats ?? null
        const saved = better(candidate.stats, previous)
        // Retry any earlier failed write if storage is now available.
        const write = saved ? text : useSession ? memory.get(scope.key) : null
        return {result:{previous, saved}, write}
      })
    } catch { return unavailable }
  }
  return {
    get:chart => run(chart),
    submit:(chart,stats,replay) => run(chart, {stats,replay}),
    // Already accepted transactions finish and close their own connections.
    dispose() { closed = true }
  }
}
