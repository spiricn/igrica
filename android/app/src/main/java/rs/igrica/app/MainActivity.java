package rs.igrica.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * A fullscreen window onto the game's web page, for tablets whose browser cannot install it as an app.
 * The game itself is not in here: it loads from the web the first time and from its own offline cache after.
 */
public class MainActivity extends Activity {
    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        final Uri home = Uri.parse(getString(R.string.game_url));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#FFF4D6"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        // localStorage: her progress
        s.setDomStorageEnabled(true);
        // sound effects play without waiting for a tap
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // only the game stays in here; anything else opens in the browser
                Uri to = request.getUrl();
                if (home.getHost().equals(to.getHost())) return false;
                startActivity(new Intent(Intent.ACTION_VIEW, to));
                return true;
            }
        });
        setContentView(web);
        if (state == null) web.loadUrl(home.toString());
        else web.restoreState(state);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    /** Hide the status and navigation bars; a swipe from the edge brings them back for a moment. */
    @SuppressWarnings("deprecation")
    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    /** The back button does nothing, so a stray press doesn't end the game. Home leaves it. */
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
    }
}
