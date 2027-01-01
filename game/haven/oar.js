// All Hands · Hunter board at the Knotted Oar. Four knocks count us in.
// Notes follow the attacks in the played take, with an early turn into
// the last chord. A pitch of 2 in the five-key part is the ship's bell.
function score(bell) {
  const phrases=[], notes=[]
  function strain(start,name,voice,defense,...bars) {
    const first=notes.length
    for (const [time,lane,end] of bars.flat()) {
      // The two thumbs share the middle rope. The hands stay on the pans.
      const finger=lane==='rope'?2:bell&&lane>=2?lane+1:lane
      const n={time,lane:finger,defense}
      if(end)n.end=end
      notes.push(n)
    }
    phrases.push({start,name,voice,defense,first,count:notes.length-first})
  }

  strain(0,'A foot on the gunwale','Plucked cello and fiddle',false,
    [[2002,1],[2499,2],[3003,0],[3499,3]],
    [[4002,bell?'rope':1],[4499,2],[5003,0],[5499,3]],
    [[6001,1],[6499,2],[7003,3],[7499,1]],
    [[8001,bell?'rope':2],[8499,1],[9003,0],[9499,2]])

  strain(10002,'Catch the wind','Penny whistle',true,
    [[10002,2,11003],[11234,3],[11499,1]],
    [[12001,bell?'rope':0,13003],[13499,2]],
    [[14002,1,15003],[15236,0],[15499,2]],
    [[16002,bell?'rope':3,17003],[17499,1]])

  strain(18002,'The other crew','Dulcimer and heel',false,
    [[18002,0],[18490,2],[18723,1],[19003,3],[19204,2],[19462,0]],
    [[20001,bell?'rope':1],[20499,2],[21003,0],[21499,3]],
    [[21988,3],[22462,1],[22720,2],[23004,0],[23216,1],[23499,3]],
    [[24002,bell?'rope':2],[24499,1],[25003,3],[25499,0]])

  strain(26002,'Hands to the line','Fiddle and drum',false,
    [[26002,1],[26500,2],[26755,1],[27003,3],[27499,0]],
    [[28002,1],[28475,2],[28720,1],[29003,3],[29499,0]],
    [[30017,bell?'rope':1],[30484,2],[30720,1],[30974,3],[31484,0]],
    [[31985,bell?'rope':2],[32462,1],[32708,2],[32970,0],[33487,3]])

  strain(33996,'Take the weight','String and dulcimer answer',true,
    [[33996,0],[34474,2],[34968,1],[35204,3],[35464,0]],
    [[35994,bell?'rope':1],[36466,3],[37003,1],[37259,2],[37499,0]])

  strain(38001,'All hands','Ensemble',false,
    [[38001,0],[38001,2],[38474,1],[38722,2],[39003,3],[39243,1],[39499,0]],
    [[40017,1],[40483,2],[40854,3],[41224,1],[41490,0],[41490,bell?'rope':3]])
  return {
    id:'oar',version:1,keys:bell?5:4,duration:46000,title:'All Hands',artist:'Rhythm Haven',
    difficulty:bell?'Brass bell':'First watch',weapon:'longsword',practice:bell,
    bpm:120,beatMs:500,offset:0,tempoMap:[{time:0,bpm:120,meter:4,beatLength:500,inherited:false}],
    finalImpact:41490,phrases,notes
  }
}
export const chart=score(false)
export const rehearsal=score(true)
const total=chart.notes.reduce((count,n)=>count+(n.end==null?1:2),0)
export function assessment(stats) {
  const accuracy=stats?.accuracy
  const passed=stats?.total===total && stats.judged===total && stats.hp>0 && stats.hp<=100 &&
    Number.isFinite(accuracy) && accuracy>=.8 && accuracy<=1 && stats.score===Math.round(accuracy*1e6)
  return {passed,accuracy}
}
