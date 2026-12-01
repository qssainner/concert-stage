// Music clock is the only input to cue evaluation. Seeking never replays missed events.
const looks={
 hall:{id:'hall',title:'序 · 月廊',set:'palace',autumn:0,drop:0,snow:0,wind:.18},
 summer:{id:'summer',title:'起 · 根庭',set:'garden',autumn:0,drop:0,snow:0,wind:.39},
 autumn:{id:'autumn',title:'转 · 秋叶',set:'garden',autumn:1,drop:.70,snow:0,wind:.70},
 snow:{id:'snow',title:'落 · 雪杉',set:'winter',autumn:0,drop:0,snow:.95,wind:.36}
};
const cues=(ids,times)=>times.map((t,i)=>({at:t,look:ids[i],blend:i?Math.min(2.6,Math.max(.45,(t-times[i-1])*.24)):0}));
const demoDuration=40,demoScore={title:'浮庭 · 原创排演短曲',duration:40,events:cues(['hall','summer','autumn','snow'],[0,9,21,31])};
demoScore.events[3].treeVeil=1;
function cueState(score,time){let ix=0;while(ix+1<score.events.length&&score.events[ix+1].at<=time)ix++;
 const resolve=e=>{const l=looks[e.look];return {...l,set:e.stage||l.set,treeVeil:e.treeVeil??0,autumn:e.autumn??l.autumn,drop:e.drop??l.drop,snow:e.snow??l.snow,wind:e.wind??l.wind};};
 const e=score.events[ix],a=resolve(score.events[Math.max(0,ix-1)]),b=resolve(e),t=e.blend?smooth(0,e.blend,time-e.at):1;
 const switching=a.set!==b.set,dominant=switching&&t<.5?a:b,season=switching?(t<.5?0:1):t;
 return {ix,castIx:t<.5?Math.max(0,ix-1):ix,look:b,previous:a,set:dominant.set,t,visibility:switching?Math.max(.018,Math.abs(2*t-1)):1,
   treeVeil:mix(a.treeVeil,b.treeVeil,switching?(t<.5?0:smooth(.5,1,t)):t),autumn:mix(a.autumn,b.autumn,season),drop:mix(a.drop,b.drop,switching?season:smooth(.34,1,season)),snow:mix(a.snow,b.snow,switching&&b.snow>a.snow?smooth(.40,1,t):season),wind:mix(a.wind,b.wind,t)};
}
function demoAudio(){const rate=16000,n=rate*demoDuration,m=new Float32Array(n);
 const sections=[[0,9,[50,57,64,69],.31,.95],[9,21,[55,59,62,69],.44,.67],[21,31,[52,55,62,67],.39,.46],[31,40,[48,55,60,64],.25,1.19]];
 for(const [start,end,chord,gain,step] of sections){let j=0;for(let t=start+.08;t<end-.4;t+=step,j++){
   const note=chord[[0,2,1,3,1,2,3,2][j%8]]+(j%8===6?12:0),hz=440*2**((note-69)/12);
   for(let i=0;i<rate*2.8&&i+(t*rate|0)<n;i++){const s=i/rate,f=TAU*hz*s,env=(1-Math.exp(-s*65))*Math.exp(-s*(1.9+step*.7));
     m[(t*rate|0)+i]+=gain*env*(Math.sin(f)+.28*Math.exp(-s*4)*Math.sin(f*2)+.11*Math.sin(f*3.002));}}
 }
 const arr=new ArrayBuffer(44+n*2),v=new DataView(arr),tag=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));tag(0,'RIFF');v.setUint32(4,36+n*2,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.tanh(m[i])*30000,true);return new Blob([arr],{type:'audio/wav'});}
function analyse(buffer,title){
 const dur=buffer.duration,data=buffer.getChannelData(0),other=buffer.numberOfChannels>1?buffer.getChannelData(1):null,sr=buffer.sampleRate,hop=Math.max(.25,dur/4200),F=[];
 for(let t=0;t<dur;t+=hop){let e=0,ed=0,attack=0,prev=0,pe=0,samples=0,cnt=0;const beg=Math.floor(t*sr),end=Math.min(data.length,beg+Math.floor(hop*sr)),step=Math.max(1,Math.floor(sr/6000));
   for(let i=beg;i<end;i+=step){const x=other?(data[i]+other[i])*.5:data[i];e+=x*x;const dx=x-prev;ed+=dx*dx;prev=x;pe+=x*x;cnt++;if(cnt===96){attack+=Math.sqrt(pe/96);cnt=0;pe=0;}samples++;}
   F.push([Math.log1p(35*Math.sqrt(e/Math.max(1,samples))),Math.sqrt(ed/(e+.0001)),attack/Math.max(1,samples/96)]);}
 const columns=[0,1,2].map(k=>F.map(row=>row[k]).sort((a,b)=>a-b));
 const span=columns.map(c=>Math.max(.045,c[Math.floor((c.length-1)*.90)]-c[Math.floor((c.length-1)*.10)]));
 const w=Math.max(2,Math.min(12,Math.round(dur*.065/hop))),change=F.map((_,i)=>{
 let score=0;for(let k=0;k<3;k++){let a=0,b=0;for(let j=0;j<w;j++){a+=F[Math.max(0,i-j-1)][k];b+=F[Math.min(F.length-1,i+j)][k];}score+=Math.abs(b-a)/w/span[k]*[.51,.35,.14][k];}return score;});
 const marks=[0],target=dur<6?1:dur<15?2:4;
 for(let j=1;j<target;j++){const ideal=j/target;let best=0,at=0;for(let i=1;i<F.length;i++){const t=i*hop/dur;if(t<ideal-.11||t>ideal+.11)continue;
   const v=.002+change[i]+.14*(1-Math.abs(t-ideal)/.11);if(v>best){best=v;at=i*hop;}}marks.push(at||ideal*dur);}
 // The visual grammar is authored. Select the middle behaviour from the recording, not a claimed interpretation of its lyrics.
 let third='autumn';if(target===4){const means=marks.slice(1,3).map((t,j)=>{const arr=F.slice(Math.floor(t/hop),Math.floor(marks[j+2]/hop));return arr.reduce((s,x)=>s+x[0]+.25*x[1],0)/Math.max(1,arr.length);});if(means[1]>means[0]*1.16)third='snow';}
 const ids=target===1?['summer']:target===2?['hall','summer']:['hall','summer',third,third==='snow'?'autumn':'snow'];
 return {title,duration:dur,events:cues(ids,marks),origin:'energy-brightness'};
}
