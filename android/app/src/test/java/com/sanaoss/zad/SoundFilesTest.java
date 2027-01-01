package com.sanaoss.zad;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

import java.io.File;
import java.util.Collections;
import java.util.Map;

@RunWith(RobolectricTestRunner.class)
// See MainActivityTest.
@Config(sdk = 23)
public class SoundFilesTest {

    private static WebResourceRequest request(String url, String range) {
        return new WebResourceRequest() {
            @Override public Uri getUrl() { return Uri.parse(url); }
            @Override public boolean isForMainFrame() { return false; }
            @Override public boolean isRedirect() { return false; }
            @Override public boolean hasGesture() { return false; }
            @Override public String getMethod() { return "GET"; }
            @Override public Map<String, String> getRequestHeaders() {
                return range == null ? Collections.emptyMap() : Collections.singletonMap("Range", range);
            }
        };
    }

    private static WebResourceResponse open(String url, String range) {
        Context context = RuntimeEnvironment.getApplication();
        return SoundFiles.open(context, request(url, range));
    }

    @Test
    public void opensEveryRecordingOfTheWebsite() throws Exception {
        File[] files = new File("../../public/sounds").listFiles();
        assertTrue(files.length > 20);
        for (File file : files) {
            WebResourceResponse sound = open("https://localhost/sounds/" + file.getName(), null);
            assertEquals(file.getName(), file.length(), sound.getData().available());
            assertEquals("audio/mpeg", sound.getMimeType());
            assertEquals(200, sound.getStatusCode());
        }
    }

    @Test
    public void answersRangesAsCapacitorDoes() {
        long size = new File("../../public/sounds/makkah.mp3").length();
        WebResourceResponse all = open("https://localhost/sounds/makkah.mp3", "bytes=0-");
        assertEquals(206, all.getStatusCode());
        assertEquals("bytes 0-" + (size - 1) + "/" + size, all.getResponseHeaders().get("Content-Range"));
        WebResourceResponse part = open("https://localhost/sounds/makkah.mp3", "bytes=100-199");
        assertEquals("bytes 100-199/" + size, part.getResponseHeaders().get("Content-Range"));
    }

    @Test
    public void leavesEverythingElse() {
        assertNull(open("https://localhost/index.html", null));
        assertNull(open("https://localhost/sounds/none.mp3", null));
        assertNull(open("https://everyayah.com/sounds/makkah.mp3", null));
    }

    @Test
    public void thePageAsksIt() {
        WebView page = Robolectric.buildActivity(MainActivity.class).create().get().getBridge().getWebView();
        WebResourceResponse sound =
            shadowOf(page).getWebViewClient().shouldInterceptRequest(page, request("https://localhost/sounds/fajr.mp3", null));
        assertEquals("audio/mpeg", sound.getMimeType());
    }
}
