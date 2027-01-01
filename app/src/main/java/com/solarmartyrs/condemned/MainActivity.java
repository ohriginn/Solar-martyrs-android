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
  int p=(int)(20*getResources().getDisplayMetrics().density);
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(0xff10100e);
  LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);l.setPadding(p,p*2,p,p*2);l.setBackgroundColor(0xff10100e);scroll.addView(l);
  ImageView im=new ImageView(this);im.setImageResource(R.drawable.thumbnail);im.setScaleType(ImageView.ScaleType.FIT_CENTER);l.addView(im,new LinearLayout.LayoutParams(-1,p*9));
  TextView t=new TextView(this);t.setText("SOLAR MARTYRS\nCONDEMNED");t.setTextSize(23);t.setTextColor(0xffe8c989);t.setGravity(Gravity.CENTER);l.addView(t);
  TextView d=new TextView(this);d.setText("A new compact Fold design with on-device audio reactions.");d.setTextColor(Color.LTGRAY);d.setGravity(Gravity.CENTER);d.setPadding(0,p/2,0,p/2);l.addView(d);
  Button audio=new Button(this);audio.setText("Enable audio reactivity");audio.setOnClickListener(v->{if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},42);else Toast.makeText(this,"Audio permission already enabled",Toast.LENGTH_SHORT).show();});l.addView(audio,new LinearLayout.LayoutParams(-1,-2));
  Button apply=new Button(this);apply.setText("Preview and apply wallpaper");apply.setOnClickListener(v->{Intent i=new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);i.putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,new ComponentName(this,MartyrService.class));try{startActivity(i);}catch(Exception ex){startActivity(new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER));}});l.addView(apply,new LinearLayout.LayoutParams(-1,-2));
  addScreen(l,"Cover screen","cover",31);addScreen(l,"Unfolded screen","inner",38);
  Button reset=new Button(this);reset.setText("Reset composition settings");reset.setOnClickListener(v->{SharedPreferences.Editor ed=getSharedPreferences("wallpaper",MODE_PRIVATE).edit();for(String prefix:new String[]{"cover","inner"})for(String suffix:new String[]{"VeilV4","RelicV4","CenterV4"})ed.remove(prefix+suffix);ed.apply();recreate();});l.addView(reset);
  setContentView(scroll);
 }
 private void addScreen(LinearLayout l,String label,String prefix,int center){
  TextView title=new TextView(this);title.setText(label);title.setTextSize(19);title.setTextColor(0xffe8c989);title.setPadding(0,20,0,6);l.addView(title);
  addSlider(l,"Centerpiece size",prefix+"RelicV4",60,135,100);
  addSlider(l,"Vertical position",prefix+"CenterV4",22,60,center);
  addSlider(l,"Background zoom",prefix+"VeilV4",100,140,100);
 }
 private void addSlider(LinearLayout layout,String name,String key,int min,int max,int defaultPercent){
  SharedPreferences prefs=getSharedPreferences("wallpaper",MODE_PRIVATE);int selected=Math.max(min,Math.min(max,Math.round(prefs.getFloat(key,defaultPercent/100f)*100)));
  TextView label=new TextView(this);label.setTextColor(Color.LTGRAY);label.setText(name+"  •  "+selected+"%");layout.addView(label);
  SeekBar bar=new SeekBar(this);bar.setMax(max-min);bar.setProgress(selected-min);layout.addView(bar,new LinearLayout.LayoutParams(-1,-2));bar.setContentDescription(name);
  bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onProgressChanged(SeekBar b,int n,boolean user){label.setText(name+"  •  "+(n+min)+"%");if(user)prefs.edit().putFloat(key,(n+min)/100f).apply();}public void onStartTrackingTouch(SeekBar b){}public void onStopTrackingTouch(SeekBar b){}});
 }
}
