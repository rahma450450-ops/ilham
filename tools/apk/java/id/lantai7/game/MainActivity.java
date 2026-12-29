package id.lantai7.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Satu layar penuh berisi game. Semua berkas dibaca dari dalam APK, tidak ada permintaan ke internet. */
public class MainActivity extends Activity {
    private WebView web;
    private long mati;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        buat();
        layar();
    }

    private void buat() {
        try {
            web = new WebView(this);
        } catch (RuntimeException e) { // WebView sedang diperbarui atau dimatikan
            pesan("Android System WebView belum siap", "Aktifkan atau perbarui Android System WebView di Play Store, lalu buka lagi Lantai 7.");
            return;
        }
        web.setBackgroundColor(0xff0d1512);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override public boolean onLongClick(View v) { return true; }
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebViewClient(new Klien());
        setContentView(web);
        int v = versi(s.getUserAgentString());
        if (v > 0 && v < 90) pesan("WebView di HP ini terlalu lama (versi " + v + ")", "Perbarui Android System WebView dan Chrome di Play Store, lalu buka lagi Lantai 7.");
        else web.loadUrl(Berkas.AWAL);
    }

    private static int versi(String ua) {
        int i = ua == null ? -1 : ua.indexOf("Chrome/"), v = 0;
        if (i < 0) return 0;
        for (i += 7; i < ua.length() && Character.isDigit(ua.charAt(i)); i++) v = v * 10 + ua.charAt(i) - '0';
        return v;
    }

    private void pesan(String judul, String isi) {
        new AlertDialog.Builder(this).setTitle(judul).setMessage(isi).setCancelable(false).setPositiveButton("Tutup", new DialogInterface.OnClickListener() {
            @Override public void onClick(DialogInterface d, int w) { finish(); }
        }).show();
    }

    private final class Klien extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if ("blob".equals(u.getScheme()) || "data".equals(u.getScheme())) return null;
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Cache-Control", "no-store");
            String n = Berkas.nama(u.getHost(), u.getPath());
            if (n != null) try {
                InputStream i = getAssets().open(n);
                String m = Berkas.mime(n);
                return new WebResourceResponse(m, Berkas.teks(m) ? "utf-8" : null, 200, "OK", h, i);
            } catch (IOException e) { /* tidak ada: jatuh ke 404 */ }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (Berkas.HOST.equals(u.getHost())) return false;
            if (q.hasGesture()) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (RuntimeException e) { /* tidak ada browser */ }
            return true;
        }

        // memori habis: buat ulang halaman, simpanan terakhir tetap ada. Dua kali dalam 20 detik = berhenti
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v != web) return true;
            setContentView(new View(MainActivity.this));
            web.destroy();
            web = null;
            long t = System.currentTimeMillis();
            if (t - mati < 20000) pesan("Memori HP habis", "Tutup aplikasi lain, lalu buka lagi Lantai 7. Simpanan terakhir tetap aman.");
            else buat();
            mati = t;
            return true;
        }
    }

    @SuppressWarnings("deprecation")
    private void layar() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) layar(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); layar(); }
    @Override protected void onDestroy() { if (web != null) { setContentView(new View(this)); web.destroy(); web = null; } super.onDestroy(); }

    // tombol kembali: game yang memutuskan (tutup layar atau jeda); di layar judul aplikasi disembunyikan
    @Override
    public boolean onKeyUp(int k, KeyEvent e) {
        if (k != KeyEvent.KEYCODE_BACK || web == null) return super.onKeyUp(k, e);
        web.evaluateJavascript("window.kembali?window.kembali():0", new ValueCallback<String>() {
            @Override public void onReceiveValue(String s) { if (!"1".equals(s)) moveTaskToBack(true); }
        });
        return true;
    }

    @Override public boolean onKeyDown(int k, KeyEvent e) { return k == KeyEvent.KEYCODE_BACK || super.onKeyDown(k, e); }
}
