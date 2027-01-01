import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { noteSprite, notePalette } from '../game/haven/highway.js'
import { defaults } from '../game/haven/settings.js'

const shapes = ['gem','bar','circle']

test('the note sheets preserve every palette index, transparent corner and one-pixel accent', async () => {
  const sizes = [[7,12,15,20],[7,15,18,25],[7,13,17,22]]
  for (const guard of [false,true]) {
    const name = guard ? 'guard' : 'strike'
    const palette = notePalette(guard ? defaults().defenseColor : defaults().offenseColor)
    const png = await readFile(new URL('../art/haven/notes/'+name+'.png',import.meta.url))
    assert.equal(png[25],3,'expected an indexed PNG')
    const {data, info} = await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    assert.deepEqual([info.width,info.height],[192,72])
    const lookup = new Map(Object.entries(palette).map(([k,v]) => [v.slice(1),k]))
    const expected = Array.from({length:72},()=>Array(192).fill('.'))
    for (const [j,shape] of shapes.entries()) {
      for (const [i,w] of [11,21,29,43].entries()) {
        const {rows,scale} = noteSprite(shape,guard,w,sizes[j][i])
        assert.equal(scale,1)
        const x = i*48 + Math.floor((48-rows[0].length)/2)
        const y = j*24 + Math.floor((24-rows.length)/2)
        for (const [dy,row] of rows.entries()) expected[y+dy].splice(x,row.length,...row)
      }
    }
    for (const [y,row] of expected.entries()) {
      const actual = row.map((_,x) => {
        const pos = 4*(y*192+x)
        if (!data[pos+3]) return '.'
        assert.equal(data[pos+3],255)
        return lookup.get(data.toString('hex',pos,pos+3))
      })
      assert.equal(actual.join(''),row.join(''),name+' row '+y)
    }
  }
})

test('4K through 7K symbols fit the lane and remain different even under identical colors', () => {
  const dimensions = [[320,568],[414,864],[720,380],[1080,675],[1440,900],[1920,1080],[3440,1440]]
  for (const [width,height] of dimensions) for (const dpr of [1,1.25,2]) {
    for (const count of [4,5,6,7]) for (const laneWidth of [.7,.81,1.25]) {
      const w = Math.round(width*.35*laneWidth)
      const u = Math.min(w/330,height/780)
      const lane = (w-22*u)/count
      const x = Math.floor(dpr*(lane - Math.min(lane*.06,4*u)))
      for (const noteSize of [.6,.8,1.5]) for (const shape of shapes) {
        const circle = shape==='circle'
        const y = Math.floor(dpr*Math.min(lane*(circle?.95:1.18),u*(circle?47:33)*noteSize))
        const [strike,guard] = [false,true].map(guard => {
          const {rows,scale} = noteSprite(shape,guard,x,y)
          assert.ok(scale>=1 && Number.isInteger(scale))
          assert.ok(rows[0].length*scale<=x)
          assert.ok(rows.length*scale<=Math.max(y,7))
          if (circle) assert.equal(rows[0].length,rows.length)
          assert.ok(rows.every(row=>row.length===rows[0].length && /^[.ibmclhw]+$/.test(row)))
          const mark = rows.join('').replace(/[^i]/g,'.')
          assert.ok(mark.includes('i'))
          return mark
        })
        assert.notEqual(strike,guard)
      }
    }
  }
})

test('custom palette preserves the chosen midtone and neutral glyph ink', () => {
  for (const hex of ['#ffffff','#61dcff','#ffbf45','#c275ee','#9bbd69']) {
    const palette = notePalette(hex)
    assert.equal(palette.c,hex)
    assert.equal(palette.i,'#11172f')
    for (const rgb of Object.values(palette)) assert.match(rgb,/^#[0-9a-f]{6}$/i)
  }
})
