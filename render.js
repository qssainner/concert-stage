function makeRenderer(canvas,editor=null){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});if(!gl)throw Error('需要支持 WebGL2 的浏览器。');
 const H='#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n';
 function program(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const sh=gl.createShader(t);gl.shaderSource(sh,H+s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)+" "+(t===gl.VERTEX_SHADER?"vertex":"fragment")+" "+(H+s).split("\n").slice(0,7).join("\n"));gl.attachShader(p,sh);gl.deleteShader(sh);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n);}return{p,u};}
 const noise=`float hash(vec3 x){x=fract(x*.1031);x+=dot(x,x.zyx+31.32);return fract((x.x+x.y)*x.z);}
 float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fb(vec3 p){return ns(p)*.59+ns(p*2.03+3.1)*.28+ns(p*4.17+.57)*.13;}`;
 const common=`uniform vec3 eye,rt,upV,fw;uniform vec2 proj;uniform vec3 skyA,skyB,light;uniform float clock,day,snow,study,blueHourMix;
 const vec3 sun=vec3(-.497,.795,.348);const vec3 ls=vec3(.574,0.,.819),lt=vec3(.651,.608,-.456);
 vec4 lpos(vec3 p){vec3 q=p-vec3(0.,3.,-12.);return vec4(dot(q,ls)/58.,dot(q,lt)/54.,-dot(q,sun)/100.,1.);}`;
 const posing=editor?.glsl||`bool keepPart(vec2 r){return true;} float poseHeight(float y){return y;} vec3 posePoint(vec3 p){return p;} vec3 poseNormal(vec3 p,vec3 n){return n;}`;
 const geometry=veilLeafGLSL+posing+`layout(location=0) in vec3 pos;layout(location=1) in vec3 nn;layout(location=2) in vec3 rgb;layout(location=3) in vec3 meta;layout(location=4) in vec2 formRank;
 uniform vec3 placement;uniform vec4 tr;uniform float fall,wind;uniform int lightPass;out vec3 W,N,color,objectP;out vec4 data;
 void main(){if(!keepPart(formRank)){gl_Position=vec4(2.,2.,2.,1.);return;}
 mat2 rot=mat2(tr.x,-tr.y,tr.y,tr.x);vec3 local=posePoint(pos),p=local*tr.z,n=poseNormal(pos,nn);p.xz=rot*p.xz;n.xz=rot*n.xz;p+=placement;
 float phase=0.;if(meta.x>3.5&&meta.x<4.5)p=bendLeaf(p,local,meta.y,poseHeight(meta.z),placement,tr,wind,fall,clock,phase);
 objectP=local;W=p;N=normalize(n);color=rgb;data=vec4(meta.x,meta.y,tr.w,phase);
 vec3 q=p-eye;float z=dot(q,fw);gl_Position=lightPass==1?lpos(p):vec4(dot(q,rt)*proj.x,dot(q,upV)*proj.y,z*1.00055-.108,z);}`;
 const cut=`uniform float visible;float form(vec3 p){return clamp(.10+.69*fb(p*.46)+.20*clamp((p.y+1.)/14.,0.,1.),0.,1.);}
 void trim(vec3 p){if(visible<.998&&form(p)>visible)discard;}`;
 const depth=program(common+geometry,noise+cut+veilShapeGLSL+'in vec3 W,objectP;uniform float veilPhase;void main(){trim(W);cutSkin(objectP,veilPhase);}');
 const mat=program(common+geometry,common+noise+cut+veilShapeGLSL+`uniform float veilPhase;in vec3 W,N,color,objectP;in vec4 data;uniform vec4 stone;uniform vec3 stoneRGB;uniform float autumn,fog;uniform sampler2DShadow smap;out vec4 o;
 float shadow(vec3 p){vec3 q=lpos(p).xyz*.5+.5;if(max(abs(q.x-.5),abs(q.y-.5))>.497)return 1.;float s=0.;
 for(int i=0;i<5;i++){float a=float(i)*2.399;vec2 d=vec2(sin(a),cos(a))*sqrt(float(i)+.2)*.00082;s+=texture(smap,vec3(q.xy+d,q.z-.00043));}return s*.2;}
 void main(){trim(W);cutSkin(objectP,veilPhase);vec3 n=normalize(N),c=color;float k=data.x,patchy=fb(W*.64),grain=ns(W*6.5),top=clamp(n.y,0.,1.);
 if(k<1.5){
 vec3 stonePos=objectP;float rough=fb(stonePos*1.58),beds=0.;
 if(k<.5){vec2 tile=W.xz*vec2(.36,.51);tile.x+=.5*mod(floor(tile.y),2.);
 vec2 e=min(fract(tile),1.-fract(tile));beds=1.-smoothstep(.002,.009+fwidth(tile.y)*.55,min(e.x,e.y));}
 else if(k>1.10){float drum=stonePos.y*1.06+.018*rough;float d=abs(fract(drum+.5)-.5);
 beds=(1.-smoothstep(.003,.014+fwidth(drum)*.42,d))*.52;}
 float path=stonePos.y*.72+stonePos.x*.53+stonePos.z*.34+fb(stonePos*.61)*2.6+ns(stonePos*2.1)*.14;
 float vein=pow(1.-abs(sin(path)),13.)*(.37+.63*rough);
 c=stoneRGB*(.855+.17*patchy+.073*grain+.079*(data.y-.5))*(1.-.135*vein*stone.z);
 c*=1.-beds*stone.x*.35;
 float ledge=smoothstep(.36,.90,top), foot=1.-smoothstep(.08,1.65,stonePos.y);
 float moss=stone.y*smoothstep(.60,.79,fb(W*.86)+.105*ledge+.058*foot+.056*beds);
 c=mix(c,vec3(.253,.303,.144)*(.73+.45*grain),moss*.83);c*=1.-stone.w*.09*(1.-rough);
 }else if(k<2.5){float green=fb(W*.31)+grain*.21;c=mix(vec3(.217,.259,.117),vec3(.40,.49,.215),green);c*=.79+.30*ns(W*12.);}
 else if(k<3.5){float bark=fb(W*vec3(3.5,.36,3.5));c*=.63+.54*bark+.19*data.y;}
 else if(k<4.5){float h=fract(data.y*5.16);vec3 red=mix(vec3(.43,.095,.054),vec3(.79,.405,.108),smoothstep(.12,.90,h));
 c=mix(c,red,smoothstep(.03,.91,autumn+(h-.5)*.26)*(1.-data.z));c*=.72+.49*data.y;}
 else if(k<5.5){c*=.68+.47*patchy+.17*grain;}
 float ice=snow*smoothstep(.29,.78,top+.35*(patchy-.50));if(k>3.5&&k<4.5)ice*=.44+.54*smoothstep(.22,.84,patchy*.48+data.y*.54);c=mix(c,vec3(.83,.90,.92)*(.90+.14*grain),ice*.97);
 float sh=shadow(W+n*.07),lam=max(dot(n,sun),0.);
 vec3 col=c*(mix(vec3(.34,.42,.54),vec3(.48,.54,.53),day)+light*lam*(.2+.79*sh));
 if(k>3.5&&k<4.5)col+=c*vec3(.15,.13,.05)*sh;
 if(k<1.5)col+=light*pow(max(0.,dot(reflect(-sun,n),normalize(eye-W))),27.)*.18*stone.z*sh;
 if(study>.5&&k>5.5){float rad=exp(-.012*dot(W.xz,W.xz));vec3 paper=vec3(.879,.866,.816);
 if(blueHourMix>.0){float dist=length(W-eye);float veil=1.-exp(-dist*.026);
 float grain=fb(W*vec3(.27,.37,.43));vec3 ground=mix(vec3(.164,.215,.285),vec3(.222,.281,.347),grain);
 o=vec4(mix(ground*(.99-.13*(1.-sh)),vec3(.249,.311,.386),veil),1.);return;}
 o=vec4(paper*(.993-.028*rad-.17*(1.-sh)),1.);return;}
 if(study>1.5&&study<2.5){o=vec4(.13,.16,.145,1.);return;}
 if(visible<.998)col+=vec3(.63,.55,.32)*(1.-smoothstep(.0,.035,abs(form(W)-visible)))*.78;
 float haze=1.-exp(-max(0.,length(W-eye)-10.)*fog);
 vec3 lit=pow(max(col,0.),vec3(.79));vec3 dusk=lit*vec3(.42,.49,.59);
 o=vec4(mix(mix(lit,skyA,haze*.76),mix(dusk,vec3(.274,.338,.41),haze*.96),blueHourMix),1.);}`);
 const bg=program('out vec2 xy;void main(){xy=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;gl_Position=vec4(xy,1.,1.);}',common+noise+veilSkyGLSL+`in vec2 xy;out vec4 o;
 void main(){vec3 rd=normalize(fw+rt*xy.x/proj.x+upV*xy.y/proj.y);if(blueHourMix>.998){o=vec4(blueHour(rd),1.);return;}if(study>.5){o=vec4(vec3(.879,.866,.816)*.993,1.);return;}float y=rd.y;vec3 c=mix(skyA,skyB,smoothstep(-.06,.85,y));
 vec2 u=(rd.xz)/(max(.0,y)+.21);float clouds=fb(vec3(u*1.17+clock*.007,4.4));float soft=smoothstep(.39,.68,clouds)*day;c=mix(c,mix(skyA,vec3(.97,.955,.827),.56),soft*(.72-.35*max(y,0.)));
 if(y<.08){float dep=1./(.13+abs(y));float sea=fb(vec3(rd.xz*(dep*2.3)+eye.xz*.012+clock*.014,6.4));
 c=mix(c,mix(skyA*.77,vec3(.94,.95,.87),smoothstep(.32,.74,sea)),day*(1.-smoothstep(-.15,.08,y))*.89);}
 float star=step(.996,hash(floor(rd*552.)))*(1.-day)*smoothstep(-.08,.25,y);c+=star*.59;
 c+=vec3(.33,.27,.16)*pow(max(dot(rd,sun),0.),26.)*(.32+.68*day);o=vec4(mix(c,blueHour(rd),blueHourMix),1.);}`);
 const pen=program(common+`layout(location=0)in vec3 pos;layout(location=1)in vec3 ink;uniform vec3 placement;uniform vec4 tr;out vec3 W;out vec3 penData;
 void main(){W=pos*tr.z;W.xz=mat2(tr.x,-tr.y,tr.y,tr.x)*W.xz;W+=placement;penData=ink;vec3 q=W-eye;float z=dot(q,fw);gl_Position=vec4(dot(q,rt)*proj.x,dot(q,upV)*proj.y,z*1.00055-.1085,z);}`,
 common+noise+cut+`in vec3 W,penData;out vec4 o;void main(){trim(W);if(penData.x>1.5&&fract(W.y*2.4+penData.z)>.48)discard;
 float farLine=smoothstep(14.,43.,length(W-eye));o=study>.5?vec4(.13,.22,.21,.35+.45*penData.y):vec4(.76,.84,.90,farLine*.22*penData.y);}`);
 const ghost=veilPrograms(program,common,geometry,noise,cut,posing);
 function maskBuffer(vao,loc,data,instances){gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.UNSIGNED_BYTE,false,0,0);gl.vertexAttribDivisor(loc,instances);return b;}
 const models=new Map(),setsGPU={};function upload(key,g){let m=models.get(key);if(m)return m;
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();let b=vb;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.v),gl.STATIC_DRAW);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12);}b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);
 const big=g.verts>65535;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,big?new Uint32Array(g.i):new Uint16Array(g.i),gl.STATIC_DRAW);m={vao,vb,ib:b,num:g.i.length,type:big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};if(g.pen?.length){m.pen=gl.createVertexArray();m.pvb=gl.createBuffer();gl.bindVertexArray(m.pen);gl.bindBuffer(gl.ARRAY_BUFFER,m.pvb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.pen),gl.STATIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}m.pn=g.pen.length/6;}if(g.strokes?.length){
 m.strokes=gl.createVertexArray();m.svb=gl.createBuffer();gl.bindVertexArray(m.strokes);gl.bindBuffer(gl.ARRAY_BUFFER,m.svb);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.strokes),gl.STATIC_DRAW);
 for(const [i,size,off] of [[0,3,0],[1,3,12],[2,4,24]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,40,off);gl.vertexAttribDivisor(i,1);}
 m.ns=g.strokes.length/10;}if(g.edit){const {vertices,strokes}=editor.masks(g);
 m.ranks=maskBuffer(vao,4,vertices,0);if(m.strokes)m.inkRanks=maskBuffer(m.strokes,3,strokes,1);
 const {first,top,core}=g.edit;m.edit={first,top,core};}models.set(key,m);return m;}
 function scene(key,edit={}){const cache=key+JSON.stringify(edit);if(setsGPU[cache])return setsGPU[cache];const sc=layout(key);sc.draws=[];function use(id,make,item){const m=models.get(id)||upload(id,make());sc.draws.push({...item,m});}
 use('land:'+key,()=>landMesh(sc.f),{x:0,y:0,z:0});
 for(const o of sc.items){const patch=edit[o.slot]||{};o.material=patch.material||o.material;
 if(o.type==='tree'){const old=o.species;o.species=patch.species||old;o.treeVeil=patch.treeVeil??o.treeVeil;
   const shape={...(o.species===old?o.shape:{}),...patch.shape},spec={...treeRecipes[o.species],...shape},seed=patch.seed??o.seed??1703;o.evergreen=spec.evergreen;
   if((o.slot&&o.species!==old)||Object.keys(shape).length){const hit=sc.block.find(c=>c[0]===o.x&&c[1]===o.z);if(hit)hit[2]=spec.radius*(o.scale||1)*1.13;}
   const id='tree:'+o.species+':'+JSON.stringify(shape)+':'+seed;use(id,()=>makeTree(spec,seed,false,'',!!editor),o);const last=sc.draws[sc.draws.length-1];last.coarse=models.get(id+':far')||upload(id+':far',makeTree(spec,seed,true,'',!!editor));last.radius=Math.max(spec.height*.69,spec.spread*1.5)*(o.scale||1);last.cy=(o.y||0)+spec.height*(o.scale||1)*.5;}
 
 else if(o.type==='column')use(['column',o.height,o.radius,o.breakAt,o.cutHeight].join(':'),()=>makeColumn(o),o);
 else use(['arch',o.width,o.rise,o.style,o.bearing].join(':'),()=>makeArch(o.width,o.rise,o.style,o.bearing),o);}
 setsGPU[cache]=sc;return sc;}
 const shadowTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1024,1024,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const [k,v] of [[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 let shadowKey='';
 function render(st,cam,clock){
 const sc=scene(st.set,st.cast),a=sets[st.previous.set],b=sets[st.look.set],cfg=sets[st.set],surface=surfaceRecipes[cfg.material],w=Math.round(canvas.clientWidth*Math.min(1.35,devicePixelRatio)),h=Math.round(canvas.clientHeight*Math.min(1.35,devicePixelRatio));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),eye=[cam.x,cam.eyeY??(ground(sc.f,cam.x,cam.z)+1.75),cam.z],va=between(a.sky[0],b.sky[0],st.t),vb=between(a.sky[1],b.sky[1],st.t);
 const globalPhase=st.treeVeil??0,lightLevel=st.glimmer??.42,blue=st.dusk??(st.set==='winter'?globalPhase:0);
 const phaseOf=o=>o.type==='tree'?(st.forceVeil??o.treeVeil??(globalPhase*(o.veilAffinity??1))):0;
 function use(p){gl.useProgram(p.p);const u=p.u;gl.uniform3fv(u.eye,eye);gl.uniform1f(u.blueHourMix,blue);gl.uniform1f(u.glimmer,lightLevel);gl.uniform2f(u.resolution,w,h);gl.uniform1f(u.study,st.study||0);gl.uniform3f(u.fw,sy*cp,sp,-cy*cp);gl.uniform3f(u.rt,cy,0,sy);gl.uniform3f(u.upV,-sy*sp,cp,cy*sp);
 gl.uniform2f(u.proj,1.48*h/w,1.48);gl.uniform3fv(u.skyA,va);gl.uniform3fv(u.skyB,vb);gl.uniform1f(u.day,mix(st.previous.set==='palace'?0:1,st.look.set==='palace'?0:1,st.t));
 gl.uniform1f(u.clock,clock);gl.uniform3fv(u.light,between(a.light,b.light,st.t));gl.uniform1f(u.snow,st.snow);gl.uniform1f(u.visible,st.visibility);gl.uniform1f(u.autumn,st.autumn);gl.uniform1f(u.fall,st.drop);gl.uniform1f(u.wind,st.wind);gl.uniform1f(u.fog,cfg.fog);
 gl.uniform3fv(u.stoneRGB,surface.base);gl.uniform4f(u.stone,surface.joints,surface.moss,surface.vein,surface.wear);gl.uniform1i(u.smap,0);}
 function treeMesh(o,shadow){if(!o.coarse)return o.m;if(shadow)return o.coarse;if(editor)return o.m;
 const dx=o.x-cam.x,dz=o.z-cam.z,dy=o.cy-eye[1],forward=dx*sy*cp+dy*sp-dz*cy*cp;
 if(forward < -o.radius || Math.abs(dx*cy+dz*sy)>Math.max(forward,0)*w/(1.48*h)+o.radius*1.6)return null;
 return !st.study&&Math.hypot(dx,dz)>(phaseOf(o)>.96?15:23)?o.coarse:o.m;}
 function place(p,o,q){const rot=o.yaw||0;gl.uniform3f(p.u.placement,o.x,o.y,o.z);
 gl.uniform4f(p.u.tr,Math.cos(rot),Math.sin(rot),o.scale||1,o.evergreen??1);gl.uniform1f(p.u.veilPhase,q);
 if(editor){const e=o.m.edit,f=st.form;
   if(e){gl.uniform4f(p.u.treeY,e.first,e.top,f?.first??e.first,f?.top??e.top);gl.uniform4f(p.u.treeGrowth,f?.spread??1,e.core,f?.twigs??100,f?.leaves??100);}
   else gl.uniform4f(p.u.treeY,0,0,0,0);}}
 function draw(p,shadow){use(p);gl.uniform1i(p.u.lightPass,shadow?1:0);for(const o of sc.draws){
 const q=phaseOf(o);if(q>=.999)continue;const m=treeMesh(o,shadow);if(!m||(!shadow&&st.study===3&&o.m.pen))continue;
 if(!shadow&&(o.type==='column'||o.type==='arch')){const coat=o.material?surfaceRecipes[o.material]:surface;
 gl.uniform3fv(p.u.stoneRGB,coat.base);gl.uniform4f(p.u.stone,coat.joints,coat.moss,coat.vein,coat.wear);}
 place(p,o,q);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.num,m.type,0);}gl.bindVertexArray(null);}
 function drawGhosts(){
 const batch=[];for(const o of sc.draws){const phase=phaseOf(o);if(!phase)continue;const m=treeMesh(o,false);
 if(m)batch.push({o,m,phase,z:(o.x-eye[0])*sy*cp+(o.cy-eye[1])*sp-(o.z-eye[2])*cy*cp});}
 if(!batch.length)return;batch.sort((a,b)=>b.z-a.z);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 // Trees are back to front. The solid landscape already owns depth. Transmitted
 // light does not write depth or cast an opaque shadow on the snow behind it.
 for(const {o,m,phase} of batch){
 if(!st.inkOnly){const p=ghost.wash;use(p);place(p,o,phase);gl.uniform1i(p.u.lightPass,0);gl.uniform1f(p.u.farMesh,m===o.coarse?1:0);
 gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.num,m.type,0);}
 if(m.strokes){const p=ghost.ink;use(p);place(p,o,phase);gl.bindVertexArray(m.strokes);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m.ns);}}
 gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);}
 const key=[st.set,JSON.stringify(st.cast),JSON.stringify(st.form),Math.round(st.drop*24),Math.round(st.visibility*24),Math.round(globalPhase*40),st.forceVeil].join(':');
 if(key!==shadowKey){gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,1024,1024);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);draw(depth,true);gl.bindFramebuffer(gl.FRAMEBUFFER,null);shadowKey=key;}
 gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);use(bg);gl.drawArrays(gl.TRIANGLES,0,3);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);draw(mat,false);drawGhosts();
 if((!st.study&&st.set==='palace')||st.study===3){
 use(pen);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 for(const o of sc.draws){const m=o.m;if(!m.pen)continue;const a=o.yaw||0;gl.uniform3f(pen.u.placement,o.x,o.y,o.z);gl.uniform4f(pen.u.tr,Math.cos(a),Math.sin(a),o.scale||1,1);
 gl.bindVertexArray(m.pen);gl.drawArrays(gl.LINES,0,m.pn);}gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);}
 }
 function resetCache(){for(const m of models.values()){if(m.strokes){gl.deleteVertexArray(m.strokes);gl.deleteBuffer(m.svb);}if(m.pen){gl.deleteVertexArray(m.pen);gl.deleteBuffer(m.pvb);}if(m.ranks)gl.deleteBuffer(m.ranks);if(m.inkRanks)gl.deleteBuffer(m.inkRanks);gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib);}models.clear();for(const k of Object.keys(setsGPU))delete setsGPU[k];shadowKey='';}
 return {scene,render,gl,resetCache};
}
