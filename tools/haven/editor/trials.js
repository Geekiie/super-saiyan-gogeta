// The Hunter board and its rehearsal share a recording. They are not
// enemies and do not participate in the campaign weapon generator.
const oar={
  id:'oar',version:1,title:'All Hands',zone:'tavern',duration:46000,
  chartModule:'haven/oar.js',music:'haven/music/oar.json',
  sha256Wav:'d5ad99d85dcfa59ade624ab41a8029d91e9a000052e3477278f3f005885d5eea',
  sha256Ogg:'dc4a0255156d9c7e4342b202db93899d7f2d3e71919b362b8ae2561ea25df338'
}
export const trials=[
  {...oar,part:'chart',keys:4,name:'First watch',practice:false,chartChecksum:'b67fc97f'},
  {...oar,part:'rehearsal',keys:5,name:'Brass bell',practice:true,chartChecksum:'a9f1572b'}
]

export function trialChart(song,module,chartInfo) {
  const chart=module[song.part]
  if (chart?.id!==song.id || chart.version!==song.version || chart.keys!==song.keys ||
    chart.title!==song.title || chart.difficulty!==song.name || chart.practice!==song.practice ||
    chartInfo(chart).chartChecksum!==song.chartChecksum)
    throw new Error('The '+song.name+' score does not match the installed trial.')
  return chart
}
