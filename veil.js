// Two independent optical signals: low-opacity light through bark/foliage, and a much
// finer silver pen. Both use the same geometry, leaf animation, placement and show clock.
const veilShapeGLSL=`
 float skin(vec3 p){return clamp(.52+.24*sin(p.y*.81+p.x*.30)+.24*(ns(p*.9)-.5)+.17*sin(p.z*.82+p.y*.39),.035,.965);}
 void cutSkin(vec3 p,float phase){if(phase>.0&&skin(p)<phase)discard;}`;
const veilLeafGLSL=`
 vec3 bendLeaf(vec3 p,vec3 local,float id,float base,vec3 placement,vec4 tr,float wind,float fall,float clock,out float phase){
 float dice=fract(id*16.517+placement.x*.035+placement.z*.089);phase=clamp((fall-dice*.84)/.22,0.,1.)*(1.-tr.w);
 p.x+=wind*.082*sin(clock*.86+p.y*.48+placement.z)*(.2+.07*p.y);
 p.y=mix(p.y,placement.y+.07+sin(dice*72.)*.025+(local.y-base)*tr.z*.23,phase*phase);
 p.x+=phase*(1.+dice*2.1)+sin(phase*7.+dice*25.)*sin(phase*3.14159)*.76;p.z+=phase*sin(dice*45.)*1.4;
 return p;}`;
// Dawn against a dark snowfield: broad, distant silhouettes make transmission readable
// when orbiting a specimen. Paint only sky/ground; no duplicate billboard of the tree.
const veilSkyGLSL=`vec3 blueHour(vec3 d){
 float y=d.y,a=atan(d.x,d.z),h=exp(-abs(y-.012)*4.5);
 vec3 c=mix(vec3(.104,.148,.219),vec3(.383,.445,.515),h);
 c+=vec3(.073,.052,.042)*pow(max(dot(d,normalize(vec3(-.65,.15,-.54))),0.),3.);
 float back=.042+.037*sin(5.*a+.5)+.017*sin(13.*a-1.)+.010*sin(35.*a+1.);
 float nearH=.011+.025*sin(4.*a-1.4)+.012*sin(11.*a+1.2)+.005*sin(28.*a);
 c=mix(c,vec3(.31,.369,.446),1.-smoothstep(back-.001,back+.004,y));
 c=mix(c,vec3(.243,.308,.386),1.-smoothstep(nearH-.002,nearH+.003,y));return c;}`;
function veilPrograms(program,common,geometry,noise,cut,posing){
 const wash=program(common+geometry,common+noise+cut+veilShapeGLSL+`
 in vec3 W,N,objectP;in vec4 data;uniform float veilPhase,glimmer,fog,farMesh;out vec4 o;
 void main(){trim(W);bool leaf=data.x>3.5;float seed=data.y;
 if(leaf&&fract(seed*53.17)>(farMesh>.5?.82:.68))discard;
 float mask=veilPhase>.99?1.:smoothstep(-.18,.18,veilPhase-skin(objectP));
 if(mask<.002)discard;
 vec3 n=normalize(N),v=normalize(eye-W);float rim=pow(1.-abs(dot(n,v)),1.8);
 float soft=.52+.48*ns(objectP*vec3(.72,1.1,.72));
 float back=pow(clamp(dot(n,normalize(vec3(-.57,.71,.36)))*.5+.5,0.,1.),1.4);
 float edge=clamp(rim*.82+back*.21,0.,1.);
 vec3 glaze=mix(vec3(.285,.437,.62),vec3(.76,.862,.94),edge);
 float opacity=leaf?(.056+.078*edge)*(.62+.62*seed):(.116+.186*rim+.050*back);
 float dist=length(W-eye);float air=smoothstep(.35,2.0,dist)*exp(-max(0.,dist-8.)*(.012+fog*.55));
 o=vec4(glaze,opacity*soft*mask*air*mix(.48,1.25,glimmer));}`);
 const ink=program(common+veilLeafGLSL+posing+`
 layout(location=0)in vec3 A;layout(location=1)in vec3 B;layout(location=2)in vec4 attr;
 layout(location=3)in vec2 formRank;uniform vec3 placement;uniform vec4 tr;uniform float wind,fall;uniform vec2 resolution;
 out vec3 W,localP;out float offsetPx,weight,tint;
 vec3 place(vec3 p){vec3 w=p*tr.z;w.xz=mat2(tr.x,-tr.y,tr.y,tr.x)*w.xz;w+=placement;
 float phase;if(attr.y>3.5)w=bendLeaf(w,p,attr.z,poseHeight(attr.w),placement,tr,wind,fall,clock,phase);return w;}
 vec3 viewP(vec3 w){vec3 q=w-eye;return vec3(dot(q,rt)*proj.x,dot(q,upV)*proj.y,dot(q,fw));}
 void main(){
 if(!keepPart(formRank)){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 la=posePoint(A),lb=posePoint(B),a=place(la),b=place(lb);float za=dot(a-eye,fw),zb=dot(b-eye,fw);
 if(max(za,zb)<=.075){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(za<.075){float t=(.075-za)/(zb-za);a=mix(a,b,t);la=mix(la,lb,t);}
 if(zb<.075){float t=(.075-zb)/(za-zb);b=mix(b,a,t);lb=mix(lb,la,t);}
 vec3 ca=viewP(a),cb=viewP(b);vec2 d=(cb.xy/cb.z-ca.xy/ca.z)*resolution;
 vec2 unit=d/max(length(d),.0001),normal=vec2(-unit.y,unit.x);
 float s=(gl_VertexID%2==0?-1.:1.),u=float(gl_VertexID/2);
 float reach=1.8+attr.x*1.25;vec3 c=mix(ca,cb,u);W=mix(a,b,u);localP=mix(la,lb,u);
 gl_Position=vec4(c.xy+s*reach*normal*2.*c.z/resolution,c.z*1.00055-.1082,c.z);
 offsetPx=s*reach;weight=attr.x;tint=attr.z;}`,
 common+noise+cut+veilShapeGLSL+`
 in vec3 W,localP;in float offsetPx,weight,tint;uniform float veilPhase,glimmer,fog;out vec4 o;
 void main(){trim(W);float mask=veilPhase>.99?1.:smoothstep(-.20,.20,veilPhase-skin(localP));
 float d=abs(offsetPx),core=exp(-d*d/(.11+.26*weight)),halo=exp(-d*d/2.35);
 float dist=length(W-eye);float air=smoothstep(.40,2.4,dist)*exp(-max(0.,dist-8.)*(.015+fog*.67));
 vec3 cold=mix(vec3(.53,.70,.86),vec3(.83,.90,.96),core*.78+tint*.11);
 o=vec4(cold,mask*air*weight*mix(.34,.91,glimmer)*(.64*core+.085*halo));}`);
 return {wash,ink};
}
