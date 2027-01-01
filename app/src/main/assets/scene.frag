#version 300 es
precision highp float;
precision highp int;
in vec2 v_TexCoord;
out vec4 fragColor;
uniform sampler2D u_Veil;
uniform sampler2D u_Relic;
uniform float u_Time;
uniform float u_Aspect;
uniform float u_CenterY;
uniform float u_RelicScale;
uniform float u_BackgroundZoom;
uniform vec4 u_Drive;
uniform vec4 u_Event0;
uniform vec4 u_Event1;
uniform vec4 u_Event2;
uniform float u_Bands[16];
const float TAU=6.28318530718;
const vec3 GOLD=vec3(1.0,.75,.35);
float hash(float n){return fract(sin(n*127.1+27.43)*43758.5453);}
float bell(float x){return exp(-x*x);}
float ink(float d,float w){return 1.0-smoothstep(w*.65,w*1.65,abs(d));}
float spectrum(float n){
 float b=0.0;
 for(int i=0;i<16;i++) b+=max(0.0,1.0-abs(float(i)-n))*u_Bands[i];
 return clamp(b,0.0,1.0);
}
float pulse(float dist,vec4 e){
 if(e.z<.001||e.y>1.16)return 0.0;
 float front=dist-.14-e.y*.65;
 return e.z*bell(front/.115)*sin(front*34.0+e.x*.77)*exp(-e.y*1.2);
}
vec3 veil(vec2 uv){
 vec2 q=(uv-.5)/u_BackgroundZoom+.5;
 vec2 rel=(uv-vec2(.5,u_CenterY))*vec2(1.0,1.0/u_Aspect);
 float d=length(rel),t=u_Time;
 float hit=clamp(u_Drive.x,0.0,1.0);
 float ripple=pulse(d,u_Event0)+pulse(d,u_Event1)+pulse(d,u_Event2);
 vec2 dir=rel/max(d,.02);
 // Fresh analytic cloth deformation: slow layered currents, local ripples and
 // transient displacement. No old cloth frames, meshes or motion atlases.
 vec2 current=vec2(.008*sin(q.y*9.3+q.x*3.2+t*.63)+.004*sin(q.y*21.0-t*.43),
                   .005*sin(q.x*8.0-q.y*6.0+t*.48)+.003*sin(q.x*19.0+q.y*9.0-t*.39));
 vec2 reaction=dir*vec2(.018,.018*u_Aspect)*ripple;
 reaction+=vec2(.007*sin(q.y*15.0+q.x*8.0-t*2.2),.004*cos(q.x*12.0-q.y*9.0+t*2.0))*hit;
 vec2 s=clamp(q+current+reaction,vec2(.001),vec2(.999));
 vec3 c=texture(u_Veil,s).rgb;
 float gold=clamp((c.r-c.b-.018)*5.2,0.0,1.0);
 float shimmer=.75+.25*sin(q.x*8.0+q.y*13.0-t*.63);
 c*=.93+.05*shimmer+.07*hit;
 c+=GOLD*gold*(.022+.10*hit+.028*u_Drive.w+.036*abs(ripple));
 return clamp(c,0.0,1.0);
}
vec3 halo(vec2 p){
 vec2 h=p+vec2(0.0,.019);
 float r=length(h);if(r>.245)return vec3(0.0);
 float a=atan(h.y,h.x),turn=fract(a/TAU+1.0);
 float hit=clamp(u_Drive.x,0.0,1.0),band=spectrum(15.0*abs(sin(a*.5)));
 float strength=max(hit,.65*band);
 float n=turn*9.0,segment=floor(n),f=fract(n),gap=.047+.047*hash(segment+13.0);
 float arc=smoothstep(gap,gap+.015,f)*(1.0-smoothstep(1.0-gap-.015,1.0-gap,f));
 float n2=turn*13.0+.23,z=fract(n2),id=floor(n2);
 float arc2=smoothstep(.14,.17,z)*(1.0-smoothstep(.79,.84,z))*step(.19,hash(id+32.0));
 float rim=.169;
 float ring=ink(r-rim,.00165)*arc;
 float rim2=ink(r-(rim+.010),.00105)*arc2;
 float aura=bell((r-rim)/.012)*(.045+.055*strength)*(.6+.4*arc);
 float rays=turn*86.0;
 float rs=floor(rays),rf=abs(fract(rays)-.5),seed=hash(rs+72.0);
 float len=.008+.013*seed+.018*strength*(.4+.6*seed);
 float spoke=(1.0-smoothstep(.06,.105,rf))*smoothstep(rim+.013,rim+.017,r)*(1.0-smoothstep(rim+.013+len-.004,rim+.013+len,r));
 spoke*=step(.14,seed)*(.32+.62*strength+.17*seed);
 float bead=0.0;
 float dots=turn*9.0,dx=abs(fract(dots)-.5);
 bead=(1.0-smoothstep(.011,.022,dx))*ink(r-(rim+.018),.0017)*(.35+.4*strength);
 float light=ring*(.72+.24*strength)+rim2*(.35+.31*strength)+spoke+bead+aura;
 return GOLD*light;
}
vec4 relic(vec2 p){
 // Completely stationary geometry. Only the already-painted gold reacts.
 vec2 uv=(p-vec2(0.0,.014))/vec2(.260,.315)+.5;
 if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return vec4(0.0);
 vec4 c=texture(u_Relic,uv);
 float gold=clamp((c.r-c.b-.12)*3.1,0.0,1.0);
 float eyes=bell((uv.y-.322)/.095)*bell((uv.x-.35)/.37);
 float light=gold*(.055*u_Drive.w+.09*u_Drive.x+.26*u_Drive.y*eyes);
 c.rgb=clamp(c.rgb+GOLD*light,0.0,1.0);
 return c;
}
vec3 droplets(vec2 p){
 float x=p.x,y=p.y-.19;
 if(abs(x)>.083||y<-.012||y>.055)return vec3(0.0);
 float hit=u_Drive.z,t=u_Time;
 float rr=length(vec2(x,(y-.036)*2.7));
 float ripple=0.0;
 for(int i=0;i<3;i++){
  float a=fract(t*.65+float(i)*.333);
  float radius=.009+a*.063;
  ripple+=ink(rr-radius,.0009)*(1.0-a)*(.14+.32*hit);
 }
 float falling=0.0;
 for(int i=0;i<2;i++){
  float a=fract(t*.7+float(i)*.5), xx=(float(i)-.5)*.012;
  falling+=bell((x-xx)/.0014)*bell((y-(-.009+a*.038))/.003)*(.35+.45*hit);
 }
 return GOLD*(ripple+falling);
}
void main(){
 vec2 uv=v_TexCoord;
 vec3 bg=veil(uv);
 vec2 p=(uv-vec2(.5,u_CenterY))*vec2(1.0,1.0/u_Aspect)/u_RelicScale;
 vec3 h=halo(p);bg=bg+h*(1.0-bg);
 vec4 m=relic(p);bg=mix(bg,m.rgb,m.a);
 vec3 drops=droplets(p);bg=bg+drops*(1.0-bg);
 fragColor=vec4(clamp(bg,0.0,1.0),1.0);
}
