/** Native CPU optical automaton. Canvas only receives the composed RGBA frame.
 * No GPU, WebGL, model, image service, or static mesh is required.
 * Orthographic rasterization is a first implementation, not cinematic rendering.
 */
export function rasterizeSurface(mesh,width,height,yaw=.55,pitch=.15) {
  const rgba=new Uint8ClampedArray(width*height*4);
  const depth=new Float32Array(width*height); depth.fill(Infinity);
  for(let i=0;i<rgba.length;i+=4){rgba[i]=24;rgba[i+1]=20;rgba[i+2]=30;rgba[i+3]=255;}
  const {positions:p,normals:n,colors:c,indices}=mesh;
  if(!p.length || !indices.length)return rgba;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const v=new Float32Array(p.length), light=new Float32Array(p.length/3);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(let i=0;i<p.length;i+=3){
    const x=p[i]*cy+p[i+2]*sy,z=-p[i]*sy+p[i+2]*cy;
    const y=p[i+1]*cp-z*sp;
    v[i]=x;v[i+1]=y;v[i+2]=p[i+1]*sp+z*cp;
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    const nx=n[i]*cy+n[i+2]*sy,nz=-n[i]*sy+n[i+2]*cy,ny=n[i+1]*cp-nz*sp;
    const zz=n[i+1]*sp+nz*cp;
    light[i/3]=.34+.66*Math.max(0,nx*(-.32)+ny*.66+zz*(-.68));
  }
  const s=Math.min(width*.78/Math.max(.01,maxX-minX),height*.78/Math.max(.01,maxY-minY));
  for(let i=0;i<v.length;i+=3){v[i]=(v[i]-(minX+maxX)/2)*s+width/2;v[i+1]=height/2-(v[i+1]-(minY+maxY)/2)*s;}
  const edge=(ax,ay,bx,by,x,y)=>(x-ax)*(by-ay)-(y-ay)*(bx-ax);
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,d=indices[i+2]*3;
    const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],dx=v[d],dy=v[d+1];
    const area=edge(ax,ay,bx,by,dx,dy);
    if(Math.abs(area)<1e-7)continue;
    const x0=Math.max(0,Math.floor(Math.min(ax,bx,dx))),x1=Math.min(width-1,Math.ceil(Math.max(ax,bx,dx)));
    const y0=Math.max(0,Math.floor(Math.min(ay,by,dy))),y1=Math.min(height-1,Math.ceil(Math.max(ay,by,dy)));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=edge(bx,by,dx,dy,x+.5,y+.5)/area,w=edge(dx,dy,ax,ay,x+.5,y+.5)/area,t=1-u-w;
      if(u<0||w<0||t<0)continue;
      const z=u*v[a+2]+w*v[b+2]+t*v[d+2],j=y*width+x;
      if(z>=depth[j])continue;depth[j]=z;
      const shade=u*light[a/3]+w*light[b/3]+t*light[d/3];
      for(let k=0;k<3;k++)rgba[j*4+k]=255*Math.pow(Math.max(0,Math.min(1,shade*(u*c[a+k]+w*c[b+k]+t*c[d+k]))),1/2.2);
    }
  }
  return rgba;
}
