// A tiny, palette-indexed pixel stage. Rasterize bones into the same texel
// grid even when rotated, preserving pixel size, corners and occlusion.
// Coordinates are in 1/36 m. Y grows down the screen from the actor's feet.
export function createRaster(T, width, height, pivotX, pivotY, palette) {
  const surface = new Uint32Array(width*height)
  const texture = new T.DataTexture(new Uint8Array(surface.buffer),width,height)
  texture.colorSpace=T.SRGBColorSpace
  texture.magFilter=texture.minFilter=T.NearestFilter
  texture.generateMipmaps=false
  texture.flipY=true

  // Store as RGB bytes, packed into one register for fast pixel writes.
  const colors = {}
  function recolor(palette) {
    for (const [key,rgb] of Object.entries(palette)) {
      const n=parseInt(rgb,16)
      colors[key]=(0xff000000 | ((n & 255)<<16) | (n&65280) | (n>>16)) >>> 0
    }
  }
  recolor(palette)
  let a=1,b=0,x=pivotX,y=pivotY
  function at(cx=0,cy=0,angle=0){
    a=Math.cos(angle);b=Math.sin(angle)
    x=Math.round(pivotX+cx);y=Math.round(pivotY+cy)
  }
  function dot(ink,u,v,w=1,h=1){
    const col=colors[ink]
    for(let i=0;i<h;i++) {
      const xx=Math.round(x+a*u-b*(v+i))
      const yy=Math.round(y+b*u+a*(v+i))
      if(yy>=0 && yy<height && xx>=0 && xx+w<=width)surface.fill(col,yy*width+xx,yy*width+xx+w)
    }
  }

  // Draw a connected line with whole-pixel endpoints.
  function line(ink,u,v,s,t,size=1) {
    const x1=x+a*u-b*v,y1=y+b*u+a*v
    const dx=a*(s-u)-b*(t-v),dy=b*(s-u)+a*(t-v)
    const length=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))))
    const offset=Math.floor((size-1)/2),col=colors[ink]
    for(let k=0;k<=length;k++){
      const xx=Math.round(x1+dx*k/length)-offset,yy=Math.round(y1+dy*k/length)-offset
      if(xx<0||yy<0||xx+size>width||yy+size>height)continue
      const i=yy*width+xx
      if(size===1)surface[i]=col
      else for(let j=i;j<i+size*width;j+=width)surface.fill(col,j,j+size)
    }
  }

  // Fill nonconvex polygon spans. Vertices are specified on pixel corners.
  const X=new Float64Array(128),Y=new Float64Array(128),hits=new Float64Array(128)
  function poly(ink,...p) {
    let top=height,bottom=0
    const n=p.length>>1,col=colors[ink]
    for(let j=0;j<n;j++) {
      const u=p[2*j],v=p[2*j+1]
      X[j]=x+a*u-b*v;Y[j]=y+b*u+a*v
      if(Y[j]<top)top=Y[j]
      if(Y[j]>bottom)bottom=Y[j]
    }
    top=Math.max(0,Math.ceil(top-.5))
    bottom=Math.min(height,Math.ceil(bottom-.5))
    for(let row=top;row<bottom;row++) {
      const cy=row+.5
      let ct=0
      for(let i=0,j=n-1;i<n;j=i++) {
        if((Y[i]>cy)===(Y[j]>cy))continue
        const cut=Math.ceil(X[i]+(cy-Y[i])/(Y[j]-Y[i])*(X[j]-X[i])-.5)
        let k=ct++
        while(k && cut<hits[k-1]){hits[k]=hits[k-1];k--}
        hits[k]=cut
      }
      for(let k=0;k<ct;k+=2) {
        const left=Math.max(0,hits[k]),right=Math.min(width,hits[k+1])
        if(left<right)surface.fill(col,row*width+left,row*width+right)
      }
    }
  }

  // Face cels already include the light in their palette. Protect those
  // pixels from procedural highlights, even on an exposed ear or fringe.
  let stamped
  function stamp(runs,u,v) {
    const cx=pivotX+Math.round(u),cy=pivotY+Math.round(v)
    stamped??=new Uint8Array(surface.length)
    for(let i=0;i<runs.length;i+=4){
      const left=cx+runs[i],row=cy+runs[i+1]
      const start=Math.max(0,left),end=Math.min(width,left+runs[i+2])
      if(start>=end||row<0||row>=height)continue
      const at=row*width
      surface.fill(runs[i+3],at+start,at+end)
      stamped.fill(1,at+start,at+end)
    }
  }
  // Artist-selected high edge, including flying cloth and narrow tines.
  function light() {
    const gold=colors.rim
    for(let row=1;row<height-1;row++){
      let i=row*width+1
      for(const end=i+width-2;i<end;i++){
        if(surface[i] && !surface[i-width] && !stamped?.[i] && (!surface[i-1] || surface[i+width]))surface[i]=gold
      }
    }
  }

  function draw(artist,pose) {
    surface.fill(0)
    stamped?.fill(0)
    at()
    const anchors=artist(brush,pose)
    light()
    texture.needsUpdate=true
    return anchors
  }
  const brush={at,dot,line,poly,stamp}
  return {texture,width,height,pivotX,pivotY,draw,recolor}
}
