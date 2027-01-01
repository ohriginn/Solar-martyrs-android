package com.solarmartyrs.condemned;
import android.service.wallpaper.WallpaperService;
import android.view.SurfaceHolder;
import android.os.*;
import android.util.Log;
import android.opengl.*;
import android.graphics.*;
import java.io.*;
import java.nio.*;
import java.util.*;
import static android.opengl.GLES30.*;

public class MartyrService extends WallpaperService {
 @Override public Engine onCreateEngine(){return new MartyrEngine();}
 private class MartyrEngine extends Engine {
  final HandlerThread worker=new HandlerThread("Condemned-GL");
  Handler h; Renderer renderer; boolean visible,ready; int w,hgt;
  final Runnable tick=new Runnable(){public void run(){
   if(!visible||!ready||renderer==null)return;
   long a=SystemClock.uptimeMillis();try{renderer.draw();}catch(Exception ex){Log.e("SolarMartyrs","Render failure",ex);ready=false;return;}
   h.postDelayed(this,Math.max(2,33-(SystemClock.uptimeMillis()-a)));
  }};
  @Override public void onCreate(SurfaceHolder holder){super.onCreate(holder);worker.start();h=new Handler(worker.getLooper());setOffsetNotificationsEnabled(false);setTouchEventsEnabled(false);}
  @Override public void onSurfaceChanged(SurfaceHolder holder,int f,int width,int height){super.onSurfaceChanged(holder,f,width,height);h.post(()->{h.removeCallbacks(tick);try{
   if(renderer!=null)renderer.release();renderer=new Renderer();w=width;hgt=height;renderer.init(holder,width,height);ready=true;renderer.draw();if(visible)h.post(tick);
  }catch(Exception ex){Log.e("SolarMartyrs","Surface init failed",ex);ready=false;if(renderer!=null){renderer.release();renderer=null;}}});}
  @Override public void onVisibilityChanged(boolean v){super.onVisibilityChanged(v);h.post(()->{visible=v;h.removeCallbacks(tick);if(v&&ready)h.post(tick);else if(renderer!=null)renderer.audio.close();});}
  @Override public void onSurfaceRedrawNeeded(SurfaceHolder holder){super.onSurfaceRedrawNeeded(holder);h.post(()->{if(ready&&renderer!=null&&!visible)renderer.draw();});}
  @Override public void onSurfaceDestroyed(SurfaceHolder holder){if(h!=null){java.util.concurrent.CountDownLatch latch=new java.util.concurrent.CountDownLatch(1);h.post(()->{try{ready=false;h.removeCallbacks(tick);if(renderer!=null){renderer.release();renderer=null;}}finally{latch.countDown();}});try{latch.await(2,java.util.concurrent.TimeUnit.SECONDS);}catch(InterruptedException ex){Thread.currentThread().interrupt();}}super.onSurfaceDestroyed(holder);}
  @Override public void onDestroy(){if(h!=null){h.post(()->{ready=false;h.removeCallbacks(tick);if(renderer!=null){renderer.release();renderer=null;}worker.quitSafely();});}super.onDestroy();}
 }
 private class Renderer {
  EGLDisplay display=EGL14.EGL_NO_DISPLAY; EGLContext context=EGL14.EGL_NO_CONTEXT; EGLSurface surface=EGL14.EGL_NO_SURFACE;
  int prog,vao,vbo,width,height; boolean cover; int[] textures=new int[2]; long start,last;
  final HashMap<String,Integer> uniforms=new HashMap<>(); final AudioDrive audio=new AudioDrive(MartyrService.this);
  String vertex="#version 300 es\nlayout(location=0) in vec2 p;out vec2 v_TexCoord;void main(){gl_Position=vec4(p,0.0,1.0);v_TexCoord=vec2((p.x+1.0)*0.5,(1.0-p.y)*0.5);}";
  String read(String name)throws IOException{try(InputStream stream=getAssets().open(name)){ByteArrayOutputStream b=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;while((n=stream.read(buf))!=-1)b.write(buf,0,n);return b.toString("UTF-8");}}
  int compile(int type,String src){int s=glCreateShader(type);glShaderSource(s,src);glCompileShader(s);int[] ok=new int[1];glGetShaderiv(s,GL_COMPILE_STATUS,ok,0);if(ok[0]==0)throw new IllegalStateException(glGetShaderInfoLog(s));return s;}
  int loc(String name){Integer u=uniforms.get(name);if(u==null){u=glGetUniformLocation(prog,name);uniforms.put(name,u);}return u;}
  void v4(String name,float a,float b,float c,float d){glUniform4f(loc(name),a,b,c,d);}
  void init(SurfaceHolder holder,int width,int height)throws IOException{
   this.width=width;this.height=height;cover=(float)width/height<.64f;
   display=EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);int[] versions=new int[2];if(!EGL14.eglInitialize(display,versions,0,versions,1))throw new IllegalStateException("EGL initialize");
   int[] attrib={EGL14.EGL_RENDERABLE_TYPE,0x40,EGL14.EGL_SURFACE_TYPE,EGL14.EGL_WINDOW_BIT,EGL14.EGL_RED_SIZE,8,EGL14.EGL_GREEN_SIZE,8,EGL14.EGL_BLUE_SIZE,8,EGL14.EGL_ALPHA_SIZE,8,EGL14.EGL_NONE};
   EGLConfig[] configs=new EGLConfig[1];int[] n=new int[1];if(!EGL14.eglChooseConfig(display,attrib,0,configs,0,1,n,0)||n[0]==0)throw new IllegalStateException("No GLES3 config");
   context=EGL14.eglCreateContext(display,configs[0],EGL14.EGL_NO_CONTEXT,new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION,3,EGL14.EGL_NONE},0);
   surface=EGL14.eglCreateWindowSurface(display,configs[0],holder,new int[]{EGL14.EGL_NONE},0);
   if(!EGL14.eglMakeCurrent(display,surface,surface,context))throw new IllegalStateException("EGL current");
   EGL14.eglSwapInterval(display,1);
   int a=compile(GL_VERTEX_SHADER,vertex),b=compile(GL_FRAGMENT_SHADER,read("scene.frag"));prog=glCreateProgram();glAttachShader(prog,a);glAttachShader(prog,b);glLinkProgram(prog);glGetProgramiv(prog,GL_LINK_STATUS,n,0);if(n[0]==0)throw new IllegalStateException(glGetProgramInfoLog(prog));glDeleteShader(a);glDeleteShader(b);glUseProgram(prog);
   glGenVertexArrays(1,n,0);vao=n[0];glBindVertexArray(vao);glGenBuffers(1,n,0);vbo=n[0];glBindBuffer(GL_ARRAY_BUFFER,vbo);
   FloatBuffer data=ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder()).asFloatBuffer();data.put(new float[]{-1,-1,1,-1,-1,1,1,1}).position(0);glBufferData(GL_ARRAY_BUFFER,32,data,GL_STATIC_DRAW);glEnableVertexAttribArray(0);glVertexAttribPointer(0,2,GL_FLOAT,false,0,0);
   String[] names={cover?"veil-cover.png":"veil-unfolded.png","relic.png"};
   String[] samplers={"u_Veil","u_Relic"};
   glGenTextures(2,textures,0);
   for(int i=0;i<2;i++){glActiveTexture(GL_TEXTURE0+i);glBindTexture(GL_TEXTURE_2D,textures[i]);
    glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_LINEAR);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_LINEAR);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,GL_CLAMP_TO_EDGE);glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,GL_CLAMP_TO_EDGE);
    BitmapFactory.Options opt=new BitmapFactory.Options();opt.inScaled=false;opt.inPremultiplied=false;opt.inPreferredConfig=Bitmap.Config.ARGB_8888;
    Bitmap bmp;try(InputStream stream=getAssets().open(names[i])){bmp=BitmapFactory.decodeStream(stream,null,opt);}
    if(bmp==null)throw new IOException(names[i]);GLUtils.texImage2D(GL_TEXTURE_2D,0,bmp,0);bmp.recycle();
    glUniform1i(loc(samplers[i]),i);
   }
   glUniform1f(loc("u_Aspect"),(float)width/height);
   glViewport(0,0,width,height);start=last=SystemClock.elapsedRealtime();
  }
  void draw(){if(surface==EGL14.EGL_NO_SURFACE)return;long now=SystemClock.elapsedRealtime();float dt=Math.max(.001f,Math.min(.1f,(now-last)*.001f));last=now;audio.step(dt);
   glUseProgram(prog);glBindVertexArray(vao);
   android.content.SharedPreferences prefs=getSharedPreferences("wallpaper",MODE_PRIVATE);
   String prefix=cover?"cover":"inner";
   float zoom=prefs.getFloat(prefix+"VeilV4",1f);
   float size=prefs.getFloat(prefix+"RelicV4",1f);
   float center=prefs.getFloat(prefix+"CenterV4",cover?.310f:.38f);
   glUniform1f(loc("u_BackgroundZoom"),Math.max(1f,Math.min(1.4f,zoom)));
   glUniform1f(loc("u_RelicScale"),(cover?1f:.86f)*Math.max(.60f,Math.min(1.35f,size)));
   glUniform1f(loc("u_CenterY"),Math.max(.22f,Math.min(.60f,center)));
   glUniform1f(loc("u_Time"),(now-start)*.001f);
   v4("u_Drive",audio.hit,audio.eye,audio.tide,audio.accent);
   for(int i=0;i<3;i++){AudioDrive.Event e=audio.events[i];v4("u_Event"+i,e==null?0:e.shape,e==null?2:e.age,e==null?0:e.gain,0);}
   glUniform1fv(loc("u_Bands[0]"),16,audio.shaderBands,0);
   glDrawArrays(GL_TRIANGLE_STRIP,0,4);if(!EGL14.eglSwapBuffers(display,surface))throw new IllegalStateException("Swap failed "+EGL14.eglGetError());
  }
  void release(){audio.close();if(display!=EGL14.EGL_NO_DISPLAY){if(context!=EGL14.EGL_NO_CONTEXT&&surface!=EGL14.EGL_NO_SURFACE){EGL14.eglMakeCurrent(display,surface,surface,context);glDeleteTextures(2,textures,0);glDeleteProgram(prog);glDeleteBuffers(1,new int[]{vbo},0);glDeleteVertexArrays(1,new int[]{vao},0);}
   EGL14.eglMakeCurrent(display,EGL14.EGL_NO_SURFACE,EGL14.EGL_NO_SURFACE,EGL14.EGL_NO_CONTEXT);if(surface!=EGL14.EGL_NO_SURFACE)EGL14.eglDestroySurface(display,surface);if(context!=EGL14.EGL_NO_CONTEXT)EGL14.eglDestroyContext(display,context);EGL14.eglTerminate(display);}
   display=EGL14.EGL_NO_DISPLAY;surface=EGL14.EGL_NO_SURFACE;context=EGL14.EGL_NO_CONTEXT;
  }
 }
}
