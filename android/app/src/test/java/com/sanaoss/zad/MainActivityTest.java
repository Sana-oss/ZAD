package com.sanaoss.zad;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.robolectric.Shadows.shadowOf;

import android.content.Intent;
import android.webkit.WebView;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
// Capacitor asks later versions for service workers, which Robolectric lacks.
@Config(sdk = 23)
public class MainActivityTest {

    private static String tappedPart(int flags) throws Exception {
        Intent intent = new Intent(RuntimeEnvironment.getApplication(), MainActivity.class)
            .putExtra(MainActivity.EXTRA_TAPPED, "khatma")
            .addFlags(flags);
        WebView page = Robolectric.buildActivity(MainActivity.class, intent).create().get().getBridge().getWebView();
        assertNotNull(shadowOf(page).getJavascriptInterface("ZadSystemBars"));
        Object widget = shadowOf(page).getJavascriptInterface("ZadWidget");
        java.lang.reflect.Method take = widget.getClass().getMethod("takeTapped");
        take.setAccessible(true);
        String part = (String) take.invoke(widget);
        assertEquals("taken once", "", take.invoke(widget));
        return part;
    }

    @Test
    public void tellsThePageWhatWasTapped() throws Exception {
        assertEquals("khatma", tappedPart(0));
    }

    @Test
    public void forgetsTheTapWhenOpenedFromTheRecentApps() throws Exception {
        assertEquals("", tappedPart(Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY));
    }
}
