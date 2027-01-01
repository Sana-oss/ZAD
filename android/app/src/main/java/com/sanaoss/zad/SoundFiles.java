package com.sanaoss.zad;

import android.content.Context;
import android.content.res.Resources;
import android.webkit.ServiceWorkerClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Gives the page sounds/<name>.mp3 from res/raw, where the notifications need
 * the recordings anyway. They are left out of the assets (see build.gradle) so
 * that the app does not carry them twice.
 */
final class SoundFiles {

    private static final Pattern PATH = Pattern.compile("/sounds/([a-z0-9_]+)\\.mp3");

    private SoundFiles() {}

    /** Null when the request is not for one of the recordings. */
    static WebResourceResponse open(Context context, WebResourceRequest request) {
        String path = request.getUrl().getPath();
        Matcher name = PATH.matcher(path == null ? "" : path);
        if (!"localhost".equals(request.getUrl().getHost()) || !name.matches()) return null;
        Resources resources = context.getResources();
        int id = resources.getIdentifier(name.group(1), "raw", context.getPackageName());
        if (id == 0) return null;

        InputStream file = resources.openRawResource(id);
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        String range = request.getRequestHeaders().get("Range");
        if (range == null) range = request.getRequestHeaders().get("range");
        if (range == null) return new WebResourceResponse("audio/mpeg", null, 200, "OK", headers, file);

        // As Capacitor answers for the assets: the web view itself skips to the start of the range.
        try {
            int size = file.available();
            String[] ends = range.substring(range.indexOf('=') + 1).split("-");
            String last = ends.length > 1 ? ends[1] : String.valueOf(size - 1);
            headers.put("Accept-Ranges", "bytes");
            headers.put("Content-Range", "bytes " + ends[0] + "-" + last + "/" + size);
        } catch (IOException e) {
            return null;
        }
        return new WebResourceResponse("audio/mpeg", null, 206, "Partial Content", headers, file);
    }

    static class PageClient extends BridgeWebViewClient {
        private final Context context;

        PageClient(Bridge bridge) {
            super(bridge);
            context = bridge.getContext();
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            WebResourceResponse sound = open(context, request);
            return sound != null ? sound : super.shouldInterceptRequest(view, request);
        }
    }

    /** For requests that pass through the service worker of the page. */
    @androidx.annotation.RequiresApi(24)
    static class WorkerClient extends ServiceWorkerClient {
        private final Bridge bridge;

        WorkerClient(Bridge bridge) {
            this.bridge = bridge;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
            WebResourceResponse sound = open(bridge.getContext(), request);
            return sound != null ? sound : bridge.getLocalServer().shouldInterceptRequest(request);
        }
    }
}
