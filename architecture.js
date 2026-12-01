// Solid and pen geometry of Axis.withgame.html: column(), its profile tables and its stroke recipe.
// Local emitter keeps the original face order and flat normals. The stage owns placement and material.
function makeColumn({height=11,radius=.62,breakAt=1,cutHeight=null}={}){
 const g=mesh(), R=seeded(520), sy=Math.min(1,height/11), H=height/sy, r=radius;
 // cutHeight is a plane in specimen metres. Intersect the original profile so a
 // moving cut never reshapes the stone underneath it. breakAt is the legacy ruin.
 const plane=cutHeight!=null&&cutHeight<height?Math.max(.001,cutHeight/sy):Infinity;
 const stone=[1,1,1], local=p=>[p[0],p[1]*sy,p[2]];
 function quad(a,b,c,d,dl,sd){
   const P=[a,b,c,d].map(local), n=norm(cross(sub(P[1],P[0]),sub(P[3],P[0])));
   const shaft=a[1]>=.96 && Math.max(a[1],b[1])<=H-.95;
   const q=P.map(v=>vert(g,v,n,shaft?1.18:1,stone,sd));g.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);
 }
 function line(a,b,type=0,bright=1,group=0){const salt=R();if(a[1]>plane&&b[1]>plane)return;
   if(a[1]>plane)a=between(b,a,(plane-b[1])/(a[1]-b[1]));else if(b[1]>plane)b=between(a,b,(plane-a[1])/(b[1]-a[1]));
   g.pen.push(...local(a),type,bright,salt,...local(b),type,bright,salt);}
 g.pen=[];
function box(x0,y0,z0,x1,y1,z1,dl=0,sd=.5){
  if(y0>=plane)return;
  if(y1>plane){y1=plane;const rim=[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];rim.forEach((a,i)=>line(a,rim[(i+1)%4]));}
  const p=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  quad(p[1],p[0],p[3],p[2],dl,sd);quad(p[4],p[5],p[6],p[7],dl,sd);quad(p[0],p[4],p[7],p[3],dl,sd);quad(p[5],p[1],p[2],p[6],dl,sd);quad(p[3],p[7],p[6],p[2],dl,sd);quad(p[0],p[1],p[5],p[4],dl,sd);
}
function boxEdges(x0,y0,z0,x1,y1,z1,type=0,bright=1,group=0){
  const X=[x0,x1],Y=[y0,y1],Z=[z0,z1];
  for(const y of Y)for(const z of Z)line([x0,y,z],[x1,y,z],type,bright,group);
  for(const x of X)for(const z of Z)line([x,y0,z],[x,y1,z],type,bright,group);
  for(const x of X)for(const y of Y)line([x,y,z0],[x,y,z1],type,bright,group);
}
function lathe(cx,cz,prof,seg,dl,sd,flute){
  for(let j=0;j<prof.length-1;j++){
    const[r0,y0]=prof[j];let[r1,y1]=prof[j+1];if(y0>=plane)break;
    const cap=y1>=plane;if(cap){r1=mix(r0,r1,(plane-y0)/(y1-y0));y1=plane;}
    const center=cap?vert(g,local([cx,y1,cz]),[0,1,0],1,stone):0;
    for(let i=0;i<seg;i++){
      const a0=i/seg*6.2831853,a1=(i+1)/seg*6.2831853;
      const f0=flute?flute(i):1,f1=flute?flute(i+1):1;
      const p=(r,y,a,f)=>[cx+Math.cos(a)*r*f,y,cz+Math.sin(a)*r*f];
      quad(p(r0,y0,a0,f0),p(r1,y1,a0,f0),p(r1,y1,a1,f1),p(r0,y0,a1,f1),dl,sd);
      if(cap){const a=p(r1,y1,a0,f0),b=p(r1,y1,a1,f1);
        g.i.push(center,vert(g,local(b),[0,1,0],1,stone),vert(g,local(a),[0,1,0],1,stone));line(a,b);}
    }
  }
}
function arcPt(c,U,V,r,a){const cs=Math.cos(a)*r,sn=Math.sin(a)*r;return[c[0]+U[0]*cs+V[0]*sn,c[1]+U[1]*cs+V[1]*sn,c[2]+U[2]*cs+V[2]*sn];}
function arcLine(c,U,V,r,a0,a1,n,type=0,bright=1,group=0){
  let p=arcPt(c,U,V,r,a0);
  for(let i=1;i<=n;i++){const q=arcPt(c,U,V,r,a0+(a1-a0)*i/n);line(p,q,type,bright,group);p=q;}
}
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const TAU=6.2831853;

function column(cx,cz,H,r,opt={}){
  const dl=opt.delay||0,sd=R(),cut=opt.cut||0,top=cut||H;
  box(cx-r*1.4,-.8,cz-r*1.4,cx+r*1.4,.5,cz+r*1.4,dl,sd);
  lathe(cx,cz,[[r*1.34,.5],[r*1.34,.64],[r*1.16,.72],[r*1.26,.84],[r*1.04,.96]],24,dl,sd);
  const fl=i=>[1,.94,.9,.94][((i%4)+4)%4];
  const shaftTop=cut?cut:H-.95,rt=r*(cut?(1-.14*(cut/H)):.86);
  lathe(cx,cz,[[r,.96],[r*.98,(.96+shaftTop)*.45],[rt,shaftTop]],80,dl,sd,fl);
  if(!cut){
    lathe(cx,cz,[[r*.88,H-.95],[r*.98,H-.86],[r*.9,H-.76],[r*1.26,H-.3],[r*1.32,H-.24]],24,dl,sd);
    box(cx-r*1.45,H-.24,cz-r*1.45,cx+r*1.45,H,cz+r*1.45,dl,sd);
  }
  // 线稿：竖向细线、环线、柱础。没长完的柱子，线也只到断口，再往上只留几根下落的虚线
  const nV=14,lt=cut?top:H-.3;
  for(let i=0;i<nV;i++){
    const a=i/nV*TAU+sd,rr=r*1.03,px=cx+Math.cos(a)*rr,pz=cz+Math.sin(a)*rr;
    line([px,.5,pz],[px,lt,pz],i%2?1:0,.8);
    if(cut){if(i%4===0)line([px,lt,pz],[px,H-.3,pz],2,.3);}
    else if(R()<.22){const e=H+2+R()*R()*16;if(opt.plain)R();else line([px,H,pz],[px,e,pz],1,.5);}
  }
  for(const y of cut?[.5,.96,top]:[.5,.96,H-.95,H-.24,H])arcLine([cx,y,cz],X,Z,y<1||(!cut&&y>H-.5)?r*1.36:r*1.02,0,TAU,20,0,.8);
  boxEdges(cx-r*1.4,0,cz-r*1.4,cx+r*1.4,.5,cz+r*1.4,0,.7);
  if(!cut)boxEdges(cx-r*1.45,H-.24,cz-r*1.45,cx+r*1.45,H,cz+r*1.45,0,.7);
}


 column(0,0,H,r,{cut:cutHeight==null&&breakAt<1?breakAt*H:0});
 // Only the ruin needs a stone face across the exposed cut. The original intact column is untouched.
 if(cutHeight==null&&breakAt<1){const y=breakAt*H,rr=r*(1-.14*breakAt);
   const p=i=>[Math.cos(i/80*TAU)*rr*[1,.94,.9,.94][i%4],y*sy,Math.sin(i/80*TAU)*rr*[1,.94,.9,.94][i%4]];
   const center=vert(g,[0,y*sy,0],[0,1,0],1,stone);
   for(let i=0;i<80;i++)g.i.push(center,vert(g,p(i+1),[0,1,0],1,stone),vert(g,p(i),[0,1,0],1,stone));}
 return g;
}

// One transverse profile for an open arch, an arcade bay and the thinner ribs above it.
// width measures between bearing axes, not the empty space between the two stones.
function makeArch(width,rise,style='open',bearing=.62){
 const g=mesh(),half=width/2,t=Math.min(half*.26,bearing*(style==='rib'?.84:1.44)),inner=style==='bay'?half-t-.016:half-t*.52,
       dep=bearing*(style==='rib'?.54:.86),top=rise+t+.22,white=[1,1,1];g.pen=[];
 function Q(a,b,c,d,shade=.55){const n=norm(cross(sub(b,a),sub(d,a))),v=[a,b,c,d].map(p=>vert(g,p,n,1,white,shade));
   g.i.push(v[0],v[1],v[2],v[0],v[2],v[3]);}
 function line(a,b){g.pen.push(...a,0,.72,.5,...b,0,.72,.5);}
 const p=(a,u,z)=>[(inner+t*u)*Math.cos(a),(rise+t*(u-.52))*Math.sin(a),z*dep];
 // Each voussoir has a recessed bed joint, a bevel at the arris and a raised outer lip.
 // Sweep the section, not a full mesh wireframe: the pen follows the intrados and the outer moulding.
 const profile=[[0,-.76],[0,.76],[.045,.92],[.12,.92],[.155,.80],[.21,.83],[.24,.98],
   [.60,.98],[.65,1.08],[.71,1.10],[.77,.99],[.83,1.0],[.86,1.14],[.95,1.14],[1,1.0],[1,-1.0],
   [.95,-1.14],[.86,-1.14],[.83,-1],[.77,-.99],[.71,-1.10],[.65,-1.08],[.60,-.98],[.24,-.98],[.21,-.83],[.155,-.80],[.12,-.92],[.045,-.92]];
 const n=style==='rib'?21:Math.max(11,Math.min(23,2*Math.floor(width*.94)+1)),rng=seeded(796);
 const P=(a,u,z,key)=>p(a,key?u*1.12-.045:u,z*(key?1.12:1));
 for(let i=0;i<n;i++){
   const key=i===(n>>1)&&style!=='rib',val=.42+.25*rng(), step=PI/n, gap=.009*step;
   const start=i*step+(i?gap:0),end=(i+1)*step-(i<n-1?gap:0);
   for(let j=0;j<profile.length;j++){
     const [u,z]=profile[j],[v,w]=profile[(j+1)%profile.length];
     for(let l=0;l<3;l++){const a=mix(start,end,l/3),b=mix(start,end,(l+1)/3);
       Q(P(a,v,w,key),P(b,v,w,key),P(b,u,z,key),P(a,u,z,key),val);
       if([0,6,13,16,23].includes(j))line(P(a,u,z,key),P(b,u,z,key));}
   }
   // Bed faces close the very narrow joints at either end.
   for(const a of [start,end])for(let j=0;j<profile.length;j++){const A=profile[j],B=profile[(j+1)%profile.length],C=P(a,.48,0,key);
     const tri=a===start?[P(a,...B,key),P(a,...A,key),C]:[P(a,...A,key),P(a,...B,key),C];face(g,...tri,1,white,val*.86);}
 }
 if(style==='bay'){
   // Masonry spandrels fill the two shoulders; the cornice rests on them along the whole bay.
   const xEdge=half,low=x=>{const c=clamp(Math.abs(x)/(inner+t));return (rise+t*.48)*Math.sqrt(1-c*c);};
   for(const s of [-1,1])for(let j=0;j<28;j++){const x=-xEdge+2*xEdge*j/28,X=-xEdge+2*xEdge*(j+1)/28,z=s*dep*.70;
     const A=[x,low(x),z],B=[X,low(X),z],C=[X,top,z],D=[x,top,z];if(s>0)Q(A,B,C,D);else Q(D,C,B,A);}
   const bands=[[0,.70],[.10,.88],[.21,.88],[.27,.99],[.36,1.09],[.49,1.09],[.52,.96]];
   for(let j=0;j<bands.length-1;j++)for(const s of [-1,1]){const [y,z]=bands[j],[Y,Z]=bands[j+1],A=[-half,top+y,dep*z*s],B=[half,top+y,dep*z*s],C=[half,top+Y,dep*Z*s],D=[-half,top+Y,dep*Z*s];if(s>0)Q(A,B,C,D);else Q(D,C,B,A);if(j===4)line(A,B);}
   for(const side of [-1,1]){const x=side*half;
     const cap=(y,z,Y,Z)=>{const A=[x,y,-z],B=[x,y,z],C=[x,Y,Z],D=[x,Y,-Z];if(side>0)Q(D,C,B,A);else Q(A,B,C,D);};
     cap(low(x),dep*.70,top,dep*.70);for(let i=1;i<bands.length;i++){const [y,z]=bands[i-1],[Y,Z]=bands[i];cap(top+y,dep*z,top+Y,dep*Z);}}
   Q([-half,top+.52,dep*.96],[half,top+.52,dep*.96],[half,top+.52,-dep*.96],[-half,top+.52,-dep*.96]);
 }
 return g;
}
