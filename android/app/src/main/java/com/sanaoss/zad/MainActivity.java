package com.sanaoss.zad;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/**
 * Edge-to-edge window: the web view draws behind transparent system bars and
 * the page pads itself with the --zad-inset-top / --zad-inset-bottom CSS
 * variables injected here. Android 15+ enforces edge-to-edge anyway; doing it
 * explicitly keeps older versions identical.
 */
public class MainActivity extends BridgeActivity {

    private int insetTopCss = 0;
    private int insetBottomCss = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            // No translucent scrim behind the 3-button navigation bar.
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams attrs = window.getAttributes();
            attrs.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(attrs);
        }

        View content = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            Insets bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            boolean imeVisible = insets.isVisible(WindowInsetsCompat.Type.ime());
            int imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom;
            float density = getResources().getDisplayMetrics().density;

            insetTopCss = Math.round(bars.top / density);
            // While the keyboard is open the view itself shrinks (padding below),
            // so the page must not reserve space for the navigation bar as well.
            insetBottomCss = imeVisible ? 0 : Math.round(bars.bottom / density);
            v.setPadding(0, 0, 0, imeVisible ? imeBottom : 0);

            pushInsetsToPage();
            return WindowInsetsCompat.CONSUMED;
        });

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new SystemBarsBridge(), "ZadSystemBars");
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView webView) {
                    pushInsetsToPage();
                }
            });
        }
    }

    private void pushInsetsToPage() {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        final WebView webView = getBridge().getWebView();
        final String js =
            "(function(){var s=document.documentElement.style;"
                + "s.setProperty('--zad-inset-top','" + insetTopCss + "px');"
                + "s.setProperty('--zad-inset-bottom','" + insetBottomCss + "px');})();";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    /**
     * Called from the web app with its theme. The header behind the status bar is
     * green in both, so only the navigation bar icons follow the theme.
     */
    private class SystemBarsBridge {
        @JavascriptInterface
        public void setDark(final boolean dark) {
            runOnUiThread(() -> {
                WindowInsetsControllerCompat controller =
                    WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(!dark);
            });
        }
    }
}
