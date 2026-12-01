// Stage recipes own the walk surface, light and casting. The stage clock owns the season.
const sets={
 palace:{name:'冬宫 · 月廊',material:'marble',floor:{kind:'nave',rects:[[0,-10,8.4,36],[0,-42,14,4]],discs:[[0,-43,12.5]]},sky:[[.32,.39,.49],[.051,.077,.135]],light:[.81,.86,1.],fog:.011},
 garden:{name:'天空古城 · 根庭',material:'aged',floor:{kind:'isle',rx:37,rz:34,c:[0,-10]},sky:[[.69,.80,.76],[.19,.46,.66]],light:[1,.87,.64],fog:.009},
 winter:{name:'高地 · 雪杉',material:'aged',floor:{kind:'ridge',rx:25,rz:48,c:[2,-12]},sky:[[.76,.814,.86],[.28,.424,.567]],light:[.90,.97,1.],fog:.015}
};
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
function field(f,x,z){if(f.kind==='plate')return -100; if(f.kind==='nave'){let d=1e4;for(const [X,Z,w,h] of f.rects){const a=Math.abs(x-X)-w,b=Math.abs(z-Z)-h;d=Math.min(d,Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0));}for(const [X,Z,r] of f.discs)d=Math.min(d,Math.hypot(x-X,z-Z)-r);return d;}
 const dx=x-f.c[0],dz=z-f.c[1],a=Math.atan2(dz/f.rz,dx/f.rx),radius=1+.054*Math.cos(3*a+.6)+.038*Math.sin(5*a-.9)+.025*Math.cos(8*a);
 return (Math.hypot(dx/f.rx,dz/f.rz)-radius)*Math.min(f.rx,f.rz);}
function ground(f,x,z){if(f.kind==='nave'||f.kind==='plate')return 0;
 const e=smooth(0,7,-field(f,x,z));
 return e*(f.kind==='isle'?.60*Math.sin(x*.135)*Math.cos(z*.105)+.40*Math.sin(z*.173+.7)+.36:
  1.03*Math.sin(z*.127)*Math.cos(x*.076)+.46*Math.sin(x*.23+z*.08)+.70);}
function landMesh(f){
 if(f.kind==='plate'){const g=mesh();quad(g,[-170,0,170],[170,0,170],[170,0,-170],[-170,0,-170],6,[1,1,1]);return g;}
 const g=mesh(),rows=[],step=f.kind==='nave'?1.05:1.56,reach=65,start=-77,nx=Math.ceil(2*reach/step),nz=Math.ceil(131/step);
 const point=(x,z)=>({x,z,d:field(f,x,z)}),pos=q=>[q.x,ground(f,q.x,q.z),q.z];
 function clip(tr){let inside=[],edges=[];for(let i=0;i<3;i++){const a=tr[i],b=tr[(i+1)%3];if(a.d<=0)inside.push(a);if((a.d<=0)!==(b.d<=0)){const t=a.d/(a.d-b.d),p=point(mix(a.x,b.x,t),mix(a.z,b.z,t));inside.push(p);edges.push(p);}}
   if(inside.length<3)return;const ids=inside.map(p=>{const x=p.x,z=p.z,n=norm([ground(f,x-.18,z)-ground(f,x+.18,z),.36,ground(f,x,z-.18)-ground(f,x,z+.18)]);return vert(g,pos(p),n,f.kind==='nave'?0:2,[.27,.37,.165]);});
   for(let j=1;j+1<ids.length;j++)g.i.push(ids[0],ids[j],ids[j+1]);
   if(edges.length===2){const a=pos(edges[0]),b=pos(edges[1]),lower=p=>[p[0]*.93,-2.9+1.1*Math.sin(p[0]*.29+p[2]*.33),p[2]*.93],bottom=p=>[p[0]*.70,-6.2+.9*Math.sin(p[0]*.21-p[2]*.15),p[2]*.73];quad(g,a,b,lower(b),lower(a),5,[.39,.32,.237]);quad(g,lower(a),lower(b),bottom(b),bottom(a),5,[.30,.275,.24]);}}
 for(let j=0;j<=nz;j++){const row=[];for(let i=0;i<=nx;i++)row.push(point(-reach+i*step,start+j*step));if(j)for(let i=1;i<=nx;i++){const a=rows[i-1],b=rows[i],c=row[i],d=row[i-1];clip([a,d,b]);clip([b,d,c]);}rows.splice(0,rows.length,...row);}
 return g;
}
function layout(name){
 const f=sets[name].floor,items=[],block=[],cst=(type,x,z,options={})=>{const y=ground(f,x,z);items.push({type,x,z,y,...options});};
 function column(x,z,height,radius=.54,breakAt=1){cst('column',x,z,{height,radius,breakAt});block.push([x,z,radius*1.13]);}
 function arch(x,z,w,y,r,yaw=0,style='open',bearing=.62){cst('arch',x,z,{width:w,rise:r,y,yaw,style,bearing});}
 function tree(x,z,species,scale=1,angle=0,variant=0){cst('tree',x,z,{species,scale,yaw:angle,variant});block.push([x,z,treeRecipes[species].radius*scale*1.13]);}
 if(sets[name].items){for(const item of sets[name].items){const o={...item,y:ground(f,item.x,item.z)+(item.elevation||0)};items.push(o);
   if(o.type==='tree'||o.type==='column')block.push([o.x,o.z,(o.type==='tree'?treeRecipes[o.species].radius*(o.scale||1):o.radius)*1.13]);}return {items,block,f};}
 if(name==='palace'){
   // The nave uses the original 11 / .62 column, at Axis's original spacing.
   for(let j=0;j<7;j++){const z=9-8*j;for(const x of [-6.5,6.5])column(x,z,11,.62);
     if(j<6)for(const x of [-6.5,6.5])arch(x,z-4,8,11,3.55,PI/2,'bay');
     arch(0,z,13,11+3.55+.62*1.44+.22+.52,6.18,0,'rib');}
   for(let i=0;i<13;i++){const a=i*TAU/13;if(Math.cos(a)>.65)continue;
     column(Math.sin(a)*10.1,-43+Math.cos(a)*10.1,13,.74);}
 }else if(name==='garden'){
   // Two broken arcs along the lawn; open space to either side of the former nave.
   for(const [cx,cz,r,a0,n] of [[-1,-13,11,.25,7],[10,6,7.6,2.62,5]]){
     const da=.40,head=ground(f,cx,cz)+(n===7?6.8:5.6),radius=n===7?.47:.39;for(let i=0;i<n;i++){const a=a0+i*da,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,br=i===n-1?.54:1;column(x,z,head-ground(f,x,z),radius,br);
       if(i<n-2){const X=cx+Math.cos(a+da)*r,Z=cz+Math.sin(a+da)*r;arch((x+X)/2,(z+Z)/2,Math.hypot(X-x,Z-z),head,n===7?2.28:1.58,Math.atan2(-(Z-z),X-x),'open',radius);}}}
   for(const [x,z,t,s,a] of [[-9,-5,'banyan',1.36,1.7],[12,-16,'banyan',1.54,2.2],[4,-33,'banyan',1.20,4],[-19,-21,'maple',1.1,.84],[-4.8,6,'maple',.93,3.3],[15,3,'maple',1.17,.8],[23,-8,'maple',.85,4.2],[-6,-25,'fir',1.45,0],[-27,-12,'fir',1.36,1.5],[23,-26,'fir',1.64,.2],[2,-38,'fir',1.68,2.3]])tree(x,z,t,s,a);
 }else{
   const pos=[[-6,2,1.27],[11,-6,1.13],[-13,-9,1.37],[.5,-17,1.25],[17,-23,1.55],[-13,-27,1.42],[-1,-36,1.63],[8,-44,1.42],[-8,-47,1.39],[18,8,1.31],[-17,9,.96],[-7,22,1.5],[12,18,1.41]];
   pos.forEach(([x,z,s],i)=>{tree(x,z,'fir',s,i*2.399);if([1,5,9,12].includes(i))items[items.length-1].veilAffinity=0;});column(3,-7,5.5,.62,.53);column(7,-11,6,.67,.78);column(-3,-22,5,.55,.41);
 }
 const featured=items.find(o=>o.type==='tree');if(featured)featured.slot='soloTree';
 const pillar=items.find(o=>o.type==='column'&&(name!=='palace'||o.x>0));if(pillar)pillar.slot='soloColumn';
 return {items,block,f};
}
function canStand(sc,x,z){return field(sc.f,x,z)<-.29&&sc.block.every(([cx,cz,r])=>Math.hypot(cx-x,cz-z)>r+.19);}
function safeSpot(sc,x,z){
 if(canStand(sc,x,z))return [x,z];
 for(let radius=.65;radius<130;radius+=.75){const n=Math.ceil(radius*5+8);for(let j=0;j<n;j++){const a=TAU*j/n,X=x+radius*Math.cos(a),Z=z+radius*Math.sin(a);if(canStand(sc,X,Z))return[X,Z];}}
 return [0,14];
}
