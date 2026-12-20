package com.example.myapp;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    // Same look as the PWA: ignore the phone's font-size scaling and pinch-zoom inside the app shell.
    WebSettings s = getBridge().getWebView().getSettings();
    s.setTextZoom(100);
    s.setSupportZoom(false);
    s.setBuiltInZoomControls(false);
    s.setDisplayZoomControls(false);
    openDeepLink(getIntent());
  }

  @Override
  protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    openDeepLink(intent);
  }

  /** A tapped example.com link (WhatsApp, Instagram, SMS...) opens that exact page inside the app. */
  private void openDeepLink(Intent intent) {
    if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return;
    Uri uri = intent.getData();
    if (uri == null || !"example.com".equalsIgnoreCase(uri.getHost())) return;
    if (!"https".equalsIgnoreCase(uri.getScheme())) return;
    getBridge().getWebView().loadUrl(uri.toString());
  }
}
