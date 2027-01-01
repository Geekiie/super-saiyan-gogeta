import {readFile,writeFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createJudge,chartInfo} from '../../../game/haven/timing.js'
import {analyze} from '../../../game/haven/quantum.js'
import {normalize,describe} from './model.js'

// Serialize JSON as data, never as executable source or an object literal.
// This also preserves JSON keys named "__proto__" without changing prototypes.
export function compile(input) {
  const chart=normalize(input)
  if (!/^[a-z][a-z0-9_-]{0,63}$/.test(chart.id)) throw new Error('Use a short lowercase id with digits, dashes or underscores.')
  const {valid,warnings,errors,metrics}=analyze(chart)
  if (!valid) throw new Error(errors.join(' '))
  const judge=createJudge(chart)
  const score=JSON.stringify(chart)
  const source='// Rhythm Haven score. Recording and usage rights are maintained separately.\n'+
    'export const chart = JSON.parse('+JSON.stringify(score).replaceAll('<','\\u003c')+')\n'
  return {
    source,
    report:{
      ...chartInfo(chart),duration:chart.duration,local:!!chart.local,
      notes:chart.notes.length,phrases:chart.phrases.length,judgements:judge.stats.total,
      holds:metrics.holds,peakInputsPerSecond:metrics.peakNps,handLoads:metrics.handLoads,
      warnings:Array.from(new Set([...warnings,...describe(chart).warnings]))
    }
  }
}

const usage='Usage: node tools/haven/editor/compile.js chart.json [--strict] [--module output/chart.js]'
async function main(args) {
  const [path,...flags]=args
  if (!path || path==='--help') {
    console.log(usage)
    if (!path) process.exitCode=1
    return
  }
  let output,strict=false
  while (flags.length) {
    const flag=flags.shift()
    if (flag==='--strict') strict=true
    else if (flag==='--module' && !output && flags.length) output=flags.shift()
    else throw new Error(usage)
  }
  if (output && !['.js','.mjs'].includes(extname(output))) throw new Error('Use a .js or .mjs module output path.')
  const bytes=await readFile(path)
  if (bytes.byteLength>12*1024*1024) throw new Error('Use a chart up to 12 MiB.')
  const {report,source}=compile(JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,'')))
  console.log(JSON.stringify(report,null,2))
  if (strict && report.warnings.length) throw new Error('Review warnings before strict export.')
  if (output) {
    await writeFile(output,source,{flag:'wx'})
    console.error('New chart module written. Check recording and chart rights before redistribution.')
  }
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error=>{
    console.error(error.message)
    process.exitCode=1
  })
}
