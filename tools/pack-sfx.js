// node tools/pack-sfx.js kart path/to/pack.json
// Pack only the selected effects. The live updater and portable HTML both
// understand UTF-8 JSON, so the game never needs a third-party audio server.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const [, , world, index] = process.argv
if (!/^(ui|arena|night|kart)$/.test(world) || !index) throw Error('Expected bank name and pack.json')
const selected = JSON.parse(readFileSync(index,'utf8').replace(/^\uFEFF/,''))
const bank = {}
for (const [key, {file,credit}] of Object.entries(selected)) {
  if (!/^\w+$/.test(key) || !credit?.includes('CC0') || !credit.includes('https://')) throw Error('Check source credit for '+key)
  const data = readFileSync(resolve(dirname(index),file))
  if (data.toString('ascii',0,4) !== 'OggS' || !data.includes('vorbis')) throw Error('Expected Vorbis in '+file)
  bank[key] = { credit, ogg:data.toString('base64') }
}
mkdirSync('game/audio',{recursive:true})
writeFileSync('game/audio/'+world+'.json',JSON.stringify(bank,null,2)+'\n')
console.log(world,Object.keys(bank).length,'effects')
