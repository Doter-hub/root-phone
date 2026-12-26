package it.doterhub.root;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

/** Root: accende Tailscale quando si apre, lo spegne quando si chiude, e mostra la pagina che sta sul PC. */
public class Main extends Activity {
    static final String TS = "com.tailscale.ipn", SU = TS + ".CONNECT_VPN";
    static final int FOTO = 7;
    final Handler h = new Handler(Looper.getMainLooper());
    static Main io;
    WebView web;
    TextView msg;
    ValueCallback<Uri[]> foto;
    boolean visibile, errore, pronta;
    long acceso, aperta;
    int prove;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        io = this;
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
        FrameLayout f = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(0xff060607);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " RootApp/" + getString(R.string.versione));
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (nostro(r.getUrl())) return false;
                String sc = r.getUrl().getScheme();
                if (r.hasGesture() && ("https".equals(sc) || "http".equals(sc)))
                    try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { /* nessun browser */ }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) { errore = true; mostra(); h.removeCallbacks(ricarica); h.postDelayed(ricarica, 1000); }
            }
            @Override public void onPageFinished(WebView v, String u) {
                if (!errore) { pronta = true; mostra(); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (foto != null) foto.onReceiveValue(null);
                foto = cb;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), FOTO); }
                catch (ActivityNotFoundException e) { foto = null; return false; }
                return true;
            }
        });
        // l'aggiornamento dell'app lo scarica il browser
        web.setDownloadListener((u, ua, cd, mime, len) -> { if (nostro(Uri.parse(u))) try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (ActivityNotFoundException e) { /* nessun browser */ } });
        msg = new TextView(this);
        msg.setTextColor(0xfff7f5f0); msg.setTextSize(16); msg.setGravity(Gravity.CENTER); msg.setBackgroundColor(0xff060607);
        int d = (int) (28 * getResources().getDisplayMetrics().density); msg.setPadding(d, d, d, d);
        f.addView(web); f.addView(msg); setContentView(f);
        mostra();
        apri(getIntent());
    }

    boolean nostro(Uri u) { return "https".equals(u.getScheme()) && getString(R.string.host).equals(u.getHost()) && u.getPort() == -1; }

    /** Pagina normale, oppure con la chiave passata dal tasto "Collega" di Chrome. */
    void apri(Intent i) {
        String k = i != null && i.getData() != null && "rootapp".equals(i.getData().getScheme()) ? i.getData().getLastPathSegment() : null;
        String base = "https://" + getString(R.string.host) + "/";
        boolean chiave = k != null && k.matches("[A-Za-z0-9-]{16,40}");
        if (web.getUrl() != null && !chiave) return;
        errore = false; pronta = false; mostra();
        // la query diversa obbliga a ricaricare: con il solo # la pagina resterebbe quella di prima
        web.loadUrl(chiave ? base + "?c=" + System.currentTimeMillis() + "#" + k : base);
        if (chiave) setIntent(new Intent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); apri(i); }

    final Runnable ricarica = new Runnable() { public void run() { if (visibile) { errore = false; web.reload(); } } };

    boolean vpn() {
        ConnectivityManager c = getSystemService(ConnectivityManager.class);
        for (Network n : c.getAllNetworks()) {
            NetworkCapabilities q = c.getNetworkCapabilities(n);
            if (q != null && q.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) return true;
        }
        return false;
    }

    void mostra() {
        boolean lunga = aperta > 0 && SystemClock.elapsedRealtime() - aperta > 15000;
        msg.setText(!lunga ? "Mi collego" : vpn() ? "Non raggiungo il PC.\n\nÈ acceso e non in sospensione?" : "Non riesco ad accendere Tailscale.\n\nAprilo una volta a mano e controlla di essere entrato con il tuo account.");
        msg.setVisibility(pronta && !errore ? View.GONE : View.VISIBLE);
    }

    /** Finche' l'app e' davanti controlla che la VPN sia accesa; ci prova al massimo tre volte. */
    final Runnable veglia = new Runnable() { public void run() {
        if (!visibile) return;
        long ora = SystemClock.elapsedRealtime();
        if (!vpn() && prove < 3 && ora - acceso > 5000) {
            prove++; acceso = ora;
            try { startActivity(new Intent(SU).setClassName(TS, TS + ".AutomationActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION)); }
            catch (ActivityNotFoundException | SecurityException e) { sendBroadcast(new Intent(SU).setClassName(TS, TS + ".IPNReceiver").addFlags(Intent.FLAG_INCLUDE_STOPPED_PACKAGES)); }
        }
        mostra();
        h.postDelayed(this, 1000);
    } };

    @Override protected void onStart() {
        super.onStart();
        visibile = true;
        startForegroundService(new Intent(this, Filo.class));
        long ora = SystemClock.elapsedRealtime();
        if (ora - acceso > 3000) { prove = 0; acceso = 0; aperta = ora; }     // appena acceso: e' solo il passaggio da Tailscale, non una nuova apertura
        web.onResume(); h.removeCallbacks(veglia); h.post(veglia);
        if (errore) h.post(ricarica);
    }

    /** Ridotta: la VPN resta accesa. La spegne Filo, quando l'app viene chiusa davvero. */
    @Override protected void onStop() {
        super.onStop();
        visibile = false; h.removeCallbacks(veglia); web.onPause();
    }

    @Override protected void onActivityResult(int r, int esito, Intent d) {
        super.onActivityResult(r, esito, d);
        if (r != FOTO) return;
        if (foto != null) foto.onReceiveValue(esito == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null);
        foto = null;
    }

    @Override public void onBackPressed() { moveTaskToBack(true); }

    @Override protected void onDestroy() { if (io == this) io = null; h.removeCallbacksAndMessages(null); web.destroy(); super.onDestroy(); }
}
