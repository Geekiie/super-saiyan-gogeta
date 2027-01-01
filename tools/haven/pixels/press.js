// One printed character per pixel. Index zero is transparent in every sheet.
import { mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { crc32, deflateSync } from 'node:zlib'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '../../..')
const art = join(import.meta.dirname, 'art')
const size = 32
const required = ['front', 'quarter', 'side', 'turn', 'back']
const order = [...required, 'blinkFront', 'blinkQuarter', 'blinkSide', 'braced']
const isRole = role => /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(role)
const object = value => value && Object.getPrototypeOf(value) === Object.prototype
const fail = message => { throw new Error(message) }

function layout(source) {
  if (!object(source) || !object(source.palette) || !object(source.frames)) fail('Expected {palette, frames}')
  const { palette, frames } = source
  if (!Object.keys(palette).length) fail('Empty palette')
  for (const [symbol, hex] of Object.entries(palette)) {
    if (!/^[!-~]$/.test(symbol) || symbol === '.') fail('Invalid palette symbol ' + JSON.stringify(symbol))
    if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) fail('Expected #rrggbb for ' + symbol)
  }
  for (const name of required) if (!Object.hasOwn(frames, name)) fail('Missing frame ' + name)
  for (const [name, rows] of Object.entries(frames)) {
    if (!order.includes(name)) fail('Unknown frame ' + name)
    if (!Array.isArray(rows) || rows.length !== size) fail(name + ' needs 32 rows')
    for (const [y, row] of rows.entries()) {
      if (typeof row !== 'string' || row.length !== size) fail(name + ' row ' + y + ' needs 32 pixels')
      for (const [x, symbol] of [...row].entries()) {
        if (symbol !== '.' && !Object.hasOwn(palette, symbol)) fail(name + ' (' + x + ',' + y + ') unknown symbol ' + symbol)
      }
    }
    if (/^\.+$/.test(rows.join(''))) fail(name + ' is empty')
  }
  return order.filter(name => Object.hasOwn(frames, name))
}

function chunk(name, data = Buffer.alloc(0)) {
  const result = Buffer.alloc(data.length + 12)
  result.writeUInt32BE(data.length)
  result.write(name, 4, 'ascii')
  data.copy(result, 8)
  result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4)
  return result
}

// Write PLTE directly. Quantization can merge nearby shades or drop unused swatches.
export function sheet(source) {
  const names = layout(source)
  const { palette, frames } = source
  const colors = Object.keys(palette)
  const indices = new Map(['.', ...colors].map((key, i) => [key, i]))
  const width = size * names.length
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(size, 4)
  header.set([8, 3], 8) // Eight-bit indexed PNG
  const rgb = Buffer.from('000000' + colors.map(key => palette[key].slice(1)).join(''), 'hex')
  const rows = Buffer.alloc((width + 1) * size)
  for (let y = 0; y < size; y++) {
    let offset = y * (width + 1) + 1 // Leave each row's filter byte at zero
    for (const name of names) for (const symbol of frames[name][y]) rows[offset++] = indices.get(symbol)
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('PLTE', rgb),
    chunk('tRNS', Buffer.from([0])), chunk('IDAT', deflateSync(rows)), chunk('IEND')
  ])
}

function swatches(role, palette) {
  const lines = ['GIMP Palette', 'Name: Rhythm Haven ' + role, 'Columns: 8', '#']
  for (const [symbol, hex] of Object.entries(palette)) {
    const rgb = [...Buffer.from(hex.slice(1), 'hex')]
    lines.push(rgb.map(v => String(v).padStart(3)).join(' ') + '\t' + symbol)
  }
  return lines.join('\n') + '\n'
}

export async function readSheet(source, png, allowNew = false) {
  const names = layout(source)
  const width = names.length * size
  const image = sharp(png, { ignoreIcc: true, limitInputPixels: order.length * size * size })
  const meta = await image.metadata()
  if (meta.format !== 'png' || meta.depth !== 'uchar' || meta.pages > 1 || !meta.hasAlpha
      || meta.width !== width || meta.height !== size) {
    fail('Expected a single ' + width + '×32 PNG with transparency and 8-bit color channels')
  }
  const data = await image.ensureAlpha().raw().toBuffer()
  const palette = { ...source.palette }
  const lookup = new Map(Object.entries(palette).map(([k, v]) => [v.toLowerCase(), k]))
  const free = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']
    .filter(k => !Object.hasOwn(palette, k))
  const frames = {}
  for (const [i, name] of names.entries()) {
    frames[name] = source.frames[name].map((row, y) => [...row].map((original, x) => {
      const pos = (width * y + i * size + x) * 4
      const alpha = data[pos + 3]
      if (alpha === 0) return '.'
      const at = name + ' (' + x + ',' + y + ') '
      if (alpha !== 255) fail(at + 'partial alpha ' + alpha)
      const hex = '#' + data.toString('hex', pos, pos + 3)
      if (palette[original]?.toLowerCase() === hex) return original
      if (!lookup.has(hex)) {
        if (!allowNew) fail(at + 'new color ' + hex + ' requires --allow-new')
        if (!free.length) fail(at + 'no free alphanumeric symbols')
        const key = free.shift()
        palette[key] = hex
        lookup.set(hex, key)
      }
      return lookup.get(hex)
    }).join(''))
    if (source.frames[name].some(row => row.includes('.')) && frames[name].every(row => !row.includes('.'))) {
      fail(name + ' lost its transparent background')
    }
  }
  const result = { palette, frames }
  layout(result)
  return result
}

async function put(path, contents, check) {
  const previous = await readFile(path).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (previous?.equals(Buffer.from(contents))) return
  if (check) fail('Missing or stale ' + path)
  await mkdir(dirname(path), { recursive: true })
  const temp = path + '.' + process.pid + '.tmp'
  await writeFile(temp, contents)
  await rename(temp, path)
}

async function previewCast(path, sheets) {
  // Keep frame slots aligned between actors, even when some alternates are absent.
  const width = order.length * size, height = sheets.length * size
  const layers = []
  for (const [i, { bytes, names }] of sheets.entries()) {
    const image = sharp(bytes)
    for (const [j, name] of names.entries()) {
      const input = await image.clone().extract({ left: j * size, top: 0, width: size, height: size }).png().toBuffer()
      layers.push({ input, left: order.indexOf(name) * size, top: i * size })
    }
  }
  const page = await sharp({ create: { width, height, channels: 3, background: '#80747a' } })
    .composite(layers).png().toBuffer()
  const enlarged = await sharp(page).removeAlpha().resize(width * 4, height * 4, { kernel: 'nearest' }).png().toBuffer()
  await put(path, enlarged)
}

export async function press({ source = art, out = root, check, importRole, allowNew, png, preview } = {}) {
  if (importRole !== undefined && (!isRole(importRole) || check)) fail('Use --import ROLE without --check')
  if (!importRole && (png !== undefined || allowNew)) fail('--png and --allow-new require --import ROLE')
  if (preview !== undefined && (check || importRole || !/\.png$/i.test(preview))) fail('Use --preview FILE.png by itself')
  const dest = resolve(out, 'art/haven/heads')
  const roles = importRole ? [importRole] : (await readdir(source))
    .filter(file => file.endsWith('.js')).sort().map(file => file.slice(0, -3))
  if (!roles.length) fail('No head sources in ' + source)
  const heads = {}
  const files = new Map()
  const sheets = []
  for (const role of roles) {
    if (!isRole(role)) fail('Invalid role ' + role)
    const path = resolve(source, role + '.js')
    const image = join(dest, role + '.png')
    try {
      const url = pathToFileURL(path)
      // Pick up new art when an editor process imports and rebuilds in one session.
      url.searchParams.set('revision', (await stat(path, { bigint: true })).mtimeNs)
      const { default: head } = await import(url.href)
      if (importRole) {
        const edited = await readSheet(head, await readFile(png ?? image), allowNew)
        if (!isDeepStrictEqual(edited, head)) {
          await put(path, 'export default ' + JSON.stringify(edited, null, 2) + '\n')
        }
        return [role]
      }
      const bytes = sheet(head)
      if (!isDeepStrictEqual(await readSheet(head, bytes), head)) fail('Sheet did not round-trip')
      if (preview) sheets.push({ bytes, names: layout(head) })
      files.set(image, bytes)
      files.set(join(dest, role + '.gpl'), swatches(role, head.palette))
      heads[role] = head
    } catch (error) {
      fail(role + ' — ' + error.message)
    }
  }
  if (preview) {
    if ([dest, join(root, 'art/haven/heads')].some(dir => dirname(resolve(preview)).toLowerCase() === dir.toLowerCase())) {
      fail('Choose a preview path outside the exported sheets')
    }
    await previewCast(preview, sheets)
    return roles
  }
  files.set(join(out, 'game/haven/heads.json'), JSON.stringify(heads) + '\n')
  for (const [path, contents] of files) await put(path, contents, check)
  return roles
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({ options: {
      check: { type: 'boolean' }, out: { type: 'string' }, import: { type: 'string' },
      png: { type: 'string' }, 'allow-new': { type: 'boolean' }, preview: { type: 'string' }
    } })
    const roles = await press({ out: values.out, check: values.check, importRole: values.import,
      allowNew: values['allow-new'], png: values.png, preview: values.preview })
    console.log(values.import ? 'Imported' : values.check ? 'Checked' : values.preview ? 'Previewed' : 'Built', roles.join(', '))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
