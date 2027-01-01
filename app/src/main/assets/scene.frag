#version 300 es
precision highp float;
precision highp int;
in vec2 v_TexCoord;
out vec4 fragColor;
uniform sampler2D u_Scene;
uniform float u_Time,u_Aspect,u_ArtAspect,u_Motion,u_Intensity,u_Cover;
uniform vec4 u_Drive,u_Event0,u_Event1,u_Event2;
uniform float u_Bands[16];
const float TAU=6.28318530718;
const vec3 GOLD=vec3(1.0,.68,.20);
float bell(float x){return exp(-x*x);}
float spectrum(float v){
 float b=0.0;
 for(int i=0;i<16;i++) b+=max(0.0,1.0-abs(float(i)-v))*u_Bands[i];
 return clamp(b,0.0,1.0);
}
float impulse(float distance,vec4 e){
 if(e.z<.001||e.y>1.16)return 0.0;
 float front=distance-.18-e.y*.72;
 return e.z*bell(front/.15)*sin(front*26.0)*exp(-e.y*1.6);
}
// A local pressure field moves the satin over each trapped soul, without
// moving a whole head sprite or shaking the foreground.
void soul(vec2 q,vec2 pos,vec2 size,float phase,float speed,inout vec2 flow,inout float shade){
 vec2 p=(q-pos)/size;
 float w=exp(-dot(p,p)*1.25);
 float cycle=.5+.5*sin(u_Time*speed+phase);
 float pressure=smoothstep(.18,.92,cycle)*2.0-1.0;
 flow-=w*(q-pos)*(.105*pressure);
 flow+=w*vec2(.0035*sin(u_Time*speed+phase+.8),.004*cos(u_Time*speed+phase));
 float jaw=exp(-dot((p-vec2(.0,.38))*vec2(1.7,2.5),(p-vec2(.0,.38))*vec2(1.7,2.5)));
 flow.y-=jaw*.0035*sin(u_Time*speed+phase+.6);
 shade+=w*.16*pressure;
}
void main(){
 vec2 uv=v_TexCoord;
 // Crop just enough to preserve the artwork's aspect, never stretch faces.
 vec2 ratio=vec2(min(1.0,u_Aspect/u_ArtAspect),min(1.0,u_ArtAspect/u_Aspect));
 vec2 q=(uv-.5)*ratio+.5;
 bool cover=u_Cover>.5;
 vec2 origin=vec2(.5,cover?.321:.318);
 vec2 rel=(q-origin)*vec2(1.0,1.0/u_ArtAspect);
 float dist=length(rel);
 float haloRadius=cover?.226:.208;
 float protect=1.0-smoothstep(haloRadius*1.10,haloRadius*1.32,dist);
 float splashY=cover?.430:.488;
 protect=max(protect,exp(-pow((q.x-.5)/.105,2.0)-pow((q.y-splashY)/.022,2.0)));
 float inv=1.0-protect;
 float t=u_Time;
 float hit=clamp(u_Drive.x*u_Intensity,0.0,1.5);
 float ripple=impulse(dist,u_Event0)+impulse(dist,u_Event1)+impulse(dist,u_Event2);
 float cloth=u_Motion;
 vec2 flow=vec2(.0055*sin(q.y*13.0+q.x*5.0+t*.66)+.0025*sin(q.y*23.0-t*.42),
                .0060*sin(q.x*8.0-q.y*12.0+t*.49)+.002*sin(q.x*17.0+q.y*9.0-t*.37));
 float shade=.035*sin(q.y*16.0+q.x*7.0+t*.64);
 if(cover){
  soul(q,vec2(.20,.111),vec2(.13,.076),.4,.71,flow,shade);
  soul(q,vec2(.85,.157),vec2(.13,.074),2.7,.83,flow,shade);
  soul(q,vec2(.12,.477),vec2(.14,.071),4.9,.64,flow,shade);
  soul(q,vec2(.79,.565),vec2(.15,.086),1.3,.93,flow,shade);
  soul(q,vec2(.73,.795),vec2(.10,.058),3.8,.53,flow,shade);
 }else{
  soul(q,vec2(.18,.117),vec2(.115,.105),.6,.71,flow,shade);
  soul(q,vec2(.87,.182),vec2(.12,.115),2.7,.83,flow,shade);
  soul(q,vec2(.115,.455),vec2(.13,.109),4.6,.64,flow,shade);
  soul(q,vec2(.83,.527),vec2(.12,.115),1.3,.93,flow,shade);
  soul(q,vec2(.65,.768),vec2(.10,.078),3.8,.53,flow,shade);
 }
 vec2 outward=rel/max(dist,.02)*vec2(1.0,u_ArtAspect);
 flow+=outward*ripple*.006*u_Intensity;
 vec2 s=clamp(q+flow*inv*cloth,vec2(.001),vec2(.999));
 vec3 c=texture(u_Scene,s).rgb;
 c*=1.0+shade*inv*cloth;
 float gold=smoothstep(.065,.30,c.r-c.b)*smoothstep(.022,.14,c.g-c.b)*smoothstep(.15,.65,c.r);
 float angle=atan(rel.y,rel.x);
 float band=spectrum(15.0*abs(sin(angle*.5)));
 float halo=bell((dist-haloRadius*.76)/(haloRadius*.38))*protect;
 float eyeY=cover?.299:.28;
 float eyes=bell((q.y-eyeY)/(cover?.011:.015))*(bell((q.x-.46)/.023)+bell((q.x-.54)/.023));
 float goldLight=gold*(.08*hit+.31*hit*halo+.14*band*halo*u_Intensity+.19*eyes*u_Drive.y*u_Intensity+.14*inv*u_Drive.w*u_Intensity);
 c+=GOLD*goldLight;
 // Small liquid highlights stay confined to the painted splash.
 vec2 sp=(q-vec2(.5,splashY))*vec2(1.0,2.7/u_ArtAspect);
 float rad=length(sp);
 float rippleLight=0.0;
 for(int i=0;i<3;i++){
  float age=fract(t*.49+float(i)/3.0);
  rippleLight+=bell((rad-(.009+age*.048))/.0012)*(1.0-age);
 }
 float pool=bell(sp.y/.045)*bell(sp.x/.075);
 float dropY=splashY-.020+fract(t*.72)*.019;
 float droplet=bell((q.x-.5)/.0015)*bell((q.y-dropY)/.0024);
 c+=GOLD*(pool*rippleLight*(.018+.11*u_Drive.z*u_Intensity)+droplet*(.08+.12*hit));
 fragColor=vec4(clamp(c,0.0,1.0),1.0);
}
