#version 300 es
precision highp float;
precision highp int;
out vec4 fragColor;
// Solar Martyrs: The Condemned. Original texture art and original simulated
// mantle data, ported to native Scene effect syntax (mobile-safe floats).
// [COMBO] {"material":"ui_editor_properties_audio_response","combo":"AUDIOPROCESSING","type":"audioprocessingoptions","default":3}
uniform sampler2D g_Texture0; // {"material":"framebuffer","label":"Framebuffer","hidden":true}
uniform sampler2D g_Texture1; // {"material":"silk","label":"Original silk","hidden":true}
uniform sampler2D g_Texture2; // {"material":"motion","label":"Original simulated motion","hidden":true}
uniform sampler2D g_Texture3; // {"material":"lighting","label":"Original simulated lighting","hidden":true}
uniform sampler2D g_Texture4; // {"material":"marble","label":"Original marble","hidden":true}
uniform sampler2D g_Texture5; // {"material":"fields","label":"Original relief fields","hidden":true}
uniform sampler2D g_Texture6; // {"material":"rays","label":"Original rays","hidden":true}
uniform sampler2D g_Texture7; // {"material":"pool","label":"Original water","hidden":true}
uniform sampler2D g_Texture8; // {"material":"tears","label":"Original tear animation","hidden":true}
uniform vec4 g_Texture0Resolution;
uniform vec4 g_Texture1Resolution;
uniform vec4 g_Texture2Resolution;
uniform vec4 g_Texture3Resolution;
uniform vec4 g_Texture4Resolution;
uniform vec4 g_Texture5Resolution;
uniform vec4 g_Texture6Resolution;
uniform vec4 g_Texture7Resolution;
uniform vec4 g_Texture8Resolution;
uniform float g_Time;
uniform float g_AudioSpectrum16Left[16];
uniform float g_AudioSpectrum16Right[16];
uniform vec4 u_Layout; // {"material":"layout","label":"Canvas width height and halo center","default":"1080 2400 540 1104"}
uniform vec4 u_Framing; // {"material":"framing","label":"Art scale / silk panel span / sensitivity / ambient motion","default":"1.44 0.14 1 1"}
uniform vec4 u_Drive; // {"material":"drive","label":"Live envelope","default":"0 0 0 0"}
uniform vec4 u_Event0; // {"material":"event0","label":"Impulse 1","default":"0 0 0 0"}
uniform vec4 u_Event1; // {"material":"event1","label":"Impulse 2","default":"0 0 0 0"}
uniform vec4 u_Event2; // {"material":"event2","label":"Impulse 3","default":"0 0 0 0"}
in vec2 v_TexCoord;

vec2 atlasUV(float f,vec2 u,vec4 dim) {
 vec2 tile=vec2(mod(f,17.0),floor(f/17.0));
 return (tile*vec2(153.0,87.0)+clamp(u,0.0,1.0)*vec2(152.0,86.0)+vec2(.5,.5))*dim.zw/vec2(2601.0,1740.0)/dim.xy;
}
vec3 shapeAt(float f,vec2 u){
 return texture(g_Texture2,atlasUV(f,u,g_Texture2Resolution)).rgb*vec3(72.0,66.0,250.0)-vec3(32.0,32.0,80.0);
}
vec3 lightAt(float f,vec2 u){
 return texture(g_Texture3,atlasUV(f,u,g_Texture3Resolution)).rgb*vec3(1.95,35.0,1.2)-vec3(.75,17.0,.6);
}
void impulse(vec4 event,vec2 u,inout vec3 disp,inout vec3 light){
 if(event.z<=.001 || event.y>=1.17) return;
 float age=clamp(2.0+event.y*30.0,0.0,36.999),frame=150.0+38.0*floor(event.x+.5)+floor(age);
 disp+=mix(shapeAt(frame,u),shapeAt(frame+1.0,u),fract(age))*event.z;
 light+=mix(lightAt(frame,u),lightAt(frame+1.0,u),fract(age))*event.z;
}
vec3 silk(vec2 u,float rawBass){
 // Reframe the source's two fields of struggling souls without stretching the heads.
 float left=step(u.x,.5);
 float span=u_Framing.y;
 float lx=.07+u.x*2.0*span;
 float rx=.93-(1.0-u.x)*2.0*span;
 vec2 s=vec2(mix(rx,lx,left),u.y);
 float p=mod(g_Time,10.0)*15.0, f=floor(p), nf=mod(f+1.0,150.0);
 vec3 disp=mix(shapeAt(f,s),shapeAt(nf,s),fract(p))*u_Framing.w;
 vec3 light=mix(lightAt(f,s),lightAt(nf,s),fract(p))*u_Framing.w;
 impulse(u_Event0,s,disp,light);impulse(u_Event1,s,disp,light);impulse(u_Event2,s,disp,light);
 // Responsive fallback if the native scripting bridge is unavailable.
 if(u_Drive.x<.001 && rawBass>.02){
  float a=150.0+floor(mod(g_Time*26.0,36.0));
  float force=.42*rawBass;
  disp+=shapeAt(a,s)*force;light+=lightAt(a,s)*force;
 }
 vec2 coord=clamp(s-disp.xy/vec2(1672.0,941.0),vec2(.001,.001),vec2(.999,.999));
 vec3 c=texture(g_Texture1,coord*g_Texture1Resolution.zw/g_Texture1Resolution.xy).rgb;
 float m=clamp((c.r-c.b-7.0/255.0)*4.845,0.0,1.0),grain=clamp((c.g-2.0/255.0)*10.455,0.0,1.0);
 c=c*(1.0+light.x+light.z*m+light.y*.014)+vec3(1.0,.878,.736)*(light.y*grain/255.0);
 float seam=smoothstep(.005,.15,abs(u.x-.5));
 float vign=mix(.48,1.0,smoothstep(0.0,.22,u.y))*(1.0-.39*smoothstep(.75,1.0,u.y));
 return max(c,vec3(0.0,0.0,0.0))*seam*vign;
}
vec3 raysAt(vec2 p){
 vec2 u=(p-vec2(437.0,100.0))/vec2(802.0,800.0);
 return texture(g_Texture6,clamp(u,0.0,1.0)*g_Texture6Resolution.zw/g_Texture6Resolution.xy).rgb;
}
float stereoBand(float n,float side){
 // Constant loop bounds and float arithmetic are portable to GLES.
 float y=0.0;float f=0.0;
 for(int i=0;i<16;i++){ y+=max(0.0,1.0-abs(n-f))*mix(g_AudioSpectrum16Left[i],g_AudioSpectrum16Right[i],side);f+=1.0; }
 return clamp(y*u_Framing.z,0.0,1.0);
}
vec3 crown(vec2 p,vec2 dir,float rad,float hit,float accent,float level){
 float theta=atan(abs(dir.x),-dir.y);
 float side=step(0.0,dir.x),band=stereoBand(min(14.99,theta*5.74),side);
 float local=min(1.38,.74*band+.47*hit+.24*accent+.09*level);
 float gap=rad-232.45,blend=1.0-smoothstep(2.28,2.75,theta);
 float stretch=1.0+blend*(.626+.84*local-1.0);
 float cap=110.0+10.0*pow(sin(theta),2.0),sampleR=rad;
 if(gap>0.0){float d=1.0+max(0.0,.99*stretch-.93)*pow(gap/cap,2.0);sampleR=232.45+gap*d/max(.18,stretch);}
 vec2 loc=vec2(837.484,496.815)+(dir/vec2(1.0,1.01823))*(sampleR/max(rad,.01));
 vec3 q=raysAt(loc);
 float vis=(1.0-smoothstep(cap-12.0,cap+3.0,gap))*smoothstep(149.0,157.0,p.y);
 float id=smoothstep(0.0,6.0,gap);
 vec3 ray=q*(.97+.03*smoothstep(.3,1.0,local))*(1.0-id*.15*(1.0-min(1.0,local)));
 float flare=smoothstep(5.0/255.0,84.0/255.0,q.r)*min(1.0,local*.69)*mix(.36,1.0,id);
 ray+=(vec3(1.0,1.0,247.0/255.0)-ray)*flare*vec3(.48,.433,.294);
 if(gap>0.0&&blend>.001){
  float sector=theta*104.0/3.14159265,j=floor(sector),seed=fract((j+1.0)*.618034+side*.317);
  float f=stereoBand(mod(j*3.0+floor(j*.22),15.0),side);
  float drive=min(1.25,.79*f+.39*hit+.35*accent+.08*level);
  float lateral=abs(fract(sector)-.48)*(rad*.030208);
  float len=3.5+(17.0+62.0*seed*seed)*drive;
  float w=(1.0-smoothstep(3.0,len,gap))*drive*blend*smoothstep(.1,2.0,gap);
  float needle=(exp(-pow(lateral/(.57+.332*drive),2.0))+.075*exp(-pow(lateral/2.17,2.0)))*w;
  ray+=max(vec3(0.0,0.0,0.0),vec3(1.0,215.0/255.0,140.0/255.0)-ray)*needle*.95;
 }
 return clamp(ray*vis,0.0,1.0);
}
vec2 cardUV(vec2 p){return (p-vec2(437.0,100.0))/vec2(802.0,800.0);}
vec3 fields(vec2 p){return texture(g_Texture5,clamp(cardUV(p),0.0,1.0)*g_Texture5Resolution.zw/g_Texture5Resolution.xy).rgb;}
vec4 tearTile(float frame,vec2 u){
 vec2 tile=vec2(mod(frame,12.0),floor(frame/12.0));
 vec2 p=tile*vec2(256.0,288.0)+clamp(u,0.0,1.0)*vec2(255.0,287.0)+vec2(.5,.5);
 return texture(g_Texture8,p*g_Texture8Resolution.zw/vec2(3072.0,2880.0)/g_Texture8Resolution.xy);
}
float smSquare(float x){return x*x;}
vec4 head(vec2 p,float hit,float eye,float accent){
 float t=(mod(g_Time,29.0)-8.0)/3.05;
 float red=smoothstep(0.0,.155,t)*(1.0-smoothstep(.77,1.0,t));
 float tug=exp(-smSquare((t-.265)/.104))+.73*exp(-smSquare((t-.52)/.066))+1.09*exp(-smSquare((t-.716)/.11));
 float shake=red*(.18+.82*tug);
 vec2 strain=vec2(red*tug*3.3+shake*(3.8*sin(104.0*t)+2.4*sin(157.0*t)),-red*tug*14.0+shake*(3.1*sin(93.0*t)+1.8*sin(139.0*t)));
 float a=red*.056*sin(15.0*t)+shake*.021*sin(84.0*t);
 vec2 q=p-strain-vec2(840.2,600.0);
 float c=cos(a),sn=sin(a);
 vec2 posed=vec2(q.x*c+q.y*sn,-q.x*sn+q.y*c)+vec2(840.2,600.0);
 vec2 offset=posed-vec2(840.2,503.0);float d=.057*hit;
 vec3 prop=fields(posed-offset*(.79*d));
 float relief=.65+prop.r*(255.0/575.0);
 vec2 coord=posed-offset*(relief*d)-(prop.r-.42)*strain*.58;
 prop=fields(coord);vec2 uv=cardUV(coord);
 vec4 m=texture(g_Texture4,clamp(uv,0.0,1.0)*g_Texture4Resolution.zw/g_Texture4Resolution.xy);
 if(m.a<=.001 || uv.x<0.0 || uv.y<0.0 || uv.x>1.0 || uv.y>1.0)return vec4(0.0,0.0,0.0,0.0);
 float glint=min(1.6,.70*eye+.30*hit),narrow=pow(max(0.0,prop.g),1.0/.324);
 float dark=(1.0-min(1.0,glint))*(.057*narrow+.157*prop.g);
 vec3 face=m.rgb*(1.0-vec3(.65,1.16,1.77)*dark);
 float shine=(41.0*narrow+23.0*prop.g)*glint/255.0;
 face+=vec3(1.0,.69,.29)*shine;
 float metal=smoothstep(447.0,469.0,coord.y)*prop.b*min(1.0,.70*accent+.30*hit);
 face+=vec3(.98,.77,.34)*(17.5/255.0)*metal;
 vec2 tearUV=(coord-vec2(723.0,409.0))*1.05/vec2(256.0,288.0);
 if(tearUV.x>=0.0&&tearUV.x<=1.0&&tearUV.y>=0.0&&tearUV.y<=1.0){
  float tframe=mod(g_Time,12.0)*10.0,tf=floor(tframe);
  vec4 liquid=mix(tearTile(tf,tearUV),tearTile(mod(tf+1.0,120.0),tearUV),fract(tframe));
  face=mix(face,liquid.rgb,liquid.a*m.a);
 }
 float v=prop.g,h=smoothstep(.85,.99,m.r)*smoothstep(.32,.86,v),hot=h*smoothstep(.64,.98,m.g);
 vec3 scarlet=vec3(min(1.0,m.r+.41*v+.18*h),m.g*mix(.57,.055,h)+.46*hot*hot,m.b*mix(.55,.09,h)+.24*hot*hot);
 return vec4(clamp(mix(face,scarlet,red*min(1.0,v*.95+h)),0.0,1.0),m.a);
}
vec3 water(vec2 p,float hit,float tide){
 float z=(p.y-816.0)/36.0,drop=clamp(-z,0.0,1.0),swell=.74*tide+.26*hit;
 float travel=(.31+1.53*swell)*smoothstep(-.09,.35,z)*(1.0-smoothstep(.74,1.12,z));
 float wave=sin(z*21.0-4.0*g_Time)+.55*sin(49.0*z-7.0*g_Time),refr=sin(z*17.0-5.0*g_Time+.047*p.x);
 float u=p.x-(p.x-838.0)*(.022*swell+.020*drop*hit)-travel*(wave*1.45+refr);
 float v=p.y+(swell*1.95+.55*hit)*drop-travel*refr*.362;
 vec2 pos=cardUV(vec2(u,v));
 return texture(g_Texture7,clamp(pos,0.0,1.0)*g_Texture7Resolution.zw/g_Texture7Resolution.xy).rgb*(1.0+.145*swell+.121*travel*refr);
}
void main(){
 vec2 u=clamp(v_TexCoord*g_Texture0Resolution.xy/max(g_Texture0Resolution.zw,vec2(1.0,1.0)),0.0,1.0);
 float low=0.0,mid=0.0,all=0.0;
 float fi=0.0;
 for(int i=0;i<16;i++){float x=clamp(max(g_AudioSpectrum16Left[i],g_AudioSpectrum16Right[i])*u_Framing.z,0.0,1.0);low=max(low,x*(1.0-step(3.0,fi)));mid+=x*step(3.0,fi)*(1.0-step(10.0,fi))/7.0;all=max(all,x);fi+=1.0;}
 float hit=max(u_Drive.x,.35*low),eye=max(u_Drive.y,.68*mid+.25*low),tide=max(u_Drive.z,.38*low),accent=max(u_Drive.w,.28*all);
 vec3 bg=silk(u,low);
 vec2 p=(u*u_Layout.xy-u_Layout.zw)/u_Framing.x+vec2(837.484,496.815);
 vec2 dir=(p-vec2(837.484,496.815))*vec2(1.0,1.01823);float rad=length(dir);
 if(rad>225.0 && rad<360.0){vec3 r=crown(p,dir,rad,hit,accent,all);bg=bg+r*(1.0-bg);}
 if(rad<318.0 && p.y>192.0 && p.y<787.0){vec4 h=head(p,hit,eye,accent);bg=mix(bg,h.rgb,h.a);}
 if(p.x>636.0 && p.x<1039.0 && p.y>758.0 && p.y<863.0){vec3 w=clamp(water(p,hit,tide),0.0,1.0);bg=bg+w*(1.0-bg);}
 fragColor=vec4(clamp(bg,0.0,1.0),1.0);
}
