package id.hukum5;

import android.app.Activity;
import android.content.Context;
import android.net.wifi.WifiManager;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;

/** Layar penuh berisi game. Server lokal menyajikan berkas game dan meneruskan pesan mabar. */
public class Main extends Activity {
  static Server server; // satu per proses, tetap hidup saat layar dibuat ulang
  WebView web;
  WifiManager.MulticastLock lock;

  @Override public void onCreate(Bundle b) {
    super.onCreate(b);
    Window w = getWindow(); w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    try { WindowManager.LayoutParams p = w.getAttributes(); p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1); w.setAttributes(p); } catch (Exception e) { /* Android 8: tanpa poni layar */ }
    if (server == null) { // buka port di luar utas utama, Android melarang jaringan di sana
      final android.content.res.AssetManager am = getApplicationContext().getAssets();
      final Server s = new Server(new Server.Files() { public InputStream open(String p) throws IOException { return am.open("game/" + p); } });
      Thread t = new Thread() { public void run() { try { s.start(); server = s; } catch (IOException e) { /* ditangani di bawah */ } } };
      t.start(); try { t.join(); } catch (InterruptedException e) { }
      if (server == null) android.widget.Toast.makeText(this, "Port 8765 sedang dipakai aplikasi lain. Tutup aplikasi itu lalu buka lagi.", 1).show();
    }
    lock = ((WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE)).createMulticastLock("hukum5"); lock.setReferenceCounted(false);
    web = new WebView(this); web.setBackgroundColor(0xff0d0a14); setContentView(web);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100);
    web.setWebViewClient(new WebViewClient()); web.setWebChromeClient(new WebChromeClient());
    web.loadUrl("http://127.0.0.1:" + Server.PORT + "/");
  }
  @Override public void onWindowFocusChanged(boolean f) { if (f) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override protected void onResume() { super.onResume(); web.onResume(); lock.acquire(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); lock.release(); }
  @Override protected void onDestroy() { super.onDestroy(); web.destroy(); }
  @Override public void onBackPressed() { web.evaluateJavascript("window.__back?__back():false", new ValueCallback<String>() { public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } }); }
}
