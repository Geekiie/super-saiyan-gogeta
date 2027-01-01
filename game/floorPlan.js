// Coordinates in metres. Every doorway is shared by the walls, plan and spider.
export const width=72,depth=48
export const rooms=[], walls=[]
export const doors=[[5,9,1],[8.1,6],[4.9,2.25],[4.9,-2.25],[2.35,-6.5,1],
  [-2.35,-6.5,1],[-4.9,-2.25],[-4.9,2.25],[-5,9,1],[-9.5,-6],[-9,6],[-4,6]]
  .map(([x,z,v])=>({x,z,vertical:!!v}))
function wall(vertical,fixed,lo,hi,openings=[],glass=false){
  walls.push([vertical,fixed,lo,hi,openings,glass])
  for(const [mid] of openings) doors.push({vertical,x:vertical?fixed:mid,z:vertical?mid:fixed})
}
function add(name,layout,left,right,back,front,station=false){
  const r={name,layout,x:(left+right)/2,z:(back+front)/2,w:right-left,d:front-back,station}
  rooms.push(r)
  return r
}
add('Warehouse','warehouse',-36,-12,-24,-1.5)
add('Atrium','atrium',12,36,-24,-12)
export function heightAt(x,z) {
  if(x<-12 && z<-1.5)return 8.8
  if(x>12 && z<-12)return 6.3
  return 3.15
}
// Two cross passages link the original reception and office to the long galleries.
wall(true,-12,-24,12,[[-14.25,'NORTH HALL','WAREHOUSE'],[0,'RECEPTION','WEST WING']])
wall(true,12,-24,12,[[-14.25,'ATRIUM','NORTH HALL'],[0,'EAST WING','RECEPTION']])
wall(false,-12,-12,12,[[-9,'NORTH HALL','MANAGER'],[9,'NORTH HALL','OPEN OFFICE']])
wall(false,12,-12,12,[[-9,'IT','SOUTH HALL'],[9,'SECURITY','SOUTH HALL']])
wall(false,-1.5,-36,-12,[[-30,'WAREHOUSE','WEST HALL'],[-18,'WAREHOUSE','WEST HALL']])
wall(true,0,-24,-16.5,[],true)
const director=add('Director’s Office','executive',-12,0,-24,-16.5,true)
add('Boardroom','meeting',0,12,-24,-16.5)
wall(false,-16.5,-12,12,[[-6,'DIRECTOR','NORTH HALL'],[6,'BOARDROOM','NORTH HALL']],true)
const sales=add('Sales','desks',26.35,36,-12,-2.25,true)
add('Support','desks',12,21.65,-12,-2.25)
wall(false,-12,12,36,[[17.175,'ATRIUM','SUPPORT'],[24,'ATRIUM','EAST HALL'],[33.8,'ATRIUM','SALES']])
wall(false,-2.25,12,36,[[17.175,'SUPPORT','EAST HALL'],[30.825,'SALES','EAST HALL']],true)
for(const x of [21.65,26.35])wall(true,x,-12,-2.25,[[-7.125,x<24?'SUPPORT':'EAST HALL',x<24?'EAST HALL':'SALES']])
for(const side of [-1,1]){
  const l=side<0?-36:12,mid=l+12,r=l+24
  const one=side<0?'Records':'Studio',two=side<0?'Mailroom':'Personnel'
  add(one,side<0?'files':'training',l,mid-2.35,2.25,12)
  add(two,side<0?'print':'desks',mid+2.35,r,2.25,12)
  wall(true,mid-2.35,2.25,12,[[7.125,one.toUpperCase(),'SOUTH HALL']])
  wall(true,mid+2.35,2.25,12,[[7.125,'SOUTH HALL',two.toUpperCase()]])
  for(const z of [2.25,12]) {
    const entry=name=>z===2.25?['MAIN HALL',name.toUpperCase()]:[name.toUpperCase(),'SOUTH HALL']
    wall(false,z,l,mid-2.35,[[l+5.175,...entry(one)]],z===2.25)
    wall(false,z,mid+2.35,r,[[r-5.175,...entry(two)]],z===2.25)
  }
}
const departments=[['Server Room','servers'],['Archive','files'],['Facilities','print'],
  ['Staff Lounge','lounge'],['Training','training'],['Design','desks']]
const south=departments.map(([name,layout],i)=>{
  const x=-36+i*12
  if(i)wall(true,x,16.5,24,[[20.25,departments[i-1][0].toUpperCase(),name.toUpperCase()]])
  return add(name,layout,x,x+12,16.5,24,i===0)
})
wall(false,16.5,-36,36,south.map(r=>[r.station?r.x+3.7:r.x,'SOUTH HALL',r.name.toUpperCase()]),true)
export const offices=rooms.filter(r=>r.layout!=='atrium' && r.layout!=='warehouse')
export function room(p,core){
  if(Math.abs(p.x)<12 && Math.abs(p.z)<12) return core(p)
  return rooms.find(r=>Math.abs(r.x-p.x)<=r.w/2 && Math.abs(r.z-p.z)<=r.d/2)?.name ||
    (p.z<=-12?'North Hall':p.z>=12?'South Hall':p.x<0?'West Hall':'East Hall')
}
function site(r,objective,use){
  return [r.x,r.z-r.d/2+.5,r.name,objective,use]
}
export const jobs=[
  [2.5,6.45,'Reception','Clock in at Reception','Punch time card'],
  [10.6,6.45,'Security','Review the alarm in Security','Rewind CCTV'],
  site(sales,'Find the server key in Sales','Search workstation'),
  site(south[0],'Restart the server in the Server Room','Turn server key'),
  site(director,'Get the override card from the director’s office','Take override card'),
  [0,-11.5,'Elevator','Meet at the elevator','Swipe card and escape']
].map(([x,z,name,objective,use])=>({x,z,name,objective,use}))
export const alarms=jobs.map((_,i)=>i<3?null:{x:jobs[i-1].x,z:jobs[i-1].z+1.5})
