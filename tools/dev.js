import { createServer } from 'node:http'
import { renderHTML, snapshot } from './build.js'

const port = Number(process.env.PORT || 5173)
let current = new Map()
let previous = new Map()
let revision

// Keep the preceding hashes available if another save lands during an update.
function latest() {
  const game = snapshot(true)
  if (game.manifest.revision !== revision) {
    previous = current
    current = new Map(Object.entries(game.manifest.files).map(([name, hash]) => [hash, game.sources[name]]))
    revision = game.manifest.revision
    console.log('Live build', revision.slice(0, 10))
  }
  return game
}

latest()
createServer(async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
  }
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (path === '/' || path === '/index.html') {
      return send(200, 'text/html', await renderHTML(latest()))
    }
    if (path === '/manifest.json') {
      return send(200, 'application/json', JSON.stringify(latest().manifest))
    }
    if (path.startsWith('/files/')) {
      const hash = path.slice('/files/'.length)
      const text = current.get(hash) ?? previous.get(hash)
      if (text !== undefined) return send(200, 'text/plain', text)
    }
    send(404, 'text/plain', 'Not found')
  } catch (error) {
    console.error(error)
    send(500, 'text/plain', 'Build failed. Check the terminal for details.')
  }
}).listen(port, '127.0.0.1', () => console.log(`Play at http://localhost:${port}/`))
