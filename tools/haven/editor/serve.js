import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {encounters} from '../../../game/haven/catalog.js'
import {trials} from './trials.js'

// A read-only, loopback-only workbench. Opened songs and exports never pass
// through the server. Keep the route list explicit to avoid serving the repo.
const routes = new Map([['/', 'index.html']])
for (const file of ['studio.css','studio.js','model.js','roll.js','player.js','trials.js','favicon.svg'])
  routes.set('/'+file,file)
for (const file of ['catalog.js','library.js','highway.js','timing.js','settings.js','quantum.js'])
  routes.set('/game/'+file,'../../../game/haven/'+file)
for (const {chartModule,music} of [...encounters,...trials])
  for (const file of [chartModule,music]) routes.set(file.replace(/^haven\//,'/game/'),'../../../game/'+file)
for (const weight of [400,500,600,700])
  routes.set('/'+weight+'.woff2','../../../node_modules/@fontsource/barlow/files/barlow-latin-'+weight+'-normal.woff2')
const mime = {js:'text/javascript', html:'text/html', css:'text/css', json:'application/json', woff2:'font/woff2', svg:'image/svg+xml'}

export function editorServer() {
  return createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; style-src 'self' 'unsafe-inline'")
    const host = req.headers.host
    if (!['127.0.0.1','localhost'].some(h=>host===h+':'+req.socket.localPort)) return res.writeHead(403).end()
    if (req.method!=='GET' && req.method!=='HEAD') return res.writeHead(405).end()
    const file = routes.get(req.url.split('?')[0])
    if (!file) return res.writeHead(404).end()
    try {
      const data = await readFile(new URL(file,import.meta.url))
      res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)]}).end(data)
    } catch { res.writeHead(404).end() }
  })
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const server = editorServer()
  server.listen(Number(process.env.EDITOR_PORT ?? 5219),'127.0.0.1',()=>{
    console.log('Rhythm Haven beatmap editor at http://127.0.0.1:'+server.address().port+'/')
  })
}
