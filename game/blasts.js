// One set of tuning values for the browser simulation and battle service.
export const profiles = {
  punch:   {damage:12, force:1.25, cost:0},
  ki:      {damage: 7, force: .5,  cost:5,  speed:19},
  kame:    {damage: 8, force:1.05, cost:18, speed:15},
  galick:  {damage:12, force:2.15, cost:24, speed:10},
  masenko: {damage: 6, force: .65, cost:14, speed:22}
}

export function kiCost(kind,level=1) {
  return profiles[kind].cost + (kind==='punch'||kind==='ki' ? 0 : 3*(level-1))
}

export function recharge(ki,elapsedSeconds) {
  return Math.min(100,ki + Math.max(0,elapsedSeconds)*4)
}
