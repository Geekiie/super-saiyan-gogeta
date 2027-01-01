import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { build } from 'esbuild'
import { initialGame } from '../shell/deferred.js'

const sha256 = text => createHash('sha256').update(text).digest('hex')

export function snapshot(dev = false) {
  const paths = readdirSync('game', { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && /\.(js|css|json|svg)$/.test(entry.name))
    .map(entry => relative('game', join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort()
  const sources = {}
  const files = {}
  let builtAt = 0
  for (const name of paths) {
    const path = join('game', name)
    builtAt = Math.max(builtAt, Math.trunc(statSync(path).mtimeMs))
    // TextDecoder strips a leading UTF-8 BOM when a patch enters the local cache.
    sources[name] = readFileSync(path, 'utf8').replace(/^\uFEFF/, '')
    files[name] = sha256(sources[name])
  }
  if (!paths.length) throw new Error('No live game files found')
  const commit = !dev && process.env.GITHUB_SHA
  const revision = commit || sha256(JSON.stringify(files))
  const manifest = { version: 1, revision, builtAt: commit ? Date.now() : builtAt, files }
  return { manifest, sources, dev }
}

const fonts = [
  ['Bangers', 400, 'normal'],
  ['Barlow', 600, 'normal'],
  ['Barlow', 700, 'normal'],
  ['Barlow', 800, 'normal'],
  ['Barlow Condensed', 800, 'italic'],
  ['Barlow Condensed', 700, 'normal'],
]
const fontCss = fonts.map(([family, weight, style]) => {
  const id = family.toLowerCase().replace(' ', '-')
  const path = `node_modules/@fontsource/${id}/files/${id}-latin-${weight}-${style}.woff2`
  const src = readFileSync(path, 'base64')
  return `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${src}) format("woff2")}`
}).join('\n')
const notices = ['three', '@fontsource/bangers', '@fontsource/barlow', '@fontsource/barlow-condensed']
  .map(id => id + '\n' + readFileSync(`node_modules/${id}/LICENSE`, 'utf8'))
  .join('\n').replaceAll('--', '- -')
const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#ff9825"/><path d="M16 3h10l-9 10h9L8 30l6-12H6z" fill="#0d1b35"/></svg>'

export async function renderHTML(game) {
  const bundle = await build({
    entryPoints: ['shell/main.js'], platform: 'browser', format: 'iife', target: 'es2022',
    bundle: true, minify: true, write: false, legalComments: 'none',
    supported: { 'inline-script': true },
  })
  // Prevent source text such as a UI template containing </script> from closing the tag.
  const payload = JSON.stringify(game).replaceAll('<', '\\u003c')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Super Saiyan Gogeta</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<style>
body{margin:0;background:#0d1b35;color:white;font:600 16px Barlow,sans-serif}
#boot{position:fixed;inset:0;display:grid;place-items:center;background:#0d1b35}
#boot[hidden]{display:none}
${fontCss}
</style>
</head>
<body>
<canvas id="game"></canvas><div id="ui"></div><div id="boot">Loading courtyard…</div>
<script>window.__GAME__=${payload};</script>
<script>${bundle.outputFiles[0].text}</script>
<!--
${notices}
-->
</body>
</html>
`
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const game = snapshot()
  const web = process.argv.includes('--web')
  const portable = await renderHTML(game)
  const html = web ? await renderHTML(initialGame({ ...game, streaming:true })) : portable
  mkdirSync('dist/files', { recursive: true })
  for (const [name, hash] of Object.entries(game.manifest.files)) {
    writeFileSync(`dist/files/${hash}`, game.sources[name])
  }
  writeFileSync('dist/index.html', html)
  if (web) {
    writeFileSync('dist/Super-Saiyan-Gogeta.html', portable)
    console.log(`Portable game ${Math.ceil(Buffer.byteLength(portable) / 1024)} KiB`)
  }
  writeFileSync('dist/manifest.json', JSON.stringify(game.manifest))
  console.log(`Built dist/index.html (${Math.ceil(Buffer.byteLength(html) / 1024)} KiB), revision ${game.manifest.revision}`)
}
