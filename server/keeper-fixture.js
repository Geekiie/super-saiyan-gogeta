import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { chart } from '../game/haven/bellhart.js'
import { createJudge } from '../game/haven/timing.js'

const describe = ({id,version,keys,duration,weapon,seed,algorithmVersion}) =>
  ({id,version,keys,duration,weapon,seed,algorithmVersion})
export const official = describe(chart)
export function play(score = chart, shift = 0, skip = 0) {
  const judge = createJudge(score)
  if (shift != null) {
    const edges = score.notes.slice(skip).flatMap(n => [[n.time,n.lane,1],[n.end ?? n.time+36,n.lane,0]])
    for (const [time,lane,down] of edges.sort((a,b)=>a[0]-b[0])) {
      if (down) judge.press(lane,time+shift)
      else judge.release(lane,time+shift)
    }
  }
  judge.finish()
  return judge.replay()
}

// Exercise a real SQLite Durable Object with the same routing and migrations
// as the game. Only the test worker provides a synthetic identity and can age
// an attempt or simulate a failed write. No account credentials or real saves.
export async function service(t) {
  const output = resolve('output')
  await mkdir(output,{recursive:true})
  const persist = await mkdtemp(resolve(output,'haven-character-test-'))
  let host
  t.after(async () => {
    await host?.dispose()
    assert.equal(dirname(persist),output)
    await rm(persist,{recursive:true,force:true,maxRetries:3,retryDelay:100})
  })
  const spec = `
    import {HavenCharacter,handleCharacter} from './server/haven-character.js'
    export class TestKeeper extends HavenCharacter {
      elapse(ms) {
        this.sql.exec('UPDATE attempts SET issued=issued-?, finished=finished-?',ms,ms)
      }
      failure(on) {
        this.sql.exec(on ?
          "CREATE TRIGGER fail BEFORE UPDATE ON attempts BEGIN SELECT RAISE(ABORT,'test rollback'); END" :
          "DROP TRIGGER fail")
      }
      legacy(version) {
        this.sql.exec('ALTER TABLE keeper DROP COLUMN relic; DELETE FROM schema_versions WHERE version=7')
        if (version === 6) return
        this.sql.exec('ALTER TABLE keeper DROP COLUMN arts; DELETE FROM schema_versions WHERE version=6')
        if (version === 5) return
        // Only the v4 case removes the profile, so older targeted core
        // migrations also cover a keeper with an existing marks table.
        this.sql.exec('DELETE FROM schema_versions WHERE version=5')
        if (version === 4) {
          this.sql.exec('DROP TABLE training_marks')
          return
        }
        this.sql.exec('ALTER TABLE keeper DROP COLUMN hunter; DELETE FROM schema_versions WHERE version=4')
        if (version === 3) return
        this.sql.exec('ALTER TABLE keeper DROP COLUMN look; DELETE FROM schema_versions WHERE version=3')
        if (version === 2) return
        this.sql.exec('DROP TABLE first_clears; DELETE FROM schema_versions WHERE version=2')
        this.sql.exec("UPDATE codex SET record=json_remove(record,'$.fullComboClear')")
      }
      counts() {
        return this.sql.exec('SELECT enemy,awarded_at FROM first_clears').toArray()
      }
    }
    export default {
      async fetch(request,env) {
        const id = request.headers.get('test-user')
        const op = request.headers.get('test-op')
        if (op) {
          const stub = env.HAVEN_CHARACTERS.getByName(id)
          if (op === 'elapse') await stub.elapse(await request.json())
          else if (op === 'legacy') await stub.legacy(await request.json())
          else if (op === 'counts') return Response.json(await stub.counts())
          else await stub.failure(await request.json())
          return Response.json({ok:true})
        }
        try { return await handleCharacter(request,env,{id}) }
        catch { return Response.json({error:'unavailable'},{status:503}) }
      }
    }
  `
  const {outputFiles} = await build({
    stdin:{contents:spec,resolveDir:process.cwd()},
    format:'esm',bundle:true,write:false,external:['cloudflare:*']
  })
  async function restart() {
    await host?.dispose()
    host = new Miniflare(convertV4MiniflareOptions({
      port:0,host:'127.0.0.1',cf:false,logRequests:false,telemetry:{enabled:false},
      resourcePersistencePath:persist,workers:[{
        name:'character-test',modules:true,script:outputFiles[0].text,compatibilityDate:'2026-12-10',
        durableObjects:{HAVEN_CHARACTERS:{className:'TestKeeper',useSQLite:true}}
      }]
    }))
    await host.ready
  }
  await restart()
  function seat(accountId = randomUUID()) {
    async function send(action,body={},status=200,op='') {
      const data = op ? body : {accountId,...body}
      const r = await host.dispatchFetch('http://localhost/haven/character/'+action,{
        method:'POST',headers:{'content-type':'application/json','test-user':accountId,'test-op':op},
        body:JSON.stringify(data)
      })
      const value = await r.json()
      assert.equal(r.status,status,action+' · '+JSON.stringify(value))
      if (!op && status !== 503) assert.match(r.headers.get('cache-control'),/no-store/)
      return value
    }
    return {
      send,accountId,
      view:async ()=>(await send('view')).character,
      create:async (name='Nera')=>(await send('create',{name})).character,
      start:async (score=chart)=>(await send('start',{chart:describe(score)})).attempt,
      finish:(attempt,replay,status)=>send('finish',{attempt,replay},status),
      elapse:ms=>send('test',ms,200,'elapse'),
      legacy:(version=1)=>send('test',version,200,'legacy'),
      counts:()=>send('test',0,200,'counts'),
      failure:on=>send('test',on,200,'failure')
    }
  }
  return {seat,restart}
}
