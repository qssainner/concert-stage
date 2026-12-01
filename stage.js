(()=>{'use strict';
const $=s=>document.querySelector(s),canvas=$('#stage'),el=$('#audio'),note=$('#status'),seek=$('#seek'),keys=new Set(),cam={x:0,z:20,yaw:0,pitch:.23};
let renderer;try{renderer=makeRenderer(canvas);}catch(e){note.textContent=e.message;console.error(e);return;}
let score=demoScore,serial=0,srcURL='',demoBlob,pending=false,dirty=true,prev=0,lastDraw=-1,active='',lastIx=-1,lastTime=-1,liveState,ctx;
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function displayTrack(){seek.max=score.duration;$('#track').textContent=score.title;$('#track').title=score.title;
 const host=$('#acts');host.replaceChildren();score.events.forEach((e,i)=>{const b=document.createElement('button');b.textContent=looks[e.look].title;b.dataset.cue=i;b.title=time(e.at);b.onclick=()=>jump(i);host.append(b);});lastIx=-1;}
function jump(i){const e=score.events[i];el.currentTime=Math.min(Math.max(.01,score.duration-.02),e.at+e.blend+.035);dirty=true;}
function track(blob,data){el.pause();if(installed.length){installStages();renderer.resetCache();lastIx=-1;active='';}const old=srcURL;srcURL=URL.createObjectURL(blob);el.src=srcURL;el.load();if(old)URL.revokeObjectURL(old);score=data;dirty=true;lastTime=-1;displayTrack();}
function demo(){++serial;pending=false;demoBlob=demoBlob||demoAudio();track(demoBlob,demoScore);note.textContent='按原创短曲排演';}
$('#demo').onclick=demo;
$('#saveScore').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(score,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='axis-score.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);};
function loadScore(data){const checked=readShow(data,el.duration||score.duration);el.pause();installStages(checked.stages);renderer.resetCache();score=checked;for(const k of ['tree','bend','stone','veil'])$('#'+k).value='';reset();el.currentTime=0;displayTrack();note.textContent='已载入演出谱';return true;}
$('#scoreFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>200000)throw Error('演出谱文件过大');loadScore(JSON.parse(await file.text()));}catch(err){note.textContent=err.message;}};

$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const stamp=++serial;pending=true;note.textContent='正在分析能量与音色变化…';
 try{ctx=ctx||new AudioContext();const b=await ctx.decodeAudioData(await f.arrayBuffer());if(stamp!==serial)return;const newScore=analyse(b,f.name);track(f,newScore);note.textContent='已按录音排出 '+newScore.events.length+' 个段落';}
 catch(err){if(stamp===serial)note.textContent='无法读取音频，原演出仍可播放。';}finally{if(stamp===serial)pending=false;}};
async function toggle(){if(pending)return;if(el.paused){try{if(el.ended)el.currentTime=0;await el.play();}catch{note.textContent='音频未能播放，请重新选择歌曲。';}}else el.pause();}
$('#play').onclick=toggle;el.onplay=()=>{$('#play').textContent='Ⅱ 暂停';dirty=true;};el.onpause=el.onended=()=>{$('#play').textContent='▶ 播放';dirty=true;};
seek.oninput=()=>{if(el.readyState){el.currentTime=Number(seek.value);dirty=true;}};el.onseeked=el.onloadedmetadata=()=>{dirty=true;};
function reset(){Object.assign(cam,{x:0,z:20,yaw:0,pitch:.23});active='';dirty=true;}$('#reset').onclick=reset;
function cast(base={}){const out={...base},tree=$('#tree').value,bend=$('#bend').value,stone=$('#stone').value;
 if(tree||bend)out.soloTree={...base.soloTree,...(tree?{species:tree}:{}),...(bend?{shape:bend==='bent'?{bend:.95,spread:6.9}:{bend:.075,height:15,spread:3.1}}:{})};
 if(stone)out.soloColumn={...base.soloColumn,material:stone};return out;}
for(const k of ['tree','bend','stone','veil'])$('#'+k).onchange=()=>{dirty=true;};
let drag=null;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];};canvas.onpointermove=e=>{if(!drag)return;cam.yaw+=(e.clientX-drag[0])*.005;cam.pitch=clamp(cam.pitch-(e.clientY-drag[1])*.005,-1.17,1.30);drag=[e.clientX,e.clientY];dirty=true;};canvas.onpointercancel=canvas.onpointerup=()=>drag=null;
const moveKeys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
window.onkeydown=e=>{if(e.target.matches('input,select')||e.ctrlKey||e.metaKey||e.altKey)return;if(moveKeys.includes(e.code)){e.preventDefault();keys.add(e.code);}if(e.code==='Space'&&!e.target.closest('button,summary')){e.preventDefault();if(!e.repeat)toggle();}};
window.onkeyup=e=>keys.delete(e.code);window.addEventListener('blur',()=>{keys.clear();drag=null;});
for(const btn of document.querySelectorAll('[data-key]')){btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key);};btn.onpointerup=btn.onpointercancel=()=>keys.delete(btn.dataset.key);}
function refresh(ts){
 const dt=Math.min(.12,(ts-prev)*.001);prev=ts;
 if(!dirty&&!keys.size&&el.paused&&Math.abs(el.currentTime-lastTime)<.001){requestAnimationFrame(refresh);return;}
 const t=Number.isFinite(el.currentTime)?el.currentTime:0,st=cueState(score,t);st.cast=cast(score.events[st.castIx].objects||{});if($('#veil').value!==''){st.forceVeil=Number($('#veil').value);st.treeVeil=st.forceVeil;}
 const sc=renderer.scene(st.set,st.cast),id=st.set+JSON.stringify(st.cast);
 if(id!==active){[cam.x,cam.z]=safeSpot(sc,cam.x,cam.z);active=id;dirty=true;}
 const nz=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),nx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 if(nx||nz){const s=4.35*dt/Math.hypot(nx,nz),dx=(Math.sin(cam.yaw)*nz+Math.cos(cam.yaw)*nx)*s,dz=(-Math.cos(cam.yaw)*nz+Math.sin(cam.yaw)*nx)*s;
   if(canStand(sc,cam.x+dx,cam.z))cam.x+=dx;if(canStand(sc,cam.x,cam.z+dz))cam.z+=dz;dirty=true;}
 if(dirty||ts-lastDraw>32){renderer.render(st,cam,t);dirty=false;lastDraw=ts;lastTime=t;liveState=st;}
 seek.value=t;$('#time').textContent=time(t)+' / '+time(score.duration);
 const stateName=st.set==='palace'?'月廊':st.set==='winter'?'雪杉高地':st.autumn>.48?'秋叶庭':'天空根庭';
 $('#sceneTitle').textContent=sets[st.set].items?sets[st.set].name||st.set:stateName;$('#caption').textContent=sets[st.set].items?'演出谱定义的场地 · 移动可探索脚下的地形。':st.set==='palace'?'月光穿过大理石拱券，脚下是一条长廊。':st.set==='winter'?(st.treeVeil>.5?'雪杉间留着淡蓝枝影，隔着近树也能看见远处的石柱。':'杉枝朝上的针叶承雪，新台地延伸到林下。'):st.autumn>.48?'同一座古城，枫叶正从枝头飘落。':'离开原来的廊线，走上云海中的草庭。';
 if(lastIx!==st.ix){$('#acts').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===st.ix)));lastIx=st.ix;}
 requestAnimationFrame(refresh);
}
new ResizeObserver(()=>dirty=true).observe(canvas);
window.concertStage={get score(){return score;},get state(){return liveState;},get camera(){return {...cam};},canWalk(x,z){if(!liveState)return false;return canStand(renderer.scene(liveState.set,liveState.cast),x,z);},jump,
 loadScore,exportScore(){return JSON.parse(JSON.stringify(score));}};
if(location.hash==='#frost')el.addEventListener('loadedmetadata',()=>jump(3),{once:true});demo();requestAnimationFrame(refresh);
})()
