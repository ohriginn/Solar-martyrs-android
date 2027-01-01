package com.solarmartyrs.condemned;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.*;
public class MainActivity extends Activity {
 @Override public void onCreate(Bundle b){super.onCreate(b);
  LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);l.setGravity(Gravity.CENTER);int p=(int)(24*getResources().getDisplayMetrics().density);l.setPadding(p,p,p,p);l.setBackgroundColor(0xff10100e);
  ImageView im=new ImageView(this);im.setImageResource(R.drawable.thumbnail);im.setScaleType(ImageView.ScaleType.FIT_CENTER);l.addView(im,new LinearLayout.LayoutParams(-1,0,1));
  TextView t=new TextView(this);t.setText("SOLAR MARTYRS\nCONDEMNED");t.setTextSize(24);t.setTextColor(0xffe8c989);t.setGravity(Gravity.CENTER);l.addView(t);
  TextView d=new TextView(this);d.setText("Center Fold edition • live animated wallpaper\nAllow audio access for music-reactive effects. No audio is stored or sent anywhere.");d.setTextColor(Color.LTGRAY);d.setGravity(Gravity.CENTER);d.setPadding(0,p/2,0,p/2);l.addView(d);
  addZoom(l,"Cover background zoom","coverZoomV3",100);
  addZoom(l,"Unfolded background zoom","unfoldedZoomV3",100);
  Button audio=new Button(this);audio.setText("Enable audio reactivity");audio.setOnClickListener(v->{if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},42);else Toast.makeText(this,"Audio permission already enabled",Toast.LENGTH_SHORT).show();});l.addView(audio,new LinearLayout.LayoutParams(-1,-2));
  Button apply=new Button(this);apply.setText("Preview and apply wallpaper");apply.setOnClickListener(v->{Intent i=new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,new ComponentName(this,MartyrService.class));try{startActivity(i);}catch(Exception ex){startActivity(new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER));}});l.addView(apply,new LinearLayout.LayoutParams(-1,-2));setContentView(l);
 }
 private void addZoom(LinearLayout layout,String name,String key,int defaultPercent){
  SharedPreferences prefs=getSharedPreferences("wallpaper",MODE_PRIVATE);
  int selected=Math.max(100,Math.min(140,Math.round(prefs.getFloat(key,defaultPercent/100f)*100)));
  TextView label=new TextView(this);label.setTextColor(0xffe8c989);label.setText(name+"  •  "+selected+"%");layout.addView(label);
  SeekBar bar=new SeekBar(this);bar.setMax(40);bar.setProgress(selected-100);layout.addView(bar,new LinearLayout.LayoutParams(-1,-2));
  bar.setContentDescription(name+" scale");
  bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
   public void onProgressChanged(SeekBar b,int n,boolean user){label.setText(name+"  •  "+(n+100)+"%");if(user)prefs.edit().putFloat(key,(n+100)/100f).apply();}
   public void onStartTrackingTouch(SeekBar b){}
   public void onStopTrackingTouch(SeekBar b){}
  });
 }
}
