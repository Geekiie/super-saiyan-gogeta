// Export the same cel indices the game paints. Each 48×24 tile uses its
// native grid. Column 1 is reserved for the narrow-phone fallback.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'
import { noteSprite, notePalette } from '../../../game/haven/highway.js'
import { defaults } from '../../../game/haven/settings.js'

const layouts = [
  ['gem', [7, 12, 15, 20]],
  ['bar', [7, 15, 18, 25]],
  ['circle', [7, 13, 17, 22]]
]
const widths = [11, 21, 29, 43]
const width = 48 * widths.length, height = 24 * layouts.length
const folder = resolve(import.meta.dirname, '../../../art/haven/notes')

function chunk(name, data = Buffer.alloc(0)) {
  const result = Buffer.alloc(data.length + 12)
  result.writeUInt32BE(data.length)
  result.write(name, 4, 'ascii')
  data.copy(result, 8)
  result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4)
  return result
}

export function noteSheet(guard) {
  const settings = defaults()
  const colors = notePalette(guard ? settings.defenseColor : settings.offenseColor)
  const keys = ['.', ...Object.keys(colors)]
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header.set([8,3], 8)
  const rgb = Buffer.from('000000'+Object.values(colors).map(c => c.slice(1)).join(''), 'hex')
  const data = Buffer.alloc((width + 1) * height)
  for (const [j, [shape, sizes]] of layouts.entries()) {
    for (const [i, w] of widths.entries()) {
      const { rows, scale } = noteSprite(shape, guard, w, sizes[i])
      if (scale !== 1) throw Error('Expected native pixel size for ' + shape)
      const x = i*48 + Math.floor((48-rows[0].length)/2)
      const y = j*24 + Math.floor((24-rows.length)/2)
      for (const [v,row] of rows.entries()) {
        for (let u=0; u<row.length; u++) {
          const color = keys.indexOf(row[u])
          if (color < 0) throw Error('Unknown palette index '+row[u])
          data[(y+v)*(width+1)+1+x+u] = color
        }
      }
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'), chunk('IHDR',header), chunk('PLTE',rgb),
    chunk('tRNS',Buffer.from([0])), chunk('IDAT',deflateSync(data)), chunk('IEND')
  ])
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check')
  if (!check) await mkdir(folder, { recursive: true })
  for (const name of ['strike', 'guard']) {
    const image = noteSheet(name==='guard')
    const file = resolve(folder, name+'.png')
    if (check) {
      if (!image.equals(await readFile(file))) throw Error('Refresh the notes in ' + file)
    } else await writeFile(file, image)
    console.log(check?'Verified':'Exported',file)
  }
}
