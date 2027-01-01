import { build } from 'esbuild'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { readFile } from 'node:fs/promises'
import { createAccountHost } from './accountHost.js'

const workers = []
async function stop() {
  await Promise.allSettled(workers.splice(0).map(worker => worker.dispose()))
}
for (const event of ['SIGINT','SIGTERM']) process.once(event, async () => { await stop(); process.exit(0) })
try {
  for (const [module, config, port] of [
    ['server/index.js', 'wrangler.jsonc', 8787],
    ['server/battle.js', 'wrangler.battle.jsonc', 8788],
  ]) {
    // Freeze the service while artists edit the game. A file watcher that
    // replaces a Durable Object mid-chart also drops its active WebSockets.
    const worker = JSON.parse(await readFile(config,'utf8'))
    const bindings = worker.durable_objects.bindings.map(b=>[
      b.name,{className:b.class_name,useSQLite:true}
    ])
    const {outputFiles} = await build({
      entryPoints:[module],format:'esm',bundle:true,write:false,external:['cloudflare:*']
    })
    const host = new Miniflare(convertV4MiniflareOptions({
      host:'127.0.0.1',port,workers:[{
        name:worker.name,script:outputFiles[0].text,modules:true,
        compatibilityDate:worker.compatibility_date,durableObjects:Object.fromEntries(bindings)
      }]
    }))
    workers.push(host)
    await host.ready
  }
  process.env.HAVEN_LOCAL_ROOMS='1'
  const accounts=await createAccountHost(Number(process.env.PORT||5173))
  workers.push(accounts)
  globalThis.havenDevHost=accounts
  await import('../dev.js')
} catch (error) {
  await stop()
  throw error
}
