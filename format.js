// Accepted show data: named sets, cast lists and time cues. All growth functions stay in the engine.
const builtins=['palace','garden','winter'];let installed=[];
function readShow(raw,duration){
 const fail=msg=>{throw Error('演出谱：'+msg);},plain=o=>o&&typeof o==='object'&&!Array.isArray(o),num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,
   key=x=>typeof x==='string'&&/^[a-z][a-zA-Z0-9_]{0,28}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x),
   color=x=>Array.isArray(x)&&x.length===3&&x.every(v=>num(v,0,1.2)),
   numeric=(obj,k,a,b)=>{if(k in obj&&!num(obj[k],a,b))fail(k+' 超出范围');};
 if(!plain(raw)||!num(raw.duration,.05,86400)||Math.abs(raw.duration-duration)>.21)fail('时长必须与当前录音相符');
 const stages=raw.stages||{};if(!plain(stages)||Object.keys(stages).length>8)fail('场地最多 8 个');
 function shape(v){if(!plain(v))fail('shape 不是对象');for(const [k,val] of Object.entries(v)){
   const range={height:[2,24],stems:[1,6],radius:[.12,1.5],bend:[0,1.6],spread:[1,9],tiers:[2,12],arms:[1,5],clear:[.10,.78],tip:[.04,1],rise:[-.05,.85],twigs:[2,6],shoots:[2,5],blades:[2,4],roots:[0,1],leafSize:[.12,1],evergreen:[0,1]};
   if(k==='leaf'){if(!['oval','needle','palmate'].includes(val))fail('未知的叶形');}else if(k==='bark'||k==='foliage'){if(!color(val))fail('叶色或树皮颜色无效');}
   else if(!Object.hasOwn(range,k)||!num(val,...range[k])||(['stems','tiers','arms','twigs','shoots','blades','evergreen'].includes(k)&&!Number.isInteger(val)))fail('未知或超限的树参数 '+k);
 }}
 function patch(o){if(!plain(o))fail('物件配方不是对象');if(o.species&&!Object.hasOwn(treeRecipes,o.species))fail('未知树种');
   if(o.material&&!Object.hasOwn(surfaceRecipes,o.material))fail('未知石材');if(o.shape)shape(o.shape);numeric(o,'seed',0,4294967295);numeric(o,'treeVeil',0,1);
   if(o.shape){const s={...treeRecipes[o.species||'banyan'],...o.shape};if(s.stems*s.tiers*s.arms*s.twigs*s.shoots*s.blades>4800)fail('这株树的分枝与叶片密度过高');}}
 for(const [id,d] of Object.entries(stages)){
   if(!key(id)||builtins.includes(id)||!plain(d)||!plain(d.floor)||!Array.isArray(d.items)||d.items.length>70)fail('无效的场地或物件数量');const f=d.floor;
   if(!['isle','ridge'].includes(f.kind)||!num(f.rx,6,46)||!num(f.rz,6,50)||!Array.isArray(f.c)||f.c.length!==2||!num(f.c[0],-12,12)||!num(f.c[1],-23,0))fail('地面应是有效的岛庭或高地');
   if(!Object.hasOwn(surfaceRecipes,d.material)||!Array.isArray(d.sky)||d.sky.length!==2||!d.sky.every(color)||!color(d.light)||!num(d.fog,0,.09))fail('无效的材质、天空色、光照或雾');
   const slots=new Set();for(const o of d.items){if(!plain(o)||!['column','arch','tree'].includes(o.type)||!num(o.x,-58,58)||!num(o.z,-74,50))fail('无效的物件或坐标');patch(o);
     if(o.slot){if(!key(o.slot)||slots.has(o.slot))fail('同一场地内物件名必须唯一');slots.add(o.slot);}
     numeric(o,'yaw',-12,12);numeric(o,'elevation',0,18);numeric(o,'scale',.15,3);
     if(o.type==='tree'&&!Object.hasOwn(treeRecipes,o.species))fail('树需要物种配方');
     if(o.type==='column'&&(!num(o.height,.6,17)||!num(o.radius,.14,2)))fail('柱子需要高度和半径');numeric(o,'breakAt',.12,1);
     if(o.type==='arch'&&(!num(o.width,1,17)||!num(o.rise,.5,9)))fail('券拱需要跨度和拱高');
   }
 }
 if(!Array.isArray(raw.events)||!raw.events.length||raw.events.length>100)fail('需要 1 至 100 个提示点');
 raw.events.forEach((e,i)=>{if(!plain(e)||!Object.hasOwn(looks,e.look)||!num(e.at,0,duration-.01)||(i?e.at<=raw.events[i-1].at:e.at!==0))fail('提示点必须从 0 秒起按时间排序');
 if(e.stage&&!builtins.includes(e.stage)&&!Object.hasOwn(stages,e.stage))fail('提示点没有对应场地');numeric(e,'blend',0,Math.min(12,(raw.events[i+1]?.at??duration)-e.at));
 for(const k of ['autumn','drop','snow','wind','treeVeil'])numeric(e,k,0,1);
 if(e.objects){if(!plain(e.objects)||Object.keys(e.objects).length>70)fail('物件参数无效');for(const [id,p] of Object.entries(e.objects)){if(!key(id))fail('无效的物件名');patch(p);}}});
 return {title:String(raw.title||'演出谱').slice(0,120),duration:raw.duration,stages,events:raw.events.map(e=>({...e,blend:e.blend??0}))};
}
function installStages(stages={}){for(const id of installed)delete sets[id];installed=Object.keys(stages);Object.assign(sets,stages);}
