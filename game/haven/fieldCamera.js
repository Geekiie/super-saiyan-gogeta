// Frame the same patch of paving the player walks over. Neither the scene
// nor the time of day changes. Projection shift leaves room for the notes.
const {min,max,sin,cos}=Math
const clamp=x=>min(1,max(0,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,x)=>a+(b-a)*x
export const mark={x:43,y:0,z:6}
export const home={x:mark.x-2,z:mark.z+.06}
export const watch={x:23,y:3.6,z:-16}
// Store the two lens settings in the local session. Mouse detents, line
// scrolls and high resolution trackpads all scale the image logarithmically.
export function scrollZoom(value,event,battle=false){
  const {deltaMode,deltaY}=event
  if(!Number.isFinite(deltaY)||!deltaY)return value
  const ticks=deltaY*(deltaMode===1?1/3:deltaMode===2?1:.01)
  const delta=max(-4,min(4,ticks))
  return max(battle?.8:.72,min(battle?1.06:2.5,value*Math.exp(-delta*(battle?.048:.145))))
}
export function followZoom(current,target,dt,snap){
  return snap||Math.abs(target-current)<.0005?target:mix(current,target,-Math.expm1(-18*dt))
}
// In a room the lens follows only part of the player's motion. Dolly
// sideways and vertically as the field narrows to keep their feet in view.
export function focusKeeper(camera,scale,x,y,z){
  if(scale===1)return
  const p=camera.position,a=camera.rotation.x
  const weight=max(0,1-1/scale)
  const up=(y+.89-p.y)*cos(a)+(z-p.z)*sin(a)
  p.x+=(x-p.x)*weight
  p.y+=up*cos(a)*weight
  p.z+=up*sin(a)*weight
  camera.zoom*=scale
}
export const sites={
  dunlin:{id:'bellhart',origin:mark,home,stand:{x:40.75,z:8.25}},
  latch:{id:'windray',origin:watch,home:{x:watch.x-2,z:watch.z+.06},stand:{x:19.55,z:-14.2}},
  drum:{id:'dredger',origin:{x:0,y:0,z:0},home:{x:-2,z:.06},stand:{x:-3.45,z:1.8}}
}
// Both peers can approach the same mark. Keep the far keeper on the
// upstage side until the players walk apart. Never change a travel sample.
export function separateCast(site,player,partner) {
  if(!site || !partner || !player)return partner
  if(site===sites.drum && player.z>7 && partner.z>7){
    const atLift=p=>Math.hypot(p.x+3,p.z-9)
    const weight=1-ease((max(atLift(player),atLift(partner))-.2)/1.1)
    if(weight>0)return {...partner,x:mix(partner.x,-4.07,weight),z:mix(partner.z,8.83,weight)}
  }
  const distance=p=>Math.hypot(p.x-site.home.x,p.z-site.home.z)
  const gap=Math.max(distance(player),distance(partner))
  if(gap>=1.72)return partner
  const weight=1-ease((gap-.32)/1.4)
  return {...partner,x:mix(partner.x,site.origin.x-3.27,weight),
    z:mix(partner.z,site.origin.z-1.28,weight)}
}
export function frameCamera(view,elapsed,t,origin=mark) {
  const entering=view.phase==='intro'||view.phase==='playing'||view.phase==='results'
  // A shorter slide uses the same time window. Snap the remaining distance
  // on the cut so lowering motion never speeds up the camera.
  const motion=view.reduceMotion?0:clamp(view.cameraMotion??1)
  const progress=clamp(elapsed/(entering?.98:.71))
  const fight=entering?1-motion*ease(1-progress):motion*ease(1-progress)
  const stance=entering?ease((elapsed-.11)/.72):0
  const shake=view.reduceMotion?0:(view.shake||0)
  const lead=motion*(view.impact||0)*(view.peer?.42:origin===mark?1:.64)
  return {fight,stance,
    frameCamera(camera) {
      const {position:p,rotation:r,aspect}=camera
      const distance=12.9
      // Drop toward the paving as the blade extends. Ease back with the
      // defender to let the oncoming antlers clear the health display.
      const pitch=.214-.061*lead
      const heroZ=origin.z+distance*cos(pitch)
      const heroY=origin.y+1.29+distance*sin(pitch)
      const aimX=origin.x+lead*.36+shake*.05*sin(79*t)
      const aimY=heroY+shake*.048*sin(67*t)
      // Keep eye on the keeper throughout the lowering of the camera.
      const z=mix(p.z,heroZ,fight)
      const y=mix(p.y,aimY,fight)
      p.set(mix(p.x,aimX,fight),y,z)
      r.x=mix(r.x,-Math.atan2(y-origin.y-mix(.84,1.29,fight),z-origin.z),ease(fight*3))
      // Allow the Dredger's long upper fin to clear the right margin
      // even at maximum recoil and during the closing camera push.
      const lock=origin===sites.drum.origin
      const scale=min(view.battleZoom??1,lock||view.peer?1.025:1.06)
      camera.zoom=mix(camera.zoom,scale*min(1.08,aspect/(lock?1.84:1.68))*(1+(view.zoom||0)*(lock?.046:.093)+lead*.085),fight)
    },
    lens(camera) {
      camera.projectionMatrix.elements[8]=-fight*(view.peer?.367:.33)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }}
}
