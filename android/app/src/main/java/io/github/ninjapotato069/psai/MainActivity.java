package io.github.ninjapotato069.psai;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Project Strategy AI for Android: a full-screen WebView around the live app.
 *
 * Content, features and the "new version" prompt come from the web app, so they update without a new APK.
 * Progress is kept by the WebView in this app's private storage, which Android preserves when the app is
 * updated with an APK signed by the same key (android/keystore/release.p12).
 */
public class MainActivity extends Activity {
    static final String HOME = "https://ninjapotato069.github.io/Project_Strategy_AI/";
    private static final int REQ_PICK = 1;
    private static final int REQ_SAVE = 2;

    private WebView web;
    private ValueCallback<Uri[]> pickCallback;
    private String pendingSave;
    private boolean errorShown;
    private int versionCode;
    private String versionName = "";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        readVersion();
        web = new WebView(this);
        setContentView(web);
        applyBars(systemDark());

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(Math.round(getResources().getConfiguration().fontScale * 100));
        s.setUserAgentString(s.getUserAgentString() + " PSAIAndroid/" + versionName);

        web.addJavascriptInterface(new Bridge(), "PSAIAndroid");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) web.loadUrl(HOME);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        // save progress now: Android may close a paused app without warning
        web.evaluateJavascript("window.__psaiFlush && window.__psaiFlush()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    /** Keep the app's own pages inside; open everything else, including APK downloads, in the browser. */
    private boolean route(Uri uri) {
        String url = uri.toString();
        String path = uri.getPath();
        if (url.startsWith(HOME) && (path == null || !path.endsWith(".apk"))) return false;
        openExternal(url);
        return true;
    }

    private void openExternal(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            toast("No app can open this link");
        }
    }

    private void showError() {
        errorShown = true;
        String html = "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'><style>"
                + "body{font:16px/1.5 sans-serif;margin:0;padding:48px 24px;background:#f1f5ef;color:#1d2430}"
                + "@media (prefers-color-scheme:dark){body{background:#121820;color:#e4e9ef}}"
                + "a{display:inline-block;margin-top:8px;padding:12px 20px;border-radius:8px;background:#2348c4;color:#fff;"
                + "text-decoration:none;font-weight:600}</style></head><body><h2>Can't reach the app</h2>"
                + "<p>Check your internet connection and try again. Once it has loaded, Project Strategy AI also works offline.</p>"
                + "<a href='" + HOME + "'>Try again</a></body></html>";
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Uri uri = (resultCode == RESULT_OK && data != null) ? data.getData() : null;
        if (requestCode == REQ_PICK) {
            if (pickCallback != null) pickCallback.onReceiveValue(uri == null ? null : new Uri[] {uri});
            pickCallback = null;
        } else if (requestCode == REQ_SAVE) {
            String text = pendingSave;
            pendingSave = null;
            if (uri == null || text == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new IOException("no output stream");
                out.write(text.getBytes(StandardCharsets.UTF_8));
                toast("Progress saved");
            } catch (Exception e) {
                toast("Couldn't save the file");
            }
        }
    }

    private void applyBars(boolean dark) {
        int bg = dark ? 0xFF121820 : 0xFFF1F5EF;
        Window w = getWindow();
        w.setStatusBarColor(bg);
        w.setNavigationBarColor(bg);
        if (web != null) web.setBackgroundColor(bg);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(dark ? 0 : light, light);
            }
        } else {
            View d = w.getDecorView();
            int flags = d.getSystemUiVisibility();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
            d.setSystemUiVisibility(dark ? (flags & ~light) : (flags | light));
        }
    }

    private boolean systemDark() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    @SuppressWarnings("deprecation")
    private void readVersion() {
        try {
            PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
            versionCode = Build.VERSION.SDK_INT >= 28 ? (int) p.getLongVersionCode() : p.versionCode;
            versionName = p.versionName == null ? "" : p.versionName;
        } catch (PackageManager.NameNotFoundException e) {
            versionCode = 0;
        }
    }

    private void toast(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return route(request.getUrl());
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) showError();
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (errorShown && url != null && url.startsWith(HOME)) {
                errorShown = false;
                view.clearHistory();
            }
        }
    }

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (pickCallback != null) pickCallback.onReceiveValue(null);
            pickCallback = callback;
            // progress files can arrive with odd MIME types, so accept any file; the app checks the content
            Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            pick.setType("*/*");
            try {
                startActivityForResult(Intent.createChooser(pick, "Choose a progress file"), REQ_PICK);
                return true;
            } catch (ActivityNotFoundException e) {
                pickCallback = null;
                toast("No file picker available");
                return false;
            }
        }
    }

    /** Exposed to the page as window.PSAIAndroid (see js/update.js and js/app.js). */
    private class Bridge {
        @JavascriptInterface
        public int versionCode() {
            return versionCode;
        }

        @JavascriptInterface
        public String versionName() {
            return versionName;
        }

        @JavascriptInterface
        public void saveFile(final String name, final String text) {
            runOnUiThread(() -> {
                pendingSave = text;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, name);
                try {
                    startActivityForResult(i, REQ_SAVE);
                } catch (ActivityNotFoundException e) {
                    pendingSave = null;
                    toast("No file manager available");
                }
            });
        }

        @JavascriptInterface
        public void openExternal(final String url) {
            if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) return;
            runOnUiThread(() -> MainActivity.this.openExternal(url));
        }

        @JavascriptInterface
        public void setDark(final boolean dark) {
            runOnUiThread(() -> applyBars(dark));
        }
    }
}
