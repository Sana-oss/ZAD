package com.sanaoss.zad;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Gives the page its window.Zad… objects and the recordings. Capacitor loads plugins before the
 * page: an object added later may be missing until the page is loaded again.
 */
@CapacitorPlugin(name = "ZadShell")
public class ShellPlugin extends Plugin {

    @Override
    public void load() {
        ((MainActivity) getActivity()).addPageObjects(getBridge().getWebView());
        getBridge().setWebViewClient(new SoundFiles.PageClient(getBridge()));
    }
}
