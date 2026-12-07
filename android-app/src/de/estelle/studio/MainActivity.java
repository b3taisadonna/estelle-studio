package de.estelle.studio;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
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

/**
 * Zeigt die gebündelte Web-IDE als App.
 *
 * Die Dateien liegen in assets/www. Statt sie über file:// zu laden (dort
 * blockiert der Browser Netzwerkzugriffe), beantwortet diese Activity alle
 * Anfragen an https://estelle.local/ selbst. Die Oberfläche läuft damit auf
 * einer echten HTTPS-Origin: localStorage funktioniert, und Anfragen an die
 * GitHub-API sind normale CORS-Anfragen.
 */
public class MainActivity extends Activity {

    private static final String HOST = "estelle.local";
    private static final String BASE = "https://" + HOST + "/";

    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);

        web.setBackgroundColor(0xFF17181A);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new ShellClient());
        // Konsolenmeldungen der Oberfläche landen in Logcat unter dem Tag „Estelle“,
        // damit sich Fehler in der Hülle ohne Entwicklerwerkzeuge nachvollziehen lassen.
        web.setWebChromeClient(
                new WebChromeClient() {
                    @Override
                    public boolean onConsoleMessage(ConsoleMessage message) {
                        Log.i("Estelle", message.messageLevel() + ": " + message.message());
                        return true;
                    }
                });

        setContentView(web);
        if (state != null) {
            web.restoreState(state);
        } else {
            web.loadUrl(BASE);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private final class ShellClient extends WebViewClient {

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null || !HOST.equals(uri.getHost())) return null;
            String path = uri.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
            return assetResponse(path);
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
            // Fehlgeschlagene API-Aufrufe der Oberfläche mit URL protokollieren.
            Log.w("Estelle", "HTTP " + errorResponse.getStatusCode() + " " + request.getUrl());
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            Log.w("Estelle", "Netzwerkfehler " + error.getErrorCode() + " " + request.getUrl() + " — " + error.getDescription());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null && HOST.equals(uri.getHost())) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) {
                /* Kein passender Browser installiert. */
            }
            return true;
        }
    }

    private WebResourceResponse assetResponse(String path) {
        String clean = path.startsWith("/") ? path.substring(1) : path;
        String asset = "www/" + clean;

        // Die Oberfläche hat kein eigenes Icon — ohne Antwort würde der WebView
        // bei jedem Start einen 404 für favicon.ico protokollieren.
        if ("favicon.ico".equals(clean)) {
            return new WebResourceResponse(
                    "image/x-icon", "utf-8", 204, "No Content", headers(), new ByteArrayInputStream(new byte[0]));
        }

        try {
            return respond(asset, 200, "OK");
        } catch (IOException missing) {
            // Unbekannte Pfade ohne Dateiendung gehören zur Oberfläche selbst.
            if (clean.indexOf('.') < 0) {
                try {
                    return respond("www/index.html", 200, "OK");
                } catch (IOException fatal) {
                    /* Fallback unten. */
                }
            }
            return new WebResourceResponse(
                    "text/plain", "utf-8", 404, "Not Found", headers(), new ByteArrayInputStream(new byte[0]));
        }
    }

    private WebResourceResponse respond(String asset, int status, String reason) throws IOException {
        InputStream stream = getAssets().open(asset);
        return new WebResourceResponse(mimeOf(asset), encodingOf(asset), status, reason, headers(), stream);
    }

    private Map<String, String> headers() {
        Map<String, String> map = new HashMap<>();
        map.put("Cache-Control", "no-cache");
        return map;
    }

    private static String encodingOf(String asset) {
        return mimeOf(asset).startsWith("text/") ||
                asset.endsWith(".js") ||
                asset.endsWith(".json") ||
                asset.endsWith(".svg")
                ? "utf-8"
                : null;
    }

    private static String mimeOf(String asset) {
        String lower = asset.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "text/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".txt") || lower.endsWith(".map")) return "text/plain";
        return "application/octet-stream";
    }
}
