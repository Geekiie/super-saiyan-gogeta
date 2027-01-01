import { DurableObject } from 'cloudflare:workers'
import { selection, scoreFor } from './haven-verdict.js'
import { encounter } from '../game/haven/catalog.js'
import { chartInfo, defaultRules, replayJudge } from '../game/haven/timing.js'
import { advance } from '../game/haven/mastery.js'
import { validLook } from '../game/haven/appearance.js'
import { chart as trial, assessment } from '../game/haven/oar.js'
import { measure, improve } from '../game/haven/musicianship.js'

// This endpoint follows havenIdentity in haven-service. Route by the
// authenticated account only. The accountId in the JSON body is a guard
// against a second tab signing in a different user during an encounter.
const reply = (body, status = 200) => Response.json(body, {
  status, headers:{'Cache-Control':'no-store'}
})
const error = (code, status = 400) => reply({error:code}, status)
const fields = {
  view:['accountId'], create:['accountId','name','look'], look:['accountId','look'],
  arts:['accountId','arts','relic'], relic:['accountId','relic'],
  start:['accountId','chart'], finish:['accountId','attempt','replay']
}
const descriptor = ['id','version','keys','duration','weapon','seed','algorithmVersion','arts','relic']
const replayFields = [
  'version','commitMs','graceMs','chartId','chartVersion','keys','staminaRatio','chartChecksum',
  'weapon','practice','seed','generatorVersion','modifiers','finished','time'
]
const windowFields = Object.keys(defaultRules.windows)
const only = (value, names) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).every(k => names.includes(k))
const maxAge = 2 * 60 * 60 * 1000
const retryWindow = 24 * 60 * 60 * 1000
const clockAllowance = 500

// Each active slot reserves one permanent first-clear point. Zero removes
// all arts. Descriptors and replays represent unequipped play by omission.
function canEquip(mask,points=3) {
  if (!Number.isInteger(mask) || mask<0 || mask>15) return false
  let count=0
  for (let bits=mask;bits;bits&=bits-1) count++
  return count<=Math.min(3,points)
}
const validLoadout = mask => mask===undefined || (mask!==0 && canEquip(mask))
const validChartArts = chart => validLoadout(chart?.arts) &&
  (chart?.id!==trial.id || chart.arts===undefined)

// The first-clear ledger grants each relic once, including prior rescues.
// Neither a codex sighting nor a point earned elsewhere establishes ownership.
const relicSources = [null,'bellhart','windray','dredger']
const validRelic = relic => Number.isInteger(relic) && relic>0 && relic<relicSources.length
const validChartRelic = chart => chart?.relic===undefined ||
  (chart.id!==trial.id && validRelic(chart.relic))
function ownsRelic(sql,relic) {
  return validRelic(relic) &&
    sql.exec('SELECT 1 FROM first_clears WHERE enemy=?',relicSources[relic]).toArray().length===1
}

// Resolve the exact edition twice. A keeper may install a different build
// between the start and finish of a duel. Never default to the opening score.
function resolveAttempt(chart) {
  if (!only(chart,descriptor) || !validChartArts(chart) || !validChartRelic(chart)) return
  if (chart.id === trial.id) {
    // Only the board's fixed four-key score can confer rank. In particular,
    // the fifth-hook exercise and seeded weapon arrangements never qualify.
    if (chart.version === trial.version && chart.keys === 4 && trial.keys === 4 &&
        chart.duration === trial.duration && chart.weapon === trial.weapon &&
        chart.seed == null && chart.algorithmVersion == null && !trial.practice)
      return {entry:trial}
    return
  }
  const entry = encounter(chart.id,chart.version)
  const chosen = entry && selection(chart,entry)
  if (chosen) return {entry,part:{id:entry.id,version:entry.version,...chosen},arts:chart.arts,relic:chart.relic}
}

async function boundedJson(request, limit) {
  if (Number(request.headers.get('Content-Length')) > limit) return
  const reader = request.body?.getReader()
  if (!reader) return
  const decoder = new TextDecoder('utf-8',{fatal:true})
  let text = ''
  try {
    for (;;) {
      const {done,value} = await reader.read()
      if (done) return JSON.parse(text + decoder.decode())
      limit -= value.length
      if (limit < 0) { await reader.cancel(); return }
      text += decoder.decode(value,{stream:true})
    }
  } catch { return }
}

function keeperName(value) {
  if (typeof value !== 'string' ||
    /[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/u.test(value)) return
  const name = value.normalize('NFC').trim()
  if (/[^\p{M}\p{Z}]/u.test(name) && [...name].length <= 24) return name
}

export async function handleCharacter(request, env, identity) {
  if (!identity?.id) return error('sign_in',401)
  const path = new URL(request.url).pathname
  const action = /^\/haven\/character\/([a-z]+)$/.exec(path)?.[1]
  if (!Object.hasOwn(fields,action)) return error('not_found',404)
  if (request.method !== 'POST') return error('method',405)
  const body = await boundedJson(request,action === 'finish' ? 65536 : 2048)
  if (!only(body,fields[action])) return error('invalid_request')
  if (body.accountId !== identity.id) return error('sign_in',401)
  if (action === 'create') {
    body.name = keeperName(body.name)
    if (!body.name) return error('invalid_name')
  }
  if ((action === 'look' || Object.hasOwn(body,'look')) && !validLook(body.look))
    return error('invalid_look')
  if (action === 'arts' && !canEquip(body.arts)) return error('invalid_arts')
  if ((action === 'relic' || Object.hasOwn(body,'relic')) && body.relic!==0 && !validRelic(body.relic))
    return error('invalid_relic')
  if (action === 'start' && !validChartArts(body.chart)) return error('invalid_arts')
  if (action === 'start' && !validChartRelic(body.chart)) return error('invalid_relic')
  if (action === 'start' && !resolveAttempt(body.chart)) return error('invalid_chart')
  if (action === 'finish') {
    if (typeof body.attempt !== 'string' || !/^[a-f0-9-]{36}$/.test(body.attempt))
      return error('invalid_attempt',409)
    if (!validShape(body.replay)) return error('invalid_replay')
  }
  delete body.accountId
  const namespace = env.HAVEN_CHARACTERS
  const stub = namespace.get(namespace.idFromName(identity.id))
  // No cookies, connection details or credentials inside the keeper object.
  return stub.fetch('https://character/' + action,{method:'POST',body:JSON.stringify(body)})
}

// Check before forwarding, even for retries. Avoid nonfinite values being
// silently converted to null when crossing the Durable Object boundary.
function validShape(record) {
  return only(record,[...replayFields,'windows','inputs','arts','relic']) && validLoadout(record.arts) &&
    (record.relic===undefined || validRelic(record.relic)) &&
    replayFields.every(k => record[k] === null || Number.isFinite(record[k]) ||
      typeof record[k] === 'string' || typeof record[k] === 'boolean') &&
    only(record.windows,windowFields) && windowFields.every(k => Number.isFinite(record.windows[k])) &&
    Array.isArray(record.inputs) && record.inputs.length <= 2048 &&
    record.inputs.every(e => Array.isArray(e) && e.length === 3 && e.every(Number.isFinite))
}

// Enforce the shipped rules and a physical down/up edge sequence. The
// replay engine independently checks chart identity, input ordering and
// lane bounds. This verifies a journal, not the identity of the performer.
function verify(chart, replay, elapsed, {arts,relic}) {
  const expected = {...chartInfo(chart),...defaultRules}
  const horizon = elapsed + clockAllowance
  if (replay.arts !== arts || replay.relic !== relic ||
      !windowFields.every(k => replay.windows[k] === defaultRules.windows[k]) ||
      !Object.keys(expected).every(k => k === 'windows' || replay[k] === expected[k]) ||
      replay.finished !== true || !Number.isFinite(replay.time) ||
      replay.time < chart.duration || replay.time > Math.max(chart.duration,horizon)) return
  const held = new Uint8Array(chart.keys)
  let casts=0
  for (const [ms,lane,pressed] of replay.inputs) {
    if (ms < -6000 || ms > Math.min(chart.duration,horizon) ||
        ms !== Math.round(ms*1000)/1000 || !Number.isInteger(lane) || lane >= chart.keys) return
    if (lane < 0) {
      if (lane < -4 || !(arts & (1 << (-1-lane))) || pressed !== 1 || ms<0 || ms>=chart.finalImpact) return
      casts++
      continue
    }
    if (pressed !== 1 - held[lane]) return
    held[lane] = pressed
  }
  try {
    const judge = replayJudge(chart,replay)
    // The timing engine adjudicates SP cost and duration. Every
    // claimed activation must have actually succeeded in the replay.
    if (!casts || judge.casts.length===casts) return judge
  }
  catch { return }
}

// A different fingering of the same song is another chance at the
// existing mark. Never store per-note timing, keystrokes or the seed.
function recordMark(sql,chart,{stats,events}) {
  const mark = measure(chart,stats,events)
  if (!mark) return
  const {song,weapon} = mark
  const row = sql.exec('SELECT record FROM training_marks WHERE song=? AND weapon=?',song,weapon).toArray()[0]
  const [best] = improve(row ? [JSON.parse(row.record)] : [], mark)
  if (best) {
    const record = JSON.stringify(best)
    if (record !== row?.record)
      sql.exec('INSERT OR REPLACE INTO training_marks(song,weapon,record) VALUES(?,?,?)',song,weapon,record)
  }
}

// Retain a short-lived idempotency receipt, never the input sequence.
// Ordering of object properties may change across retries.
async function receipt(replay) {
  // Keep old receipts byte-for-byte identical. An equipped build is
  // part of the attempt even when the player never used it.
  const parts = [replayFields.map(k => replay[k]),windowFields.map(k => replay.windows[k]),replay.inputs]
  if (replay.arts!==undefined) parts.push(replay.arts)
  // An arts mask and a relic ID can have the same number.
  if (replay.relic!==undefined) parts.push(['relic',replay.relic])
  const data = JSON.stringify(parts)
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}

export class HavenCharacter extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env)
    this.sql = ctx.storage.sql
    ctx.blockConcurrencyWhile(async () => ctx.storage.transactionSync(() => {
      this.sql.exec('CREATE TABLE IF NOT EXISTS schema_versions (version INTEGER PRIMARY KEY)')
      const {version} = this.sql.exec('SELECT COALESCE(MAX(version),0) AS version FROM schema_versions').one()
      if (version > 7) throw Error('Unsupported keeper schema')
      if (!version) this.sql.exec(`
        CREATE TABLE keeper (
          slot INTEGER PRIMARY KEY CHECK(slot=1), id TEXT NOT NULL, name TEXT NOT NULL,
          revision INTEGER NOT NULL DEFAULT 1, points INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE codex (enemy TEXT PRIMARY KEY, record TEXT NOT NULL);
        CREATE TABLE attempts (
          id TEXT PRIMARY KEY, issued INTEGER NOT NULL, descriptor TEXT NOT NULL,
          finished INTEGER, receipt TEXT
        );
        CREATE INDEX attempts_finished ON attempts(finished);
        INSERT INTO schema_versions VALUES(1)
      `)
      // Independent of the current best or seasonal clear count. Preserve
      // claims that predate the ledger when upgrading a v1 keeper.
      if (version < 2) this.sql.exec(`
        CREATE TABLE first_clears (enemy TEXT PRIMARY KEY, awarded_at INTEGER);
        INSERT INTO first_clears(enemy)
          SELECT enemy FROM codex WHERE json_extract(record,'$.clears') > 0;
        INSERT INTO schema_versions VALUES(2)
      `)
      // Null preserves the original uncustomized portrait for old keepers.
      if (version < 3) this.sql.exec(`
        ALTER TABLE keeper ADD COLUMN look TEXT;
        INSERT INTO schema_versions VALUES(3)
      `)
      // A first promotion is earned at the tavern. Existing codex grades
      // and points give no automatic rank when a keeper upgrades.
      if (version < 4) this.sql.exec(`
        ALTER TABLE keeper ADD COLUMN hunter TEXT;
        INSERT INTO schema_versions VALUES(4)
      `)
      // Prior codex summaries have no event timing. Leave these profiles
      // unmeasured until the keeper performs another song.
      if (version < 5) this.sql.exec(`
        CREATE TABLE IF NOT EXISTS training_marks (
          song TEXT NOT NULL, weapon TEXT NOT NULL, record TEXT NOT NULL,
          PRIMARY KEY(song,weapon)
        );
        INSERT INTO schema_versions VALUES(5)
      `)
      if (version < 6) this.sql.exec(`
        ALTER TABLE keeper ADD COLUMN arts INTEGER CHECK(arts BETWEEN 1 AND 14);
        INSERT INTO schema_versions VALUES(6)
      `)
      if (version < 7) this.sql.exec(`
        ALTER TABLE keeper ADD COLUMN relic INTEGER CHECK(relic BETWEEN 1 AND 3);
        INSERT INTO schema_versions VALUES(7)
      `)
    }))
  }

  async fetch(request) {
    const action = new URL(request.url).pathname.slice(1)
    if (request.method !== 'POST' || !Object.hasOwn(fields,action)) return error('invalid_request')
    const body = await request.json()
    const digest = action === 'finish' ? await receipt(body.replay) : null
    // No storage reads precede asynchronous work. A concurrent create,
    // start or finish sees either the whole previous commit or none of it.
    return this.ctx.storage.transactionSync(() => {
      const now = Date.now()
      const keeper = this.sql.exec('SELECT id,name,revision,points AS skillPoints,look,hunter,arts,relic FROM keeper').toArray()[0]
      if (action === 'create') {
        if (keeper) return error('already_created',409)
        const id = crypto.randomUUID()
        this.sql.exec('INSERT INTO keeper(slot,id,name,look) VALUES(1,?,?,?)',id,body.name,body.look??null)
        return reply({character:{id,name:body.name,look:body.look,version:1,revision:1,skillPoints:0,enemies:{}}})
      }
      if (!keeper) return action === 'view' ? reply({character:null}) : error('character_required',409)
      if (action === 'look' && keeper.look !== body.look) {
        keeper.look = body.look
        this.sql.exec('UPDATE keeper SET revision=?, look=?',++keeper.revision,keeper.look)
      }
      if (action === 'arts' || action === 'relic') {
        // A combined book save has one revision. Older clients changing
        // only their arts leave the equipped relic untouched.
        const arts = body.arts ?? keeper.arts ?? 0
        const relic = body.relic ?? keeper.relic ?? 0
        if (!canEquip(arts,keeper.skillPoints)) return error('invalid_arts')
        if (relic && !ownsRelic(this.sql,relic)) return error('invalid_relic')
        if ((keeper.arts??0)!==arts || (keeper.relic??0)!==relic) {
          keeper.arts = arts || null
          keeper.relic = relic || null
          this.sql.exec('UPDATE keeper SET revision=?, arts=?, relic=?',++keeper.revision,keeper.arts,keeper.relic)
        }
      }
      if (keeper.hunter === null) delete keeper.hunter
      else keeper.hunter = JSON.parse(keeper.hunter)
      if (action === 'start') {
        // Only the fixed tavern trial opens the fifth lane. Check our own
        // record before retiring an older, still valid four-key attempt.
        if (body.chart.keys===5 && keeper.hunter?.rank!=='F') return error('rank_required',409)
        // Legacy clients can always play without gear. Bind any equipped
        // loadout to this attempt before another tab can respecialize.
        const {arts,relic}=body.chart
        if (arts!==undefined && (arts!==keeper.arts || !canEquip(arts,keeper.skillPoints)))
          return error('invalid_arts')
        if (relic!==undefined && (relic!==keeper.relic || !ownsRelic(this.sql,relic)))
          return error('invalid_relic')
        // Starting a new duel retires the keeper's last unfinished attempt.
        this.sql.exec('DELETE FROM attempts WHERE finished IS NULL OR finished <= ?',now - retryWindow)
        const attempt = crypto.randomUUID()
        this.sql.exec('INSERT INTO attempts(id,issued,descriptor) VALUES(?,?,?)',
          attempt,now,JSON.stringify(body.chart))
        return reply({attempt})
      }
      if (action === 'finish') {
        const prior = this.sql.exec('SELECT * FROM attempts WHERE id=?',body.attempt).toArray()[0]
        if (!prior || (prior.finished === null ? prior.issued + maxAge : prior.finished + retryWindow) <= now)
          return error('invalid_attempt',409)
        if (prior.finished !== null) {
          if (digest !== prior.receipt) return error('invalid_attempt',409)
        } else {
          const elapsed = now - prior.issued
          const requested = JSON.parse(prior.descriptor)
          const resolved = resolveAttempt(requested)
          if (!resolved) return error('invalid_chart',409)
          if (requested.keys===5 && keeper.hunter?.rank!=='F') return error('rank_required',409)
          const {entry,part} = resolved
          // The score can end before the recording's reverb tail. A replay
          // without any inputs still has to wait for this song's last note.
          if (elapsed + clockAllowance < entry.finalImpact) return error('too_early',409)
          const chart = entry === trial ? trial : scoreFor(part)
          if (chart?.id !== entry.id || chart.version !== entry.version || chart.keys !== requested.keys)
            return error('invalid_chart',409)
          const performance = verify(chart,body.replay,elapsed,resolved)
          if (!performance) return error('invalid_replay')
          const {stats} = performance
          if (chart === trial) {
            const {score,accuracy,fullCombo} = stats
            const best = keeper.hunter
            if (assessment(stats).passed && (!best || accuracy > best.accuracy ||
                (accuracy === best.accuracy && fullCombo && !best.fullCombo))) {
              keeper.hunter = {rank:'F',score,accuracy,fullCombo}
              this.sql.exec('UPDATE keeper SET revision=?, hunter=?',++keeper.revision,JSON.stringify(keeper.hunter))
            }
          } else {
            const row = this.sql.exec('SELECT record FROM codex WHERE enemy=?',chart.id).toArray()[0]
            const old = row ? JSON.parse(row.record) : undefined
            const next = advance(old,{chart,stats},entry)
            if (next === old) return error('invalid_replay')
            recordMark(this.sql,chart,performance)
            this.sql.exec('INSERT OR REPLACE INTO codex(enemy,record) VALUES(?,?)',chart.id,JSON.stringify(next))
            if (next.clears > (old?.clears ?? 0)) {
              const grant = this.sql.exec('INSERT OR IGNORE INTO first_clears VALUES(?,?) RETURNING enemy',chart.id,now)
              if (grant.toArray().length) keeper.skillPoints++
            }
            this.sql.exec('UPDATE keeper SET revision=?, points=?',++keeper.revision,keeper.skillPoints)
          }
          this.sql.exec('UPDATE attempts SET finished=?, receipt=? WHERE id=?',now,digest,body.attempt)
        }
      }
      const rows = this.sql.exec('SELECT enemy,record FROM codex').toArray()
      const enemies = Object.fromEntries(rows.map(({enemy,record})=>[enemy,JSON.parse(record)]))
      const marks = improve(this.sql.exec('SELECT record FROM training_marks').toArray()
        .map(({record})=>JSON.parse(record)))
      if (marks.length) keeper.marks = marks
      if (keeper.look === null) delete keeper.look
      if (keeper.arts === null) delete keeper.arts
      if (keeper.relic === null) delete keeper.relic
      return reply({character:{...keeper,version:1,enemies}})
    })
  }
}
