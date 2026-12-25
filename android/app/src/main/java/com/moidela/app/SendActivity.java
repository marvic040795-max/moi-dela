package com.moidela.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.MimeTypeMap;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

// «Отправить» из раздела «Файлы»: moidela://send?u=<ссылка>&n=<имя>&u=…&n=…
// Браузер умеет передавать другим приложениям только картинки, PDF, звук и видео — остальное (Excel, Word, архивы) качаем и отдаём сами.
public class SendActivity extends Activity {
    private static final String HOST = "rjiuialimbrnbriqafjl.supabase.co";           // только наше хранилище
    private static final String PATH = "/storage/v1/object/sign/attachments/";

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        if (s != null) { finish(); return; }
        final List<String> urls = new ArrayList<>(), names = new ArrayList<>();
        try {
            Uri d = getIntent().getData();
            List<String> u = d.getQueryParameters("u"), n = d.getQueryParameters("n");
            for (int i = 0; i < u.size() && i < 20; i++) {
                Uri x = Uri.parse(u.get(i));
                String p = x.getPath();
                if (!"https".equals(x.getScheme()) || !HOST.equals(x.getHost()) || p == null || !p.startsWith(PATH) || p.contains("..")) continue;
                urls.add(u.get(i));
                names.add(safeName(i < n.size() ? n.get(i) : null, i));
            }
        } catch (Exception e) { /* пустой список — покажем ошибку ниже */ }
        if (urls.isEmpty()) { Toast.makeText(this, "Нечего отправлять", Toast.LENGTH_SHORT).show(); finish(); return; }
        Toast.makeText(this, "Готовлю файл…", Toast.LENGTH_SHORT).show();
        new Thread(new Runnable() { public void run() {
            final ArrayList<File> got = new ArrayList<>();
            try {
                File root = new File(getCacheDir(), "send");
                clean(root, System.currentTimeMillis() - 3600_000L);       // старые копии не копим
                File dir = new File(root, String.valueOf(System.currentTimeMillis()));
                for (int i = 0; i < urls.size(); i++) {
                    File f = new File(dir, names.get(i));
                    if (f.exists()) f = new File(dir, i + "_" + names.get(i));
                    download(urls.get(i), f);
                    got.add(f);
                }
            } catch (Exception e) { got.clear(); }
            new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() { send(got); } });
        } }).start();
    }

    private void send(ArrayList<File> files) {
        if (files.isEmpty()) { Toast.makeText(this, "Не удалось скачать файл — проверьте связь", Toast.LENGTH_LONG).show(); finish(); return; }
        try {
            ArrayList<Uri> uris = new ArrayList<>();
            String type = null;
            for (File f : files) {
                uris.add(FileProvider.getUriForFile(this, getPackageName() + ".send", f));
                String t = mime(f.getName());
                type = type == null || type.equals(t) ? t : "*/*";
            }
            Intent i = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
            i.setType(type);
            if (uris.size() == 1) i.putExtra(Intent.EXTRA_STREAM, uris.get(0));
            else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
            ClipData cd = ClipData.newRawUri("", uris.get(0));
            for (int k = 1; k < uris.size(); k++) cd.addItem(new ClipData.Item(uris.get(k)));
            i.setClipData(cd);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent ch = Intent.createChooser(i, "Отправить");
            ch.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(ch);
        } catch (Exception e) { Toast.makeText(this, "Не удалось отправить", Toast.LENGTH_LONG).show(); }
        finish();
    }

    private static String safeName(String n, int i) {
        String s = n == null ? "" : n.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", " ").trim();
        while (s.startsWith(".")) s = s.substring(1);
        if (s.length() > 100) {   // длинные имена режем, расширение сохраняем
            int d = s.lastIndexOf('.');
            String ext = d > 0 && s.length() - d <= 10 ? s.substring(d) : "";
            s = s.substring(0, 100 - ext.length()) + ext;
        }
        return s.length() == 0 ? "Файл " + (i + 1) : s;
    }

    private static String mime(String name) {
        int d = name.lastIndexOf('.');
        String t = d < 0 ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substring(d + 1).toLowerCase(Locale.ROOT));
        return t == null ? "application/octet-stream" : t;
    }

    private static void download(String url, File to) throws Exception {
        to.getParentFile().mkdirs();
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(60000);
            h.setInstanceFollowRedirects(false);
            if (h.getResponseCode() != 200) throw new Exception("http");
            InputStream in = h.getInputStream();
            OutputStream out = new FileOutputStream(to);
            try {
                byte[] buf = new byte[32768];
                int n;
                long total = 0;
                while ((n = in.read(buf)) > 0) {
                    total += n;
                    if (total > 60L * 1024 * 1024) throw new Exception("size");
                    out.write(buf, 0, n);
                }
            } finally { out.close(); in.close(); }
        } finally { h.disconnect(); }
    }

    // чистим только собственный временный кэш отправки
    private static void clean(File dir, long olderThan) {
        File[] subs = dir.listFiles();
        if (subs == null) return;
        for (File sub : subs) {
            if (sub.lastModified() > olderThan) continue;
            File[] fs = sub.listFiles();
            if (fs != null) for (File f : fs) f.delete();
            sub.delete();
        }
    }
}
