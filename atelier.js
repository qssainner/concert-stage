(()=>{
 const $=s=>document.querySelector(s),canvas=$('canvas'),floor={kind:'plate'},sky=[[.879,.866,.816],[.879,.866,.816]],light=[1,.935,.81];
 const column=(x)=>({type:'column',x,z:0,height:11,radius:.62}),arch=(x)=>({type:'arch',x,z:0,width:8,rise:3.55,elevation:11,style:'bay',bearing:.62}),
 tree=species=>[{type:'tree',species,x:0,z:0,slot:'soloTree',seed:1703}],sheet=[
 ['arcade','柱与拱','ARCADE','看拱脚是否坐实在方顶板上。内沿的阴影、外沿的薄亮边和连续的檐口，分别交代开口、厚度与跨度。',[column(-8),column(0),column(8),arch(-4),arch(4)],8.0,17.4,.25],
 ['column','Axis 原柱','COLUMN','原前廊的 11 米柱：先读方础与方顶，再看 20 道凹槽从下往上收细。两种石材用的是同一份几何。',[column(0)],5.65,11.5,.39],
 ['banyan','古榕','FICUS','先看横伸且承重的老枝，再看哪些气根触地成为支点。树冠之间留出能看见天空的空隙。',tree('banyan'),5.2,16.4,.52],
 ['maple','枫树','ACER','枝干向上分叉，外梢舒展。变色和落叶沿用同一株树，叶隙里应当能看见枝条如何承托树冠。',tree('maple'),4.8,12.8,.28],
 ['fir','杉木','CONIFER','主梢向上连续，轮生侧枝越往上越短。近看每层的枝端先下垂再抬起，雪只积在朝上的表面。',tree('fir'),6.3,16.0,.39]];
 for(const [id,,,,items] of sheet)sets[id]={floor,items,material:'marble',sky,light,fog:0};
 let renderer;try{renderer=makeRenderer(canvas,specimenEditing);}catch(e){$('#err').textContent=e.message;return;}
 let entry,opts,choice,yaw,pitch,scale,pointer=null,pending=false;
 const savedKey='axis.atelier.form.v1',memory={};let values,defaults,metrics,fields=[],stoneKey='';
 try{const prior=JSON.parse(localStorage.getItem(savedKey));if(prior&&typeof prior==='object')Object.assign(memory,prior);}catch{}
 const tenth=n=>Math.round(n*10)/10;
 function formControls(){
   const id=entry[0],isTree=!!modes[id]&&id!=='stone';
   metrics=isTree?renderer.scene(id).draws.find(o=>o.type==='tree').m.edit:null;
   const spec=metrics?[
     ['top','主干高度',tenth(metrics.top),tenth(metrics.top*.58),tenth(metrics.top*1.6),.1,'米'],
     ['first','第一主枝离地',tenth(metrics.first),.5,v=>tenth(v.top-.4),.1,'米'],
     ['spread','冠幅伸展',100,70,150,1,'%'],['twigs','细枝繁茂度',100,0,150,1,'%'],['leaves','叶片密度',100,0,150,1,'%']
   ]:[['height',id==='arcade'?'支柱高度':'设计柱高',11,4,17,.1,'米'],['radius','柱身底部半径',.62,.25,1.25,.01,'米'],
     ...(id==='arcade'?[['span','开间跨度',8,4.5,12,.1,'米'],['rise','拱顶起升',3.55,1.5,6,.05,'米']]:
       [['cut','截断柱身',false],['cutHeight','截断高度',6,.2,v=>tenth(v.height-.1),.1,'米']])];
   defaults=Object.fromEntries(spec.map(([k,,d])=>[k,d]));values={...defaults};
   const prior=memory[id]||{},group=$('#formFields');group.replaceChildren();fields=[];
   for(const [key,label,def,min,max,step,unit] of spec){
     const toggle=typeof def==='boolean',row=document.createElement('label'),name=document.createElement('span'),input=document.createElement('input'),out=document.createElement('output');
     name.textContent=label;row.className='formRow';input.id='form-'+key;input.type=toggle?'checkbox':'range';input.setAttribute('aria-label',label);
     if(!toggle){input.min=min;input.step=step;out.htmlFor=input.id;
       const hi=typeof max==='function'?max(values):max;
       if(Number.isFinite(prior[key]))values[key]=+clamp(min+Math.round((prior[key]-min)/step)*step,min,hi).toFixed(3);
     }else if(typeof prior[key]==='boolean')values[key]=prior[key];
     row.append(name);if(!toggle)row.append(out);row.append(input);group.append(row);fields.push({key,input,out,row,toggle,max,step,unit});
     input.oninput=()=>{values[key]=toggle?input.checked:+input.value;syncFields();draw();};
     input.onchange=save;
   }
   memory[id]=values;syncFields();
 }
 function syncFields(){for(const {key,input,out,row,toggle,max,step,unit} of fields){
   if(toggle){input.checked=values[key];continue;}
   const hi=typeof max==='function'?max(values):max;input.max=hi;values[key]=Math.min(hi,values[key]);input.value=values[key];
   const display=values[key].toFixed(step===1?0:step<.1?2:1)+(unit==='%'?'%':' 米');
   out.value=display;input.setAttribute('aria-valuetext',display);
   if(key==='cutHeight'){row.hidden=!values.cut;input.disabled=!values.cut;}
 }$('#formReset').disabled=Object.keys(defaults).every(k=>values[k]===defaults[k]);}
 function save(){try{localStorage.setItem(savedKey,JSON.stringify(memory));}catch{}}
 $('#formReset').onclick=()=>{Object.assign(values,defaults);syncFields();save();draw();};
 const narrow=matchMedia('(max-width:670px)');
 $('#formTools').open=!narrow.matches;narrow.addEventListener('change',e=>{$('#formTools').open=!e.matches;});
 function applyStone(id){const {height,radius,span,rise,cut,cutHeight}=values,key=[id,height,radius,span,rise,cut,cut&&cutHeight].join(':');
   if(stoneKey===key)return;stoneKey=key;renderer.resetCache();
   for(const [i,o] of sets[id].items.entries()){
     if(o.type==='column'){o.height=height;o.radius=radius;o.cutHeight=cut?cutHeight:null;if(id==='arcade')o.x=(i-1)*span;}
     else {o.width=span;o.x=(i-3.5)*span;o.elevation=height;o.rise=rise;o.bearing=radius;}
   }}
 const modes={stone:['大理石','风化苔石','原线稿','剪影'],banyan:['枝叶','霜蓝虚影','只看枝线','剪影'],maple:['夏叶','秋色','落叶','霜蓝虚影','只看枝线','剪影'],fir:['针叶','积雪','霜蓝虚影','只看枝线','剪影']};
 const cold=()=>choice==='霜蓝虚影'||choice==='只看枝线';
 for(const c of ['phase','glimmer'])$('#'+c).oninput=()=>draw();
 function redraw(){pending=false;const [id,,,,,originalTarget,distance]=entry;
   const form=metrics?{top:values.top===defaults.top?metrics.top:values.top,first:values.first===defaults.first?metrics.first:values.first,
     spread:values.spread/100,twigs:values.twigs,leaves:values.leaves}:null;
   if(!form)applyStone(id);
   const extra=Math.max(0,form?form.top-metrics.top:values.height-11+(id==='arcade'?values.rise-3.55:0));
   const target=originalTarget+extra*.47,aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),d=distance*scale*Math.max(1,1.30/aspect)*
    Math.max(1,1+extra/(originalTarget*2),id==='arcade'?values.span/8:1),
   ca=Math.cos(pitch),cam={x:Math.sin(yaw)*d*ca,z:Math.cos(yaw)*d*ca,eyeY:target+d*Math.sin(pitch),yaw:-yaw,pitch:-pitch},
   ref={set:id},cast={},stone=choice==='风化苔石';
   for(const o of sets[id].items)if(o.slot&&o.type!=='tree')cast[o.slot]={material:stone?'aged':'marble'};
   renderer.render({set:id,look:ref,previous:ref,cast,form,t:1,visibility:1,wind:0,autumn:choice==='秋色'||choice==='落叶'?1:0,
     drop:choice==='落叶'?.88:0,snow:choice==='积雪'||(cold()&&id==='fir')?.90:0,treeVeil:cold()?(choice==='只看枝线'?1:+$('#phase').value/100):0,inkOnly:choice==='只看枝线',glimmer:+$('#glimmer').value/100,dusk:cold()?1:0,study:choice==='剪影'?2:choice.includes('线稿')?3:1},cam,0);}
 function draw(){if(!pending){pending=true;requestAnimationFrame(redraw);}}
 function reset(){yaw=entry[7];pitch=.09;scale=1;$('#zoom').textContent='近看';draw();}
 function controls(){$('#veilTools').hidden=!cold();$('#phaseLabel').hidden=choice==='只看枝线';$('.frame').classList.toggle('twilight',cold());
 $('#text').textContent=cold()?'主枝留下霜蓝线迹，枝叶间仍能望见远山。把虚化从低推到高，可以看同一棵树从实体退到余光。':entry[3];const group=$('#opts');group.replaceChildren();for(const v of opts){const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-pressed',String(v===choice));b.onclick=()=>{choice=v;controls();draw();};group.append(b);}}
 function choose(e,veil=false){if(entry!==e){renderer.resetCache();stoneKey='';}entry=e;const [id,title,latin,desc,items]=e;items.forEach((o,i)=>{if(o.type!=='tree')o.slot='stone'+i;});
   opts=modes[id]||(id==='arcade'?['大理石','风化苔石','结构线稿','剪影']:modes.stone);choice=veil&&modes[id]&&id!=='stone'?'霜蓝虚影':opts[0];$('#latin').textContent=latin;$('#title').textContent=title;$('#text').textContent=desc;$('#fig').textContent='FIG. 0'+(sheet.indexOf(e)+1)+'　／　'+latin;
   for(const b of $('#shelf').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));formControls();controls();reset();}
 for(const e of sheet){const b=document.createElement('button');b.dataset.id=e[0];const n=document.createElement('span');n.className='no';n.textContent='0'+(sheet.indexOf(e)+1);b.append(n,e[1]);b.onclick=()=>{choose(e);history.replaceState(null,'','#'+e[0]);};$('#shelf').append(b);}
 $('#reset').onclick=reset;$('#zoom').onclick=()=>{scale=scale<.80?1:.57;$('#zoom').textContent=scale<.80?'全貌':'近看';draw();};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer=[e.clientX,e.clientY];};
 canvas.onpointermove=e=>{if(!pointer)return;yaw-=(e.clientX-pointer[0])*.009;pitch=clamp(pitch+(e.clientY-pointer[1])*.007,-.04,1.28);pointer=[e.clientX,e.clientY];draw();};
 canvas.onpointerup=canvas.onpointercancel=()=>pointer=null;
 canvas.addEventListener('wheel',e=>{e.preventDefault();scale=clamp(scale*Math.exp(e.deltaY*.001),.40,2);$('#zoom').textContent=scale<.8?'全貌':'近看';draw();},{passive:false});
 function chooseFromHash(){const [item,look]=location.hash.slice(1).split('/');choose(sheet.find(e=>e[0]===item)||sheet[0],look==='veil');}
 chooseFromHash();addEventListener('hashchange',chooseFromHash);new ResizeObserver(draw).observe(canvas);
})();
