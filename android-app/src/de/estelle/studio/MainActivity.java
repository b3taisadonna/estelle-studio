package de.estelle.studio;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayDeque;
import java.util.Date;
import java.util.Deque;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Zeigt die gebündelte Web-IDE als App.
 *
 * Die Dateien liegen in assets/www. Statt sie über file:// zu laden (dort
 * blockiert der Browser Netzwerkzugriffe), beantwortet diese Activity alle
 * Anfragen an https://estelle.local/ selbst. Die Oberfläche läuft damit auf
 * einer echten HTTPS-Origin: localStorage funktioniert, und Anfragen an die
 * GitHub-API sind normale CORS-Anfragen.
 *
 * Fehlgeschlagene Anfragen und JavaScript-Fehler landen in Logcat (Tag
 * „Estelle") und zusätzlich in einer sichtbaren Diagnose — erreichbar über den
 * Knopf oben rechts, sobald etwas schiefgeht, ohne adb oder Entwicklerwerkzeuge.
 */
public class MainActivity extends Activity {

    private static final String HOST = "estelle.local";
    private static final String BASE = "https://" + HOST + "/";
    private static final String TAG = "Estelle";
    private static final int MAX_ISSUES = 8;

    private final Deque<String> issues = new ArrayDeque<>();
    private final SimpleDateFormat clock = new SimpleDateFormat("HH:mm:ss", Locale.GERMANY);

    private WebView web;
    private TextView badge;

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
        web.setWebChromeClient(
                new WebChromeClient() {
                    @Override
                    public boolean onConsoleMessage(ConsoleMessage message) {
                        String text = message.messageLevel() + ": " + message.message();
                        Log.i(TAG, text);
                        if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                            recordIssue("JS " + text);
                        }
                        return true;
                    }
                });

        FrameLayout root = new FrameLayout(this);
        root.addView(
                web, new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        addDiagnoseButton(root);
        setContentView(root);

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

    /* ---------- Diagnose ---------- */

    private void addDiagnoseButton(FrameLayout root) {
        badge = new TextView(this);
        badge.setText("!");
        badge.setTextColor(0xFFFFFFFF);
        badge.setTextSize(15);
        badge.setGravity(Gravity.CENTER);

        GradientDrawable shape = new GradientDrawable();
        shape.setShape(GradientDrawable.OVAL);
        shape.setColor(0x991B1C1F);
        shape.setStroke(dp(1), 0x66FFFFFF);
        badge.setBackground(shape);

        int size = dp(32);
        FrameLayout.LayoutParams params =
                new FrameLayout.LayoutParams(size, size, Gravity.TOP | Gravity.END);
        params.topMargin = dp(10);
        params.rightMargin = dp(10);
        root.addView(badge, params);

        badge.setVisibility(View.GONE);
        // Keine Lambdas: android.jar als Bootclasspath enthält keinen
        // java.lang.invoke.LambdaMetafactory, javac lehnt sie dort ab.
        badge.setOnClickListener(
                new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        showDiagnostics();
                    }
                });
        badge.setContentDescription("Diagnose anzeigen");
    }

    private void recordIssue(String text) {
        issues.addFirst(clock.format(new Date()) + "  " + text);
        while (issues.size() > MAX_ISSUES) issues.removeLast();
        runOnUiThread(
                new Runnable() {
                    @Override
                    public void run() {
                        if (badge != null) badge.setVisibility(View.VISIBLE);
                    }
                });
    }

    private void showDiagnostics() {
        StringBuilder report = new StringBuilder();
        report.append("Estelle Studio ").append(appVersion()).append('\n');
        report.append("Android ").append(Build.VERSION.RELEASE)
                .append(" (API ").append(Build.VERSION.SDK_INT).append(")\n");
        report.append("WebView ").append(webVersion()).append('\n');
        report.append("Origin ").append(BASE).append("\n\n");

        if (issues.isEmpty()) {
            report.append("Keine Fehler aufgezeichnet.");
        } else {
            report.append("Letzte Meldungen:\n");
            for (String issue : issues) report.append(issue).append('\n');
        }

        String text = report.toString();
        double density = getResources().getDisplayMetrics().density;
        TextView body = new TextView(this);
        body.setText(text);
        body.setTextIsSelectable(true);
        body.setTextSize(12);
        int pad = (int) (16 * density);
        body.setPadding(pad, pad, pad, pad);

        new AlertDialog.Builder(this)
                .setTitle("Diagnose")
                .setView(body)
                .setPositiveButton(
                        "Kopieren",
                        new android.content.DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(android.content.DialogInterface dialog, int which) {
                                ClipboardManager clipboard =
                                        (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                                clipboard.setPrimaryClip(ClipData.newPlainText("Estelle-Diagnose", text));
                            }
                        })
                .setNegativeButton("Schließen", null)
                .show();
    }

    private String appVersion() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "?";
        }
    }

    private String webVersion() {
        String ua = WebSettings.getDefaultUserAgent(this);
        int start = ua.indexOf("Chrome/");
        if (start < 0) return ua;
        int end = ua.indexOf(' ', start);
        return end > start ? ua.substring(start, end) : ua.substring(start);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    /* ---------- WebView ---------- */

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
        public void onReceivedHttpError(
                WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
            String text = "HTTP " + errorResponse.getStatusCode() + " " + request.getUrl();
            Log.w(TAG, text);
            // Ein fehlendes favicon.ico ist kein Fehler der App.
            if (!String.valueOf(request.getUrl()).endsWith("favicon.ico")) recordIssue(text);
        }

        @Override
        public void onReceivedError(
                WebView view, WebResourceRequest request, WebResourceError error) {
            String text = "Netzwerkfehler " + error.getErrorCode() + " " + request.getUrl()
                    + " — " + error.getDescription();
            Log.w(TAG, text);
            recordIssue(text);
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
