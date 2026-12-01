// The study renderer compiles this extension. The show keeps its original shaders
// and geometry. Height has two fixed landmarks: the lowest bough and the trunk tip.
const specimenEditing={
 glsl:`uniform vec4 treeY,treeGrowth;
 bool keepPart(vec2 rank){return treeY.x<=0. || all(lessThanEqual(rank,treeGrowth.zw));}
 float heightSlope(float y){return y<=0.||y>treeY.y?1.:(y<=treeY.x?treeY.z/treeY.x:(treeY.w-treeY.z)/(treeY.y-treeY.x));}
 float poseHeight(float y){if(treeY.x<=0.||y<=0.)return y;
   if(y<=treeY.x)return y*treeY.z/treeY.x;
   return y<=treeY.y?mix(treeY.z,treeY.w,(y-treeY.x)/(treeY.y-treeY.x)):treeY.w+y-treeY.y;}
 vec3 posePoint(vec3 p){if(treeY.x<=0.)return p;
   float t=smoothstep(treeGrowth.y,treeGrowth.y*2.5,length(p.xz));
   return vec3(p.x*mix(1.,treeGrowth.x,t),poseHeight(p.y),p.z*mix(1.,treeGrowth.x,t));}
 vec3 poseNormal(vec3 p,vec3 n){if(treeY.x<=0.)return n;
   float r=length(p.xz),edge=1.5*treeGrowth.y,t=clamp((r-treeGrowth.y)/edge,0.,1.);
   float a=mix(1.,treeGrowth.x,t*t*(3.-2.*t)), da=(treeGrowth.x-1.)*6.*t*(1.-t)/edge;
   vec2 radial=p.xz/max(.0001,r);vec2 nr=radial*dot(n.xz,radial);
   vec2 xz=(n.xz-nr)/a+nr/max(.1,a+r*da);
   return normalize(vec3(xz.x,n.y/heightSlope(p.y),xz.y));}`,
 // A constant byte pair per triangle / pen segment; all passes make the same
 // keep decision. Sliding a density control never builds or uploads another tree.
 masks(g){
   const vertices=new Uint8Array(g.verts*2),strokes=new Uint8Array(g.strokes.length/5),a=g.edit.runs;
   for(let j=0;j<a.length;j+=4){
     for(let i=a[j]*2,end=(a[j+4]??g.verts)*2;i<end;i+=2){vertices[i]=a[j+2];vertices[i+1]=a[j+3];}
     for(let i=a[j+1]*2,end=(a[j+5]??(g.strokes.length/10))*2;i<end;i+=2){strokes[i]=a[j+2];strokes[i+1]=a[j+3];}
   }return {vertices,strokes};
 }
};
