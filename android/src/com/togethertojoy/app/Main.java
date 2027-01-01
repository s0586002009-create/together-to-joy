package com.togethertojoy.app;
import android.app.Activity;
import androidx.credentials.*;
import androidx.credentials.exceptions.*;
import com.google.android.libraries.identity.googleid.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.provider.*;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.ArrayList;
/** האתר במסך מלא, עם מה שחלון פנימי לא יודע לבד: בחירת קבצים, שמירה, שיתוף והדפסה. */
public class Main extends Activity {
  static final String HOST = "together-to-joy.chemed.workers.dev", SITE = "https://" + HOST + "/";
  WebView web, printer;
  ValueCallback<Uri[]> pick;
  String last = SITE;
  boolean failed;

  /** מספר הגרסה המותקנת, מהטלפון עצמו. */
  int ver() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 1; } }
  static boolean ours(Uri u) { return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()); }
  static String mime(String n) {
    n = String.valueOf(n).toLowerCase();
    return n.endsWith(".png") ? "image/png" : n.endsWith(".apk") ? "application/vnd.android.package-archive" : n.endsWith(".json") ? "application/json" : n.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/octet-stream";
  }
  java.util.concurrent.Executor getMainExecutor0() { return new java.util.concurrent.Executor() { public void execute(Runnable r) { runOnUiThread(r); } }; }
  void answer(String token, String why) { web.evaluateJavascript("window.fromGoogle&&fromGoogle(" + org.json.JSONObject.quote(token) + "," + org.json.JSONObject.quote(why) + ")", null); }
  void say(final String t) { runOnUiThread(new Runnable() { public void run() { Toast.makeText(Main.this, t, Toast.LENGTH_LONG).show(); } }); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(0xff3b2415);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    String ua = s.getUserAgentString();
    s.setUserAgentString(ua + " TogetherToJoyApp/" + ver());
    web.addJavascriptInterface(new Bridge(), "TTJ");
    web.setWebViewClient(new Client());
    web.setWebChromeClient(new Chrome());
    web.setDownloadListener(new DownloadListener() {
      public void onDownloadStart(String url, String a, String c, String m, long n) { if (url.startsWith("https:")) out(Uri.parse(url)); }
    });
    int v = chrome(ua);
    if (v > 0 && v < 98) { page("צריך עדכון קטן", "רכיב התצוגה של הטלפון ישן. מעדכנים את Android System WebView, ופותחים שוב."); return; }
    if (b == null || web.restoreState(b) == null) web.loadUrl(from(getIntent()));
  }
  static int chrome(String ua) { int i = ua.indexOf("Chrome/"); if (i < 0) return 0; int j = ua.indexOf('.', i); try { return Integer.parseInt(ua.substring(i + 7, j)); } catch (Exception e) { return 0; } }
  /** הכתובת שביקשו לפתוח. תשובת הכניסה של Google חוזרת מהדפדפן, ונטענת כדף חדש כדי שהאתר יקלוט אותה. */
  static String from(Intent i) {
    Uri u = i == null ? null : i.getData();
    String f = u == null ? null : u.getEncodedFragment();
    boolean back = u != null && "togethertojoy".equals(u.getScheme());
    if ((back || ours(u)) && f != null && (f.contains("id_token=") || f.contains("error="))) return SITE + "?in=" + System.currentTimeMillis() + "#" + f;
    return ours(u) ? u.toString() : SITE;
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (i.getData() != null) { failed = false; web.loadUrl(from(i)); } }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
  @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() { if (!failed && web.canGoBack()) web.goBack(); else super.onBackPressed(); }

  void out(Uri u) { try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (Exception e) { say("אין בטלפון אפליקציה שפותחת את זה"); } }
  void page(String h, String t) {
    failed = true;
    web.loadDataWithBaseURL(null, "<!DOCTYPE html><html lang=he dir=rtl><meta charset=utf-8><meta name=viewport content='width=device-width'><body style='background:#3b2415;color:#fdf6ec;font:18px/1.6 sans-serif;padding:30vh 28px 0;margin:0'><h1 style='font-size:28px;margin:0 0 8px'>" + h + "</h1><p>" + t + "</p><p><a href='" + SITE + "' style='display:inline-block;background:#e8ac7a;color:#3b2415;font-weight:bold;text-decoration:none;border-radius:14px;padding:14px 30px'>לנסות שוב</a></p>", "text/html", "utf-8", null);
  }

  class Client extends WebViewClient {
    public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (ours(u)) { if (failed) { failed = false; w.loadUrl(last); return true; } return false; }
      if (!r.isForMainFrame()) return false;
      String p = String.valueOf(u.getScheme());
      if (p.equals("https") || p.equals("http") || p.equals("mailto") || p.equals("tel")) out(u);
      return true;
    }
    @Override public void onPageFinished(WebView w, String url) { if (!failed && url != null && url.startsWith(SITE)) { last = url; } }
    @Override public void onReceivedError(WebView w, WebResourceRequest r, WebResourceError e) {
      if (r.isForMainFrame()) { if (ours(r.getUrl()) && "GET".equals(r.getMethod())) last = r.getUrl().toString(); page("אין חיבור", "בודקים את האינטרנט, ומנסים שוב."); }
    }
  }

  class Chrome extends WebChromeClient {
    @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
      if (pick != null) pick.onReceiveValue(null);
      pick = cb;
      Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
      i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
      try { startActivityForResult(Intent.createChooser(i, "בחירת קובץ"), 1); } catch (Exception e) { pick = null; say("אין בטלפון אפליקציה לבחירת קבצים"); return false; }
      return true;
    }
  }
  @Override protected void onActivityResult(int q, int ok, Intent d) {
    super.onActivityResult(q, ok, d);
    if (q != 1 || pick == null) return;
    ArrayList<Uri> l = new ArrayList<Uri>();
    if (ok == RESULT_OK && d != null) {
      ClipData c = d.getClipData();
      if (c != null) for (int i = 0; i < c.getItemCount(); i++) l.add(c.getItemAt(i).getUri());
      else if (d.getData() != null) l.add(d.getData());
    }
    pick.onReceiveValue(l.isEmpty() ? null : l.toArray(new Uri[0]));
    pick = null;
  }

  @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) {
    super.onRequestPermissionsResult(q, p, r);
    if (q == 2) { if (r.length > 0 && r[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) readContacts(); else contacts("null", "no"); }
  }
  void contacts(final String json, final String why) { runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript("window.gotContacts&&gotContacts(" + json + "," + org.json.JSONObject.quote(why) + ")", null); } }); }
  /** שם, טלפונים ומיילים של כל איש קשר. נמסר רק לדף הפתוח, ולא נשמר. */
  void readContacts() {
    new Thread(new Runnable() { public void run() {
      java.util.LinkedHashMap<Long, org.json.JSONObject> all = new java.util.LinkedHashMap<Long, org.json.JSONObject>();
      String N = ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE, P = ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE, E = ContactsContract.CommonDataKinds.Email.CONTENT_ITEM_TYPE;
      try (android.database.Cursor c = getContentResolver().query(ContactsContract.Data.CONTENT_URI, new String[]{"contact_id", "mimetype", "data1", "data2", "data3", "display_name"}, "mimetype IN (?,?,?)", new String[]{N, P, E}, "display_name COLLATE LOCALIZED ASC")) {
        while (c != null && c.moveToNext()) {
          org.json.JSONObject o = all.get(c.getLong(0));
          if (o == null) { o = new org.json.JSONObject().put("n", text(c, 5)).put("g", "").put("f", "").put("p", new org.json.JSONArray()).put("e", new org.json.JSONArray()); all.put(c.getLong(0), o); }
          String t = c.getString(1), v = text(c, 2);
          if (t.equals(N)) { if (o.getString("g").isEmpty()) o.put("g", text(c, 3)).put("f", text(c, 4)); }
          else if (!v.isEmpty()) o.getJSONArray(t.equals(P) ? "p" : "e").put(v);
        }
        org.json.JSONArray a = new org.json.JSONArray();
        for (org.json.JSONObject o : all.values()) if (o.getJSONArray("p").length() + o.getJSONArray("e").length() > 0) a.put(o);
        contacts(a.toString().replace("\u2028", " ").replace("\u2029", " "), "");
      } catch (Exception e) { contacts("null", "bad"); }
    } }).start();
  }
  static String text(android.database.Cursor c, int i) { String s = c.getString(i); return s == null ? "" : s.trim(); }

  /** מה שהאתר קורא לו. זמין רק לדפים של האתר, כי שום אתר אחר לא נפתח כאן. */
  class Bridge {
    @JavascriptInterface public void save(String name, String data) {
      String n = new File(name).getName();
      if (Build.VERSION.SDK_INT < 29) { share(n, data); return; }
      try {
        ContentValues v = new ContentValues();
        v.put("_display_name", n); v.put("mime_type", mime(n)); v.put("relative_path", "Download/");
        Uri u = getContentResolver().insert(Uri.parse("content://media/external/downloads"), v);
        OutputStream o = getContentResolver().openOutputStream(u);
        o.write(Base64.decode(data, Base64.DEFAULT)); o.close();
        say("הקובץ נשמר בתיקיית ההורדות");
      } catch (Exception e) { share(n, data); }
    }
    @JavascriptInterface public void share(String name, String data) {
      try {
        String n = new File(name).getName();
        FileOutputStream o = new FileOutputStream(new File(Files.dir(Main.this), n));
        o.write(Base64.decode(data, Base64.DEFAULT)); o.close();
        Uri u = new Uri.Builder().scheme("content").authority("com.togethertojoy.app.files").appendPath(n).build();
        Intent i = new Intent(Intent.ACTION_SEND).setType(mime(n)).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("", u));
        startActivity(Intent.createChooser(i, "שיתוף או שמירה"));
      } catch (Exception e) { say("הקובץ לא נשמר"); }
    }
    /** חלון החשבונות של הטלפון עצמו, בלי דפדפן. התשובה חוזרת לאתר, והשרת בודק אותה. */
    /** עדכון: שומר את הקובץ שירד מהאתר ופותח את מסך ההתקנה של הטלפון. הטלפון עצמו בודק שהחתימה זהה. */
    @JavascriptInterface public void install(String name, String data) {
      try {
        String n = new File(name).getName();
        FileOutputStream o = new FileOutputStream(new File(Files.dir(Main.this), n));
        o.write(Base64.decode(data, Base64.DEFAULT)); o.close();
        Uri u = new Uri.Builder().scheme("content").authority("com.togethertojoy.app.files").appendPath(n).build();
        startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, mime(n)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
      } catch (Exception e) { save(name, data); }
    }
    @JavascriptInterface public void google(final String client, final String nonce) {
      runOnUiThread(new Runnable() { public void run() {
        try {
          GetCredentialRequest q = new GetCredentialRequest.Builder().addCredentialOption(new GetSignInWithGoogleOption.Builder(client).setNonce(nonce).build()).build();
          CredentialManager.create(Main.this).getCredentialAsync(Main.this, q, new CancellationSignal(), getMainExecutor0(), new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
            @Override public void onResult(GetCredentialResponse r) {
              try { answer(GoogleIdTokenCredential.createFrom(r.getCredential().getData()).getIdToken(), ""); } catch (Exception e) { answer("", "bad"); }
            }
            @Override public void onError(GetCredentialException e) { answer("", e instanceof GetCredentialCancellationException ? "cancel" : String.valueOf(e.getType()) + " " + e.getMessage()); }
          });
        } catch (Throwable e) { answer("", "none " + e); }
      } });
    }
    @JavascriptInterface public void contacts() {
      runOnUiThread(new Runnable() { public void run() {
        if (checkSelfPermission(android.Manifest.permission.READ_CONTACTS) == android.content.pm.PackageManager.PERMISSION_GRANTED) readContacts();
        else requestPermissions(new String[]{android.Manifest.permission.READ_CONTACTS}, 2);
      } });
    }
    /** פותח את היומן של הטלפון עם אירוע מלא. שום דבר לא נשמר עד שמאשרים שם. */
    @JavascriptInterface public void calendar(String title, String day, String note) {
      try {
        java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US);
        f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
        long t = f.parse(day).getTime();
        startActivity(new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI).putExtra("title", title).putExtra("description", note).putExtra("allDay", true).putExtra("beginTime", t).putExtra("endTime", t + 86400000L));
      } catch (Exception e) { say("אין בטלפון יומן שאפשר לפתוח"); }
    }
    @JavascriptInterface public void print(final String title, final String html) {
      runOnUiThread(new Runnable() { public void run() {
        printer = new WebView(Main.this);
        printer.setWebViewClient(new WebViewClient() {
          @Override public void onPageFinished(WebView w, String url) {
            try { ((PrintManager) getSystemService(PRINT_SERVICE)).print(title, w.createPrintDocumentAdapter(title), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()); } catch (Exception e) { say("אין בטלפון אפשרות הדפסה"); }
          }
        });
        printer.loadDataWithBaseURL(SITE, html, "text/html", "utf-8", null);
      } });
    }
  }
}
