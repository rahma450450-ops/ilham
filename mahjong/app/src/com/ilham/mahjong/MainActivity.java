package com.ilham.mahjong;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.security.MessageDigest;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return true; // hanya halaman bawaan aplikasi
            }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack()", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) finish();
            }
        });
    }

    private class Bridge {
        @JavascriptInterface
        public String deviceId() {
            try {
                String id = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID);
                byte[] h = MessageDigest.getInstance("SHA-256").digest(("mahjong:" + id).getBytes("UTF-8"));
                StringBuilder out = new StringBuilder();
                for (int i = 0; i < 5; i++) out.append(String.format("%02X", h[i] & 0xff));
                return out.toString();
            } catch (Exception e) {
                return "TIDAKADA";
            }
        }

        @JavascriptInterface
        public boolean verify(String message, String signature) {
            try {
                InputStream in = getAssets().open("pubkey.txt");
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[256];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                in.close();
                byte[] key = Base64.decode(out.toString("UTF-8"), Base64.DEFAULT);
                return Codes.verify(key, message, Base64.decode(signature, Base64.URL_SAFE));
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void copy(String text) {
            ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("ID", text));
        }

        @JavascriptInterface
        public void openUrl(String url) {
            if (!url.startsWith("https://wa.me/")) return;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (Exception ignored) {
            }
        }
    }
}
