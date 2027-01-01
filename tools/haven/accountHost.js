import { build } from 'esbuild'
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare'

// The browser only talks to the site's own /haven/ path. Unlike the
// disposable match rooms, this worker's SQLite data survives a restart.
// In tests, use persist:false or supply a new private temporary directory.
export async function createAccountHost(port,{persist='.wrangler/state/haven-accounts'}={}) {
  const origin=new URL('http://localhost:'+port).origin
  const {outputFiles}=await build({
    entryPoints:['server/haven-service.js'],
    bundle:true,write:false,format:'esm',external:['cloudflare:*']
  })
  const worker=new Miniflare(convertV4MiniflareOptions({
    host:'127.0.0.1',port:0,cf:false,logRequests:false,telemetry:{enabled:false},
    resourcePersistencePath:persist||undefined,
    workers:[{
      name:'haven-identity-local',script:outputFiles[0].text,modules:true,
      compatibilityDate:'2026-12-10',bindings:{HAVEN_ORIGIN:origin},
      outboundService:()=>new Response(null,{status:403}),
      durableObjects:{
        HAVEN_ACCOUNTS:{className:'HavenAccount',useSQLite:true},
        HAVEN_CHARACTERS:{className:'HavenCharacter',useSQLite:true}
      }
    }]
  }))
  try { await worker.ready }
  catch (error) { await worker.dispose();throw error }
  return {
    fetch(request) {
      const headers={}
      for (const key of ['Origin','Sec-Fetch-Site','Content-Type','Cookie']) {
        const value=request.headers.get(key)
        if (value!==null) headers[key]=value
      }
      return worker.dispatchFetch(request.url,{
        method:request.method,headers,body:request.body,duplex:'half'
      })
    },
    dispose:()=>worker.dispose()
  }
}
