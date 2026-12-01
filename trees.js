// As in the banyan study: draw the weight-bearing silhouette first, then put leaf sprays
// at the tips. A leaf is a small folded surface, with one ID and one attachment height.
function makeTree(s,seed=7,lod=false,field='',editable=false){
 let rnd=seeded(seed);
 const g=mesh(),r=(a,b)=>mix(a,b,rnd()),H=s.height,S=s.spread,B=s.bend,R=s.radius;
 const rpos=(p,a,x,y)=>plus(p,rad(a,x,y)),wood=s.bark,leaf=s.foliage;
 // The original specimen occupies ranks 1–100. Extra twigs have their own random
 // stream: neither adding them nor thinning the catalogue changes an old attachment.
 const edit=editable?(g.edit={runs:[],first:Infinity,top:H*(s.habit==='fir'?1:s.habit==='banyan'?.66:.62),core:R*2.1}):null;
 let twigNo=0,twigRank=0,lastTwig=-1,lastLeaf=-1;
 const bits=n=>{n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);return (n^(n>>>15))>>>0;};
 function rank(leaf){if(!edit||(lastTwig===twigRank&&lastLeaf===leaf))return;
   edit.runs.push(g.verts,g.strokes.length/10,twigRank,leaf);lastTwig=twigRank;lastLeaf=leaf;}
 function twig(draw){
   if(!edit){draw(false);return;}
   const id=bits(seed+(++twigNo)*131),previous=rnd;
   twigRank=1+id%100;draw(false);
   if(bits(id+17)%2===0){twigRank=101+bits(id+29)%50;rnd=seeded(bits(id+53));draw(true);rnd=previous;}
   twigRank=0;
 }
 // The pen follows selected surface meridians and leaf veins. It never outlines mesh triangles.
 // Sample by the branch path / leaf ID, not by tessellation or an extra call to the growth RNG.
 g.strokes=[];const mark=(a,b,w,kind,dice=0,base=0)=>g.strokes.push(...a,...b,w,kind,dice,base);
 function limb(P,rs,n=8,steps=8,flute=.06){
   if(lod&&rs[0]<.023)return;
   if(field==='distant'&&rs[0]<.09)return;
   rank(0);
   const sides=field==='distant'?Math.max(3,Math.ceil(n*.40)):lod?Math.max(4,Math.round(n*.72)):n,rows=field==='distant'?Math.max(2,Math.round(steps*.37)):lod?Math.max(2,Math.round(steps*.66)):steps,first=g.verts;
   sweep(g,P,rs,sides,rows,3,wood,flute);
   if(field)return;
   const [x,y,z]=P[P.length-1],f=Math.sin(x*31.71+y*19.27+z*73.1)*4375.13,salt=f-Math.floor(f),w=Math.max(...rs);
   const rails=w>.47?5:w>.17?3:w>.15?2:w>.070?1:w>.034?(salt<.76?1:0):(salt<(lod?.12:.20)?1:0);
   for(let k=0;k<rails;k++){
     const side=Math.floor(sides*(k+salt*.76)/rails)%sides;
     const point=j=>w<.16?at(P,j/rows):g.v.slice(12*(first+j*sides+side),12*(first+j*sides+side)+3);
     let prev=point(0);for(let j=1;j<=rows;j++){const next=point(j);
       mark(prev,next,(w>.17?.92:w>.055?.62:.30)*(.66+.29*salt)*(1-.24*j/rows),3,salt);prev=next;}
   }
 }
 function roots(p,w,count){
   for(let j=0;j<count;j++){const a=TAU*j/count+r(-.21,.21),l=w*r(1.9,3.7);
    limb([rpos(p,a+.13,l,-.048),rpos(p,a+.10,l*.65,.09),rpos(p,a,l*.39,w*.63),rpos(p,a-.10,w*.57,w*2.15)],
      [.017,w*.21,w*.34,w*.08],8,7,.10);}
 }
 function blade(p,a,length,shade,dice,roll){
   if(!edit){drawBlade(p,a,length,shade,dice,roll);return;}
   const id=bits(Math.floor(dice*4294967296)^seed);
   rank(1+id%100);drawBlade(p,a,length,shade,dice,roll);
   if(bits(id+31)%2===0){rank(101+bits(id+11)%50);
     drawBlade(p,a+1.1+(id%41)*.016,length*.86,shade*.96,bits(id+43)/4294967296,roll*.85);}
 }
 function drawBlade(p,a,length,shade,dice,roll){
   if(field){
     // A scene tree is several storeys tall. Fold a spray of small blades across
     // this attachment instead of scaling a single leaf up to the size of a person.
     const far=field==='distant',fir=s.leaf==='needle',keep=far?(fir?.12:.16):(fir?.46:.60);
     if(dice>=keep)return;
     const len=length*(far?(fir?2.16:3.02):(fir?1.32:1.97)),dir=rad(a,len,Math.max(.07-p[1],len*(roll-.56)*.83));
     const side=rad(a+PI/2,len*(fir?.44:.58),len*(roll-.5)*.35),n=norm(cross(side,dir));
     const nn=n[1]<0?mul(n,-1):n,col=leaf.map(v=>v*shade),row=fir?2:s.leaf==='palmate'?1:0,tile=Math.min(3,Math.floor(dice/keep*4));
     const V=(x,t,h)=>{const pt=plus(plus(plus(p,dir,t),side,x),up,h*len),no=norm(plus(nn,rad(a+PI/2,x*.41,t*.12)));
       return vert(g,pt,no,4,col,(tile+.018+.964*(x*.5+.5))*.25,(row+.018+.964*t)*.25);};
     const o=V(0,0,0),a0=V(-1,.40,-.10),b0=V(1,.40,-.08),mid=V(0,.47,.12),l=V(-.77,.87,-.12),r=V(.77,.87,-.09),tip=V(0,1,-.09);
     g.i.push(o,a0,mid,o,mid,b0,a0,l,mid,mid,l,tip,mid,tip,r,mid,r,b0);return;
   }
   if(lod&&dice>(s.leaf==='needle'?.47:.36))return;
   const len=length*(lod?1.48:1),dir=rad(a,len,Math.max(.09-p[1],len*(roll-.57)*.79)),side=rad(a+PI/2,len*(s.leaf==='palmate'?.54:.30),len*(dice-.48)*.51);
   const n=norm(cross(side,dir)),nn=n[1]<0?mul(n,-1):n,col=leaf.map((v,j)=>v*(shade+(j===0?.06:0)*dice)),base=p[1];
   const V=(x,t,f,no=nn)=>vert(g,plus(plus(plus(p,dir,t),side,x),up,f*len),no,4,col,dice,base);
   if(dice<(s.leaf==='needle'?.051:.082)){
     const P=(t,x,f)=>plus(plus(plus(p,dir,t),side,x),up,len*f),m=P(.49,.10,.07),tip=P(.98,0,-.04);
     mark(p,m,.27,4,dice,base);mark(m,tip,.24,4,dice,base);
     if(!lod&&s.leaf!=='needle'&&dice<.025){const e=P(.51,.78,.0);mark(p,e,.20,4,dice,base);mark(e,tip,.18,4,dice,base);}
   }
   if(s.leaf==='needle'){
     // Each toothed spray has a narrow rachis. Close needles are tapered pairs;
     // in the distance the notched silhouette of the whole spray replaces them.
     if(lod){let mid=V(0,0,.02);for(let j=0;j<3;j++){const t=j/3,T=(j+1)/3,w=.78*(1-t*.80),next=V(0,T,.03);
       g.i.push(mid,V(-w,T+.02,-.06*w),next,mid,next,V(w,T+.02,-.06*w));mid=next;}return;}
     const tail=V(0,0,.017),tip=V(0,1.04,-.01),a1=V(-.074,.46,.04),a2=V(.074,.46,.04);
     g.i.push(tail,a1,tip,tail,tip,a2);
     for(let j=0;j<6;j++){const t=.025+j*.147,w=(1-.77*t)*(.86+.12*Math.sin(j*2.7+dice*4));
       for(const sg of [-1,1]){const q=t+(sg<0?.031:0),root=V(0,q,.046),heel=V(sg*w*.32,q+.116,.031),end=V(sg*w,q+.197,-.08*w);
         g.i.push(root,heel,end);}}
     return;
   }
   if(lod){const mid=V(0,.40,.08),lo=V(-.86,.42,0),hi=V(.86,.46,0),tip=V(0,1.05,-.06),o=V(0,0,0);
    g.i.push(o,lo,mid,o,mid,hi,lo,tip,mid,mid,tip,hi);return;}
   const outline=s.leaf==='palmate'?
     [[0,0],[-.45,.20],[-.32,.30],[-.93,.37],[-.46,.46],[-.68,.78],[-.27,.63],[0,1.08],[.25,.65],[.66,.80],[.43,.46],[.93,.39],[.33,.29],[.46,.19]]:
     [[0,0],[-.67,.23],[-.94,.48],[-.64,.73],[0,1.03],[.59,.75],[.94,.46],[.65,.22]];
   const mid=V(0,.44,.13),ring=outline.map(([x,t])=>V(x,t,-.10*t*t+.035*Math.abs(x),norm(plus(nn,rad(a+PI/2,.24*x)))));
   for(let j=0;j<ring.length;j++)g.i.push(mid,ring[j],ring[(j+1)%ring.length]);
 }
 function spray(p,a,len,shade,slope=.12){
   twig(extra=>sprayShape(p,extra?a+r(.42,.86):a,extra?len*r(.68,.91):len,shade,slope));
 }
 function sprayShape(p,a,len,shade,slope){
   const kink=r(-.4,.4),q=[p,rpos(p,a,len*.46,len*(slope+.14)),rpos(p,a+kink,len,len*slope)];
   limb(q,[.019,.012,.003],4,3,0);
   const steps=s.shoots+s.blades-1;for(let j=0;j<steps;j++){
     const pos=at(q,.075+.89*j/(steps-1)),b=a+kink*j/steps+(j%2?1:-1)*r(.55,1.22),sz=s.leafSize*r(.78,1.21)*(1.10-.23*j/steps);
     blade(pos,b,sz,shade*r(.85,1.17),rnd(),rnd());}

 }
 function plume(p,a,len,lift,shade,fan=1){
   const turn=r(-.42,.42)*fan,pts=[p,rpos(p,a,len*.39,lift*.69+len*.09),rpos(p,a+turn*.68,len*.76,lift+.06*len),rpos(p,a+turn,len,lift-.11*len)];
   limb(pts,[.061,.040,.018,.005],6,6);
   for(let j=0;j<s.twigs;j++){const t=.18+.76*j/(s.twigs-1);
     for(const sg of [-1,1]){const b=a+turn*t+sg*r(.49,1.25),sl=len*r(.32,.64)*(1-.40*t);
       spray(at(pts,clamp(t+r(-.028,.028))),b,sl,shade,r(-.24,.20));}}
 }
 // Multiple scaffolds emerge at staggered heights; horizontal boughs and pendant roots
 // belong to the fig, the maple instead divides into rising forks with layers of open sky.
 function broad(banyan){
   const off=r(0,TAU),crown=s.clear*H,stemTop=H*(banyan?.66:.62),elbow=B*(banyan?1.1:1.65),w=R*(banyan?1.34:1.14);
   const trunk=[[0,-.10,0],rad(off,w*.10+elbow*.17,H*.14),rad(off-.34,elbow*.85,crown*.79),rad(off+.11,elbow*1.33,crown+(stemTop-crown)*.42),rad(off+.67,elbow*1.61,stemTop)];
   limb(trunk,[w*1.39,w*1.08,w*.84,w*.60,w*.24],22,16,banyan?.19:.09);roots(trunk[0],w,banyan?11:7);
   const count=Math.min(18,s.tiers+s.stems+s.arms-1);
   for(let j=0;j<count;j++){
     const u=j/(count-1),a=off+j*2.39996+r(-.36,.36),b=r(-.42,.42)*(.48+B),t=mix(.52,.98,u),lo=at(trunk,t);
     const length=S*mix(1,s.tip*.63,u*u)*r(.69,1.06),lift=Math.max(.35,H*(banyan?.12:.16)+H*.17*u+length*(s.rise-.2)*.51)*r(.80,1.17);
     const start=j===count-1?at(trunk,.93):lo;
     if(edit)edit.first=Math.min(edit.first,start[1]);
     const arm=[start,rpos(start,a-.27,length*.17,lift*.48),rpos(start,a+b*.53,length*.49,lift*(banyan?.52:.82)),rpos(start,a+b+.13,length*.74,lift*1.02),rpos(start,a+b,length,lift*.96)];
     const rw=w*(.59-.22*u);limb(arm,[rw,rw*.77,rw*.48,rw*.21,.039],12,12,.09);
     if(j<Math.max(0,s.stems-1)){
       const f=rad(a-.36,w*r(.39,.93),-.06);
       limb([f,rpos(f,a,w*.31,lo[1]*.34),rpos(lo,a-.21,w*.57,-.32),at(arm,.26)],[w*.51,w*.44,w*.32,rw*.27],11,10,.13);}
     if(s.roots>0)for(let q=0;q<Math.ceil(s.roots*5);q++){
       const f=r(.25,.87),pos=at(arm,f),grounded=q===0&&rnd()<s.roots*.92,target=pos.slice(),v=grounded?r(.085,.15):r(.013,.040);
       target[0]+=r(-.35,.35);target[2]+=r(-.34,.34);target[1]=grounded?-.06:pos[1]*r(.13,.76);
       limb([pos,rpos(between(pos,target,.31),a+.3,r(.06,.22),0),rpos(between(pos,target,.72),a-.7,r(.04,.21),0),target],[v,v*.73,v*.69,grounded?v*1.31:.002],grounded?8:5,7,.09);}
     const shade=r(.82,1.14);
     for(let k=0;k<s.arms+3;k++){
       const v=.23+.71*k/(s.arms+2),p=at(arm,clamp(v+r(-.05,.05))),dir=a+b*v+(k%2?1:-1)*r(.49,1.20),ln=S*r(.24,.44)*(1-.14*v),h=H*r(.08,.16)*(banyan?.64:1);
       const fork=[p,rpos(p,dir-.14,ln*.36,h*.53),rpos(p,dir+.05,ln*.73,h*.99),rpos(p,dir+.14,ln,h)];
       limb(fork,[rw*.42,rw*.29,.059,.021],8,7);
       for(let l=0;l<3;l++){const z=.21+.75*l/2,da=dir+(l%2?1:-1)*r(.41,1.22);
         plume(at(fork,z),da,S*r(.18,.32),H*r(.035,.105),shade);}
     }
   }
 }
 function conifer(){
   const off=r(0,TAU),w=R*.86,tilt=B*2.1;
   for(let st=0;st<s.stems;st++){
    const h=H*(st?r(.63,.83):1),p=rad(off+2.4*st,st?w*1.35:0,-.06),tr=[p,rpos(p,off,tilt*.23,h*.28),rpos(p,off-.46,tilt*.95,h*.61),rpos(p,off+.31,tilt*.64,h)];
    limb(tr,[w*1.34,w*.85,w*.47,.009],16,15,.09);roots(p,w,6);
    // Mature long boughs alternate with short inner whorls. Their descending fans
    // overlap in elevation; the tip of each principal bough turns back toward the light.
    for(let j=0;j<s.tiers*2;j++){const inner=j%2,u=(j+r(.11,.62))/(s.tiers*2),t=mix(s.clear,.99,u),polar=off+j*2.39+r(-.40,.40),arms=inner?Math.max(2,s.arms-2):s.arms;
     for(let k=0;k<arms;k++){
      const a=polar+(k+r(-.15,.15))*TAU/arms,o=at(tr,clamp(t+r(-.024,.024))),
      L=S*mix(s.tip,1,Math.pow(1-u,.89))*r(.86,1.17)*(inner?.74:1),dip=Math.min(o[1]*.46,L*(.38-s.rise)*r(.72,1.32)),bend=r(-.25,.25);
      const arm=[o,rpos(o,a-.03,L*.32,-dip*.69),rpos(o,a+bend*.60,L*.70,-dip),rpos(o,a+bend,L,-dip*.68+L*.086)];
      if(edit&&st===0)edit.first=Math.min(edit.first,o[1]);
      limb(arm,[w*.26*(1-.66*u),w*.14*(1-.61*u),.025,.006],6,6);
      const shade=mix(.71,1.12,u)*r(.87,1.14);
      for(let j=0;j<s.twigs+1;j++){const v=.14+.82*j/s.twigs;
       for(const sg of [-1,1]){const b=a+bend*v+sg*r(.57,1.10),l=L*r(.31,.50)*(1-.57*v),
        from=at(arm,v),hang=Math.min(Math.max(.02,from[1]-.45)*.73,l*r(.41,.86)+H*.018*(1-u*.7));
        twig(extra=>{const angle=extra?b+sg*r(.40,.80):b,reach=extra?l*.78:l;
        const end=rpos(from,angle,reach,-hang),spr=[from,rpos(from,angle-.10*sg,reach*.47,-hang*.66),end];
        limb(spr,[.025,.012,.003],4,3);
        for(let c=0;c<s.shoots;c++){const z=.10+.84*c/(s.shoots-1);for(let d=0;d<s.blades;d++){
          const dir=angle+(d%2?1:-1)*r(.39,1.06),len=Math.min(s.leafSize*r(.89,1.27)+L*.061,H*(1.04-t)*.62+.09);
          blade(at(spr,z),dir,len,shade*r(.82,1.14),rnd(),r(-.85,-.12)+z*.34);}}});
       }}
     }}

   }
 }
 if(s.habit==='fir')conifer();else broad(s.habit==='banyan');return g;
}
