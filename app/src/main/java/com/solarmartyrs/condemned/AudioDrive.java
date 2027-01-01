package com.solarmartyrs.condemned;
import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.audiofx.Visualizer;
import android.os.SystemClock;
import android.util.Log;
import java.util.Arrays;

final class AudioDrive {
 static class Event {int shape;float age,gain;Event(int s,float g){shape=s;gain=g;}}
 final Context context; Visualizer visualizer;byte[] fft;long retry=0;
 final float[] bins=new float[64],shaderBands=new float[16],hist=new float[18],maxima=new float[18],slow=new float[18];
 final int[] ranges={0,1,2,3,4,5,7,9,11,14,17,21,25,30,36,43,50,57,64};
 final Event[] events=new Event[3];
 float hit,eye,tide,accent,peak=.000001f,flash,base,carry,lowHold,floor,subPeak,previous,release,cooldown,countdown,midState,shaderPeak=.001f;int slot;
 AudioDrive(Context c){context=c;}
 static float clip(float x){return Math.max(0,Math.min(1,x));}
 static float exp(float x){return (float)Math.exp(x);}
 static float mix(float a,float b,float t){return a+(b-a)*t;}
 void close(){if(visualizer!=null){try{visualizer.setEnabled(false);visualizer.release();}catch(Exception ignored){}visualizer=null;}fft=null;retry=0;Arrays.fill(bins,0);Arrays.fill(shaderBands,0);}
 void capture(){
  Arrays.fill(bins,0);long now=SystemClock.elapsedRealtime();
  if(visualizer==null&&now>=retry&&context.checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED){retry=now+5000;try{
   visualizer=new Visualizer(0);int[] range=Visualizer.getCaptureSizeRange();int size=Math.min(1024,range[1]);visualizer.setCaptureSize(Math.max(size,range[0]));visualizer.setScalingMode(Visualizer.SCALING_MODE_AS_PLAYED);fft=new byte[visualizer.getCaptureSize()];visualizer.setEnabled(true);
  }catch(Exception ex){Log.w("SolarMartyrs","Device audio output mix unavailable",ex);close();retry=now+5000;}}
  if(visualizer==null||fft==null)return;try{
   if(visualizer.getFft(fft)!=Visualizer.SUCCESS)return;float sampling=visualizer.getSamplingRate()/1000f;
   if(sampling<=0)return;int n=fft.length;for(int i=0;i<64;i++){
    double lo=30*Math.pow(18000.0/30,i/64.0),hi=30*Math.pow(18000.0/30,(i+1)/64.0);
    int l=Math.max(1,Math.round((float)(lo*n/sampling))),r=Math.min(n/2-1,Math.max(l,Math.round((float)(hi*n/sampling))));
    float m=0;for(int k=l;k<=r&&2*k+1<n;k++)m=Math.max(m,(float)Math.hypot(fft[2*k],fft[2*k+1])/181f);
    bins[i]=Math.max(0,(m-.007f));
   }
  }catch(Exception ex){close();retry=now+5000;}
 }
 void step(float dt){
  capture();float max=0;for(float b:bins)max=Math.max(max,b);peak=Math.max(.0000012f,Math.max(max,peak*exp(-.62f*dt)));
  shaderPeak=Math.max(.035f,Math.max(max,shaderPeak*exp(-.8f*dt)));for(int i=0;i<16;i++){float m=0;for(int j=4*i;j<4*i+4;j++)m=Math.max(m,bins[j]);shaderBands[i]=clip(m/shaderPeak);}
  float kick=0,edge=0,sum=0,low=0,mid=0,flux=0,fluxSum=0,raw=0;
  float speed=1-exp(-dt*4.6f),memory=exp(-dt*6.2f);
  for(int j=0;j<18;j++){float m=0;for(int k=ranges[j];k<ranges[j+1];k++)m=Math.max(m,bins[k]);
   maxima[j]=Math.max(Math.max(maxima[j]*exp(-.55f*dt),m),Math.max(peak*(j<4?.075f:.012f),.0000008f));float z=clip((m-.0000001f)/maxima[j]);float attack=Math.max(0,z-hist[j]);hist[j]=Math.max(z,hist[j]*memory);
   if(j<4){kick=Math.max(kick,attack);low=Math.max(low,z*(1-.045f*j));}if(j>=4&&j<11)mid+=(float)Math.sqrt(z)/7;
   edge=Math.max(edge,attack);sum+=attack;if(j==0)raw=m;if(j==1)raw=Math.max(raw,m*.29f);
   float f=clip((z-slow[j])*1.65f);slow[j]=mix(slow[j],z,speed);flux=Math.max(flux,f);fluxSum+=2*f;
  }
  flash=Math.max(clip(.79f*kick+.55f*edge+.042f*sum),flash*exp(-dt/.09f));lowHold=Math.max(low,lowHold*exp(-dt*19));float onset=clip((lowHold-.87f*base-.013f)*1.72f);base=mix(base,lowHold,speed);carry=Math.max(onset,carry*exp(-dt*9.8f));hit=mix(hit,carry,1-exp(-dt*(carry>hit?57:31)));
  midState=mix(midState,mid,1-exp(-dt*20));eye=mix(eye,clip(.97f*midState+.68f*hit),1-exp(-dt*20));tide=Math.max(tide*exp(-dt*3.6f),hit);accent=Math.max(accent*exp(-dt*10),clip(flux*.81f+fluxSum*.019f));
  subPeak=Math.max(Math.max(peak*.30f,subPeak*exp(-.39f*dt)),Math.max(raw,.0000011f));float sub=clip((raw-.0000001f)/subPeak),rising=sub-.84f*floor,transientValue=Math.max(sub-previous,sub-release);
  cooldown-=dt;countdown-=dt;for(int i=0;i<3;i++)if(events[i]!=null&&(events[i].age+=dt)>1.16f)events[i]=null;
  if(cooldown<=0&&sub>.23f&&rising>.205f&&transientValue>.105f&&raw>Math.max(.00000015f,peak*.114f)){if(countdown<-6.2f)slot=0;events[2]=events[1];events[1]=events[0];events[0]=new Event(slot++%5,Math.min(1,.30f+.73f*sub+.28f*transientValue));countdown=0;cooldown=.215f;}
  Event e=events[0];if(e!=null){if(e.age<=.09f)e.gain=Math.max(e.gain,Math.min(1,sub*1.04f));float force=e.gain*(.84f+.16f*clip(e.age/.036f))*exp(-(float)Math.pow(Math.max(0,e.age-.10f)*5.15f,1.63));eye=clip(eye+Math.max(force-hit,0)*.25f);hit=Math.max(hit,force);tide=Math.max(tide,force);}
  previous=sub;release=Math.max(sub,release*exp(-dt*7));floor=mix(floor,sub,1-exp(-dt*4.5f));accent=Math.max(accent,flash);
 }
}
