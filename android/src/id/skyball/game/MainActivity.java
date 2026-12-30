package id.skyball.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.DatagramSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Shows the game from the APK's own files, full screen, and lends it local sockets. */
public class MainActivity extends Activity implements LanNet.Env {
    /** reserved by Android for app files; requests to it never leave the phone */
    static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
    private WebView web; private LanNet net; private long back;
    private WifiManager.MulticastLock mlock; private WifiManager.WifiLock wlock;

    @SuppressLint({ "SetJavaScriptEnabled", "AddJavascriptInterface" })
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        if (Build.VERSION.SDK_INT >= 28) try { // draw beside the camera cutout
            WindowManager.LayoutParams p = getWindow().getAttributes(); p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1); getWindow().setAttributes(p);
        } catch (Exception e) { /* cosmetic */ }
        WifiManager w = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (w != null) {
            mlock = w.createMulticastLock("skyball"); mlock.setReferenceCounted(false);
            wlock = w.createWifiLock(Build.VERSION.SDK_INT >= 29 ? 4 : 3, "skyball"); wlock.setReferenceCounted(false); // low latency / high performance
        }
        net = new LanNet(this);
        web = new WebView(this); web.setBackgroundColor(0xff0d1b2a); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setLongClickable(false); web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(new View.OnLongClickListener() { public boolean onLongClick(View v) { return true; } });
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false); s.setUseWideViewPort(true); s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebViewClient(new Files()); web.addJavascriptInterface(new Lan(), "SkyLan");
        setContentView(web); immersive();
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(s.getUserAgentString());
        if (m.find() && Integer.parseInt(m.group(1)) < 91) web.loadData("<meta name=viewport content='width=device-width'><body style='background:%230d1b2a;color:%23fff;font:18px sans-serif;padding:32px'><h2>Perlu pembaruan</h2><p>Buka Play Store, cari <b>Android System WebView</b>, lalu perbarui. Setelah itu buka game ini lagi.</p>", "text/html; charset=utf-8", null);
        else web.loadUrl(HOME);
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); immersive(); }
    @Override protected void onDestroy() { net.scan(false); net.stop(); locks(false); web.destroy(); super.onDestroy(); }
    /** the page closes its own screens first; on the first screen a second press leaves */
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.__back&&window.__back())", new ValueCallback<String>() { public void onReceiveValue(String v) {
            if ("true".equals(v)) return;
            long n = System.currentTimeMillis(); if (n - back < 2500) { finish(); return; }
            back = n; Toast.makeText(MainActivity.this, "Tekan sekali lagi untuk keluar", Toast.LENGTH_SHORT).show();
        } });
    }
    private void locks(boolean on) {
        try { if (mlock != null) { if (on) mlock.acquire(); else mlock.release(); } if (wlock != null) { if (on) wlock.acquire(); else wlock.release(); } } catch (RuntimeException e) { /* works without, just slower */ }
    }

    // ---------- files ----------
    private static final Map<String, String> MIME = new HashMap<String, String>();
    static { String[] m = { "html", "text/html", "js", "text/javascript", "mjs", "text/javascript", "css", "text/css", "json", "application/json", "webp", "image/webp", "jpg", "image/jpeg", "png", "image/png", "mp3", "audio/mpeg", "woff2", "font/woff2", "txt", "text/plain", "md", "text/plain" }; for (int i = 0; i < m.length; i += 2) MIME.put(m[i], m[i + 1]); }
    private class Files extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String sc = r.getUrl().getScheme(); if ("data".equals(sc) || "blob".equals(sc)) return null;
            String p = r.getUrl().getPath(); Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-store");
            if (HOST.equals(r.getUrl().getHost()) && p != null && !p.contains("..")) try {
                p = p.length() < 2 ? "index.html" : p.substring(1); String t = MIME.get(p.substring(p.lastIndexOf('.') + 1)); boolean text = t != null && (t.startsWith("text") || t.endsWith("json"));
                return new WebResourceResponse(t == null ? "application/octet-stream" : t, text ? "utf-8" : null, 200, "OK", h, getAssets().open(p));
            } catch (IOException e) { /* 404 below */ }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
        }
        /** API 24, newer than the jar this is compiled against, hence no @Override */
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
    }

    // ---------- called by the page ----------
    public class Lan {
        @JavascriptInterface public String start(String name) { String r = net.start(name); locks("ok".equals(r)); return r; }
        @JavascriptInterface public void info(String s) { net.info(s); }
        @JavascriptInterface public void scan(boolean on) { if (on) locks(true); net.scan(on); }
        @JavascriptInterface public String found() { return net.found(); }
        @JavascriptInterface public String join(String ip) { locks(true); return net.join(ip); }
        @JavascriptInterface public void send(int id, String s) { net.send(id, s); }
        @JavascriptInterface public void kick(int id) { net.kick(id); }
        @JavascriptInterface public void stop() { net.stop(); locks(false); }
        @JavascriptInterface public String poll() { return net.poll(); }
        @JavascriptInterface public String ips() { return LanNet.ips(); }
        @JavascriptInterface public void settings(final String what) { runOnUiThread(new Runnable() { public void run() {
            Intent[] l = "wifi".equals(what) ? new Intent[] { new Intent(Settings.ACTION_WIFI_SETTINGS) } : new Intent[] { new Intent("android.settings.TETHER_SETTINGS"), new Intent().setComponent(new ComponentName("com.android.settings", "com.android.settings.TetherSettings")), new Intent(Settings.ACTION_WIRELESS_SETTINGS), new Intent(Settings.ACTION_SETTINGS) };
            for (Intent i : l) try { startActivity(i); return; } catch (RuntimeException e) { /* this phone names it differently */ }
        } }); }
    }

    // ---------- network facts for LanNet ----------
    public List<Object> wifi() {
        ArrayList<Object> l = new ArrayList<Object>(); ConnectivityManager c = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        try { for (Network n : c.getAllNetworks()) { NetworkCapabilities k = c.getNetworkCapabilities(n); if (k != null && k.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) && !k.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) l.add(n); } } catch (RuntimeException e) { /* fall back to the default route */ }
        return l;
    }
    public void bind(Object n, Socket s) throws IOException { ((Network) n).bindSocket(s); }
    public void bind(Object n, DatagramSocket s) throws IOException { ((Network) n).bindSocket(s); }
    public String gateway() {
        try { WifiManager w = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE); int g = w.getDhcpInfo().gateway; return g == 0 ? null : (g & 255) + "." + (g >> 8 & 255) + "." + (g >> 16 & 255) + "." + (g >>> 24); } catch (RuntimeException e) { return null; }
    }
}
