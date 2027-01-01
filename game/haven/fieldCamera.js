// Frame the same patch of paving the player walks over. Neither the scene
// nor the time of day changes. Projection shift leaves room for the notes.
const {min,max,sin,cos}=Math
const clamp=x=>min(1,max(0,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,x)=>a+(b-a)*x
export const mark={x:43,y:0,z:6}
export const home={x:mark.x-2,z:mark.z+.06}
export const watch={x:23,y:3.6,z:-16}
export const sites={
  dunlin:{id:'bellhart',origin:mark,home,stand:{x:40.75,z:8.25}},
  latch:{id:'windray',origin:watch,home:{x:watch.x-2,z:watch.z+.06},stand:{x:20.65,z:-14.2}}
}
export function frameCamera(view,elapsed,t,origin=mark) {
  const entering=view.phase==='intro'||view.phase==='playing'||view.phase==='results'
  const progress=entering?clamp(elapsed/.98):1-clamp(elapsed/.71)
  const shift=ease(progress)
  const fight=view.reduceMotion?Number(entering):shift
  const stance=entering?ease((elapsed-.11)/.72):0
  const shake=view.reduceMotion?0:(view.shake||0)
  return {fight,stance,
    frameCamera(camera) {
      const {position:p,rotation:r,aspect}=camera
      const distance=12.9
      const pitch=.214
      const heroZ=origin.z+distance*cos(pitch)
      const heroY=origin.y+1.29+distance*sin(pitch)
      const aimX=origin.x+shake*.05*sin(79*t)
      const aimY=heroY+shake*.048*sin(67*t)
      // Keep eye on the keeper throughout the lowering of the camera.
      const z=mix(p.z,heroZ,fight)
      const y=mix(p.y,aimY,fight)
      p.set(mix(p.x,aimX,fight),y,z)
      r.x=mix(r.x,-Math.atan2(y-origin.y-mix(.84,1.29,fight),z-origin.z),ease(fight*3))
      camera.zoom=mix(camera.zoom,min(1.08,aspect/1.68)*(1+(view.zoom||0)*.093),fight)
    },
    lens(camera) {
      camera.projectionMatrix.elements[8]=-fight*(view.peer?.367:.33)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }}
}
