// Interpolate each cross-section of a sculpted surface. The angular seam is
// shared, so a specular reflection can travel around it without a split.
function sculpt(T){
 function profile(rows,t){
  const last=rows.length-1,f=clamp(t)*last,i=min(floor(f),last-1),s=f-i;
  const a=rows[max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[min(last,i+2)];
  return b.map((v,k)=>v+.5*s*(c[k]-a[k]+s*(2*a[k]-5*v+4*c[k]-d[k]+s*(3*(v-c[k])+d[k]-a[k]))));
 }
 function shell(parent,material,n,m,fn,loop=true){
  const p=[],uv=[],idx=[],stride=loop?m:m+1;
  for(let i=0;i<=n;i++)for(let j=0;j<stride;j++){
   const u=i/n,v=j/m;
   p.push(...fn(u,v*TAU));uv.push(u,v);
   if(i<n&&j<m){
    const k=i*stride+j,l=i*stride+(j+1)%stride;
    idx.push(k,l,k+stride,k+stride,l,l+stride);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const obj=new T.Mesh(geo,material);parent.add(obj);
  return obj;
 }
 // Swept hydrofoil, long axis Z. Width, camber and twist change along
 // the span, tapering to the fine bevel of the trailing edge.
 function foil(parent,material,side,rows,n=28,m=16){
  return shell(parent,material,n,m,(t,a)=>{
   const [x,y,z,width,thick,twist]=profile(rows,t);
   const chord=width*cos(a),rise=thick*(sin(a)-.19*cos(a)**2);
   return [x+chord*cos(twist)-rise*sin(twist),y+chord*sin(twist)+rise*cos(twist),z*side];
  });
 }
 return {shell,profile,foil};
}
