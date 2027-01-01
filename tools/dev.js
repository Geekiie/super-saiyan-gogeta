import { createServer } from 'node:http'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderHTML, snapshot } from './build.js'
import { initialGame } from '../shell/deferred.js'

const port = Number(process.env.PORT || 5173)
let current = new Map()
let previous = new Map()
let revision

// A tab may first encounter a song many saves after loading the page.
// Archive only retired bodies omitted from a page we served. Changed
// recordings on subsequent installs are verified eagerly by the updater.
const advertised = new Set()
const validHash = /^[a-f0-9]{64}$/
let archive
function retire(next) {
  for (const hash of advertised) {
    if (next.has(hash)) continue
    archive ??= mkdtempSync(join(tmpdir(), 'gogeta-recordings-'))
    const path = join(archive, hash)
    if (!existsSync(path)) writeFileSync(path, current.get(hash))
    advertised.delete(hash)
  }
}

function archived(hash) {
  if (!archive || !validHash.test(hash)) return
  const path = join(archive, hash)
  if (existsSync(path)) return readFileSync(path, 'utf8')
}

function closeArchive() {
  if (!archive) return
  for (const name of readdirSync(archive)) {
    if (validHash.test(name)) unlinkSync(join(archive, name))
  }
  rmdirSync(archive)
  archive = undefined
}

// Keep the preceding hashes available if another save lands during an update.
function latest() {
  const game = snapshot(true)
  if (game.manifest.revision !== revision) {
    const next = new Map(Object.entries(game.manifest.files).map(([name, hash]) => [hash, game.sources[name]]))
    retire(next)
    previous = current
    current = next
    revision = game.manifest.revision
    console.log('Live build', revision.slice(0, 10))
  }
  return game
}

latest()
export const server=createServer(async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
  }
  let accountRequest=false
  try {
    const {pathname:path,search} = new URL(req.url, 'http://localhost')
    accountRequest=!!globalThis.havenDevHost && path.startsWith('/haven/')
    if (accountRequest) {
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('Cross-Origin-Resource-Policy','same-origin')
      const host='localhost:'+port
      if (search || req.headers.host!==host || req.headers.origin!=='http://'+host || req.method!=='POST')
        return send(403,'application/json','{"error":"forbidden"}')
      const chunks=[]
      let size=0
      for await (const part of req) {
        size+=part.byteLength
        if (size>65536) return send(413,'application/json','{"error":"invalid_request"}')
        chunks.push(part)
      }
      const response=await globalThis.havenDevHost.fetch(new Request('http://'+host+path,{
        method:'POST',headers:req.headers,body:Buffer.concat(chunks)
      }))
      const cookies=response.headers.getSetCookie()
      if (cookies.length) res.setHeader('Set-Cookie',cookies)
      if (response.headers.has('Retry-After')) res.setHeader('Retry-After',response.headers.get('Retry-After'))
      return send(response.status,'application/json',await response.text())
    }
    if (path === '/' || path === '/index.html') {
      const initial = initialGame(latest())
      for (const [name, hash] of Object.entries(initial.manifest.files)) {
        if (!Object.hasOwn(initial.sources, name)) advertised.add(hash)
      }
      return send(200, 'text/html', await renderHTML(initial))
    }
    if (path === '/manifest.json') {
      return send(200, 'application/json', JSON.stringify(latest().manifest))
    }
    if (path.startsWith('/files/')) {
      const hash = path.slice('/files/'.length)
      const text = current.get(hash) ?? previous.get(hash) ?? archived(hash)
      if (text !== undefined) return send(200, 'text/plain', text)
    }
    send(404, 'text/plain', 'Not found')
  } catch (error) {
    if (accountRequest) return send(503,'application/json','{"error":"unavailable"}')
    console.error(error)
    send(500, 'text/plain', 'Build failed. Check the terminal for details.')
  }
}).listen(port, '127.0.0.1', () => console.log(process.env.HAVEN_LOCAL_ROOMS
  ? `Play at http://localhost:${port}/?localRooms` : `Play at http://localhost:${port}/`))
process.once('exit', closeArchive)
server.once('close', closeArchive)
