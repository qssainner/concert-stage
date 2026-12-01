// Common mesh, curved branch sweeps and palettes. Each tree habit owns its scaffold.
const PI=Math.PI,TAU=2*PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,
 plus=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),sub=(a,b)=>plus(a,b,-1),mul=(a,k)=>a.map(x=>x*k),
 norm=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),
 between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),rad=(a,r,y=0)=>[Math.cos(a)*r,y,Math.sin(a)*r],up=[0,1,0];
function seeded(s){return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);}
function at(P,t){const f=clamp(t)*(P.length-1),i=Math.min(P.length-2,Math.floor(f)),u=f-i,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];
 return b.map((v,k)=>v+.5*u*(c[k]-a[k]+u*(2*a[k]-5*v+4*c[k]-d[k]+u*(3*v-3*c[k]+d[k]-a[k]))));}
const treeRecipes={
 banyan:{habit:'banyan',name:'古榕',height:10,stems:5,radius:.61,bend:.54,spread:6.8,tiers:4,arms:2,clear:.38,tip:.64,rise:.20,twigs:5,shoots:4,blades:3,roots:.71,leaf:'oval',leafSize:.32,evergreen:1,bark:[.385,.335,.25],foliage:[.23,.35,.13]},
 fir:{habit:'fir',name:'杉木',height:14,stems:1,radius:.56,bend:.055,spread:4.6,tiers:12,arms:5,clear:.16,tip:.065,rise:.035,twigs:4,shoots:4,blades:2,roots:0,leaf:'needle',leafSize:.49,evergreen:1,bark:[.345,.223,.148],foliage:[.125,.256,.161]},
 maple:{habit:'maple',name:'枫树',height:9.2,stems:2,radius:.43,bend:.55,spread:4.7,tiers:5,arms:3,clear:.30,tip:.59,rise:.43,twigs:5,shoots:4,blades:2,roots:0,leaf:'palmate',leafSize:.34,evergreen:0,bark:[.37,.316,.262],foliage:[.285,.415,.165]}
};
const surfaceRecipes={
 marble:{base:[.79,.81,.83],joints:.15,moss:0,vein:.68,wear:.06},
 aged:{base:[.59,.52,.395],joints:.88,moss:.86,vein:.015,wear:.82}
};
function mesh(){return {v:[],i:[],verts:0};}
function vert(g,p,n,kind,col,code=.5,leaf=0){g.v.push(...p,...n,...col,kind,code,leaf);return g.verts++;}
function face(g,a,b,c,k,col,code=.5){const n=norm(cross(sub(b,a),sub(c,a)));g.i.push(vert(g,a,n,k,col,code),vert(g,b,n,k,col,code),vert(g,c,n,k,col,code));}
function quad(g,a,b,c,d,k,col){face(g,a,b,c,k,col);face(g,a,c,d,k,col);}
function sweep(g,P,R,n,steps,k,col,flute=0){
 let ax;const base=g.verts;
 for(let j=0;j<=steps;j++){const t=j/steps,p=at(P,t),dir=norm(sub(at(P,t+.0004),at(P,t-.0004)));
  ax=ax?norm(plus(ax,dir,-dot(ax,dir))):norm(cross(dir,Math.abs(dir[1])>.85?[1,0,0]:up));const b=norm(cross(dir,ax));
  const q=t*(R.length-1),ix=Math.min(R.length-2,Math.floor(q)),rr=mix(R[ix],R[ix+1],q-ix);
  for(let i=0;i<n;i++){const a=TAU*i/n,nn=plus(mul(ax,Math.cos(a)),b,Math.sin(a));
   const rib=Math.cos(a*5+t*.7)*.65+Math.cos(a*3-t)*.35;
   const ix=vert(g,plus(p,nn,rr*(1+flute*rib)),nn,k,col,.50+.21*rib);
   if(j){const v=base+j*n+(i+1)%n;g.i.push(ix-n,ix,v,ix-n,v,v-n);}}
 }}
