package de.jeeick.tetroku;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebSettings;
import android.view.WindowInsets;

public class MainActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        WebView view = new WebView(this);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        view.setBackgroundColor(0xffffe1d6);
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(view);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener() {
                public WindowInsets onApplyWindowInsets(android.view.View v, WindowInsets insets) {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
                }
            });
        }
        setContentView(root);
        view.setWebViewClient(new android.webkit.WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView web, android.webkit.WebResourceRequest request) {
                if (request.isForMainFrame() && "tetroku://exit".equals(request.getUrl().toString())) {
                    finishAndRemoveTask();
                }
                return true;
            }
        });
        view.loadUrl("file:///android_asset/index.html");
    }
}
