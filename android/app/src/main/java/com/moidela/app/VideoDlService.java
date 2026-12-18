package com.moidela.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.IBinder;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.schabi.newpipe.extractor.stream.DeliveryMethod;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.VideoStream;

// Скачивание видео с YouTube на телефон (ссылка из «Поделиться»). Работает в фоне, прогресс — в уведомлении.
// Видео ≤720p: отдельно картинка (H.264) и звук (AAC), склеиваются MediaMuxer в один mp4; если так нельзя — готовый файл 360p.
public class VideoDlService extends Service {
    static final String CH = "yt_dl";
    static final int NID_RUN = 7301;
    static final long CHUNK = 8L * 1024 * 1024;
    static final int MAXH = 720;
    ExecutorService ex = Executors.newSingleThreadExecutor();
    NotificationManager nm;
    int doneId = 7310;

    public static void start(Context c, String url) {
        Intent i = new Intent(c, VideoDlService.class).putExtra("url", url);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent in, int flags, int startId) {
        nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel(CH, "Скачивание видео", NotificationManager.IMPORTANCE_LOW));
        final String url = in == null ? null : in.getStringExtra("url");
        Notification n = build("Готовлюсь…", "Ищу видео", -1, true);
        if (Build.VERSION.SDK_INT >= 29) startForeground(NID_RUN, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); else startForeground(NID_RUN, n);
        if (url == null) { stopSelf(startId); return START_NOT_STICKY; }
        final int sid = startId;
        ex.execute(new Runnable() { public void run() {
            try { work(url); } catch (Throwable e) { fail(e); }
            finally { stopSelf(sid); }
        } });
        return START_NOT_STICKY;
    }

    Notification build(String title, String text, int pct, boolean ongoing) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_tile).setContentTitle(title).setContentText(text).setOngoing(ongoing).setOnlyAlertOnce(true).setShowWhen(false);
        if (ongoing) b.setProgress(100, Math.max(pct, 0), pct < 0);
        return b.build();
    }

    void upd(String title, String text, int pct) { nm.notify(NID_RUN, build(title, text, pct, true)); }

    void fail(Throwable e) {
        String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
        if (m.length() > 160) m = m.substring(0, 160);
        nm.cancel(NID_RUN);
        nm.notify(doneId++, build("Не удалось скачать видео", m, 0, false));
    }

    static String safe(String s) {
        String r = s == null ? "" : s.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", " ").replaceAll("\\s+", " ").trim();
        if (r.length() > 90) r = r.substring(0, 90).trim();
        return r.length() == 0 ? "Видео" : r;
    }

    // размер потока из параметра clen в ссылке (если есть)
    static long clen(String u) {
        try {
            int i = u.indexOf("clen=");
            if (i < 0) return -1;
            int j = i + 5, k = j;
            while (k < u.length() && Character.isDigit(u.charAt(k))) k++;
            return k > j ? Long.parseLong(u.substring(j, k)) : -1;
        } catch (Exception e) { return -1; }
    }

    long base = 0, all = 0;   // для общего процента: уже скачано / всего
    String phase = "";
    String ttl = "";

    void work(String link) throws Exception {
        YtHttp.init();
        StreamInfo info = StreamInfo.getInfo(link);
        ttl = safe(info.getName());
        upd(ttl, "Выбираю качество", -1);
        VideoStream vs = null; AudioStream as = null;
        for (VideoStream v : info.getVideoOnlyStreams()) {
            if (v.getFormat() != org.schabi.newpipe.extractor.MediaFormat.MPEG_4 || v.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP || !v.isUrl()) continue;
            String cd = v.getCodec() == null ? "" : v.getCodec();
            if (!cd.startsWith("avc")) continue;
            if (v.getHeight() > MAXH) continue;
            if (vs == null || v.getHeight() > vs.getHeight() || (v.getHeight() == vs.getHeight() && v.getBitrate() > vs.getBitrate())) vs = v;
        }
        for (AudioStream a : info.getAudioStreams()) {
            if (a.getFormat() != org.schabi.newpipe.extractor.MediaFormat.M4A || a.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP || !a.isUrl()) continue;
            if (as == null || a.getAverageBitrate() > as.getAverageBitrate()) as = a;
        }
        File dir = getCacheDir();
        File fv = new File(dir, "yt_v.tmp"), fa = new File(dir, "yt_a.tmp"), fo = new File(dir, "yt_out.mp4");
        fv.delete(); fa.delete(); fo.delete();
        String q;
        try {
            if (vs != null && as != null) {
                long tv = clen(vs.getContent()), ta = clen(as.getContent());
                all = tv > 0 && ta > 0 ? tv + ta : -1;
                base = 0;
                q = vs.getHeight() + "p";
                phase = "Скачиваю видео " + q;
                fetch(vs.getContent(), fv, tv);
                base = tv > 0 ? tv : fv.length();
                phase = "Скачиваю звук";
                fetch(as.getContent(), fa, ta);
                upd(ttl, "Собираю файл", -1);
                mux(fv, fa, fo);
            } else {
                // запасной путь: готовый файл (обычно 360p)
                VideoStream pv = null;
                for (VideoStream v : info.getVideoStreams()) {
                    if (v.getFormat() != org.schabi.newpipe.extractor.MediaFormat.MPEG_4 || v.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP || !v.isUrl()) continue;
                    if (pv == null || v.getHeight() > pv.getHeight()) pv = v;
                }
                if (pv == null) throw new Exception("YouTube не отдал подходящих потоков (видео могло быть закрыто или с возрастным ограничением)");
                q = pv.getHeight() + "p";
                all = clen(pv.getContent()); base = 0;
                phase = "Скачиваю видео " + q;
                fetch(pv.getContent(), fo, all);
            }
        } finally { fv.delete(); fa.delete(); }
        upd(ttl, "Сохраняю в «Видео»", -1);
        Uri saved = save(fo, ttl);
        fo.delete();
        nm.cancel(NID_RUN);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_tile).setContentTitle("Видео скачано · " + q).setContentText(ttl + " — Галерея → Мои дела").setAutoCancel(true);
        if (saved != null) {
            Intent vi = new Intent(Intent.ACTION_VIEW).setDataAndType(saved, "video/mp4").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            b.setContentIntent(PendingIntent.getActivity(this, doneId, vi, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        }
        nm.notify(doneId++, b.build());
    }

    // качаем кусками по 8 МБ через параметр range (так googlevideo отдаёт на полной скорости, без «троттлинга»)
    void fetch(String url, File out, long total) throws Exception {
        FileOutputStream fo = new FileOutputStream(out);
        try {
            long off = 0;
            byte[] buf = new byte[65536];
            long lastUi = 0;
            while (true) {
                if (total > 0 && off >= total) break;
                long end = off + CHUNK - 1;
                if (total > 0 && end >= total) end = total - 1;
                long got = 0;
                Exception last = null;
                for (int attempt = 0; attempt < 3; attempt++) {
                    got = 0;
                    try {
                        HttpURLConnection c = (HttpURLConnection) new URL(url + (url.contains("?") ? "&" : "?") + "range=" + off + "-" + end).openConnection();
                        c.setConnectTimeout(20000); c.setReadTimeout(30000);
                        c.setRequestProperty("User-Agent", YtHttp.uaFor(url));
                        int code = c.getResponseCode();
                        if (code == 416) { c.disconnect(); return; }
                        if (code != 200 && code != 206) { c.disconnect(); throw new Exception("YouTube ответил " + code + " при скачивании (ссылка устарела или доступ закрыт)"); }
                        InputStream is = c.getInputStream();
                        int n;
                        while ((n = is.read(buf)) > 0) {
                            fo.write(buf, 0, n); got += n;
                            long now = System.currentTimeMillis();
                            if (now - lastUi > 700) { lastUi = now; progress(off + got); }
                        }
                        is.close(); c.disconnect();
                        last = null;
                        break;
                    } catch (Exception e) {
                        last = e;
                        fo.getChannel().truncate(off); fo.getChannel().position(off);   // откат куска и повтор
                        if (e.getMessage() != null && e.getMessage().startsWith("YouTube ответил")) throw e;
                    }
                }
                if (last != null) throw last;
                off += got;
                if (got == 0 || (total <= 0 && got < CHUNK)) break;
            }
        } finally { fo.close(); }
    }

    void progress(long cur) {
        if (all > 0) {
            int pct = (int) Math.min(99, (base + cur) * 100 / all);
            upd(ttl, phase + " · " + pct + "%", pct);
        } else upd(ttl, phase + " · " + ((base + cur) / (1024 * 1024)) + " МБ", -1);
    }

    static int track(MediaExtractor e, String prefix) {
        for (int i = 0; i < e.getTrackCount(); i++) {
            String m = e.getTrackFormat(i).getString(MediaFormat.KEY_MIME);
            if (m != null && m.startsWith(prefix)) return i;
        }
        return -1;
    }

    void mux(File v, File a, File out) throws Exception {
        MediaExtractor ve = new MediaExtractor(), ae = new MediaExtractor();
        MediaMuxer mx = null;
        boolean started = false;
        try {
            ve.setDataSource(v.getPath()); ae.setDataSource(a.getPath());
            int vt = track(ve, "video/"), at = track(ae, "audio/");
            if (vt < 0 || at < 0) throw new Exception("В скачанных файлах нет видео или звука");
            mx = new MediaMuxer(out.getPath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
            int vi = mx.addTrack(ve.getTrackFormat(vt)), ai = mx.addTrack(ae.getTrackFormat(at));
            mx.start(); started = true;
            copy(ve, vt, mx, vi);
            copy(ae, at, mx, ai);
        } finally {
            try { if (mx != null) { if (started) mx.stop(); mx.release(); } } catch (Exception e) { }
            ve.release(); ae.release();
        }
    }

    static void copy(MediaExtractor e, int t, MediaMuxer mx, int idx) {
        e.selectTrack(t);
        ByteBuffer buf = ByteBuffer.allocate(4 * 1024 * 1024);
        MediaCodec.BufferInfo bi = new MediaCodec.BufferInfo();
        while (true) {
            buf.clear();
            int sz = e.readSampleData(buf, 0);
            if (sz < 0) break;
            bi.offset = 0; bi.size = sz; bi.presentationTimeUs = e.getSampleTime();
            bi.flags = (e.getSampleFlags() & MediaExtractor.SAMPLE_FLAG_SYNC) != 0 ? MediaCodec.BUFFER_FLAG_KEY_FRAME : 0;
            mx.writeSampleData(idx, buf, bi);
            e.advance();
        }
        e.unselectTrack(t);
    }

    // кладём в общую папку «Фильмы/Мои дела» — видно в Галерее и любом плеере
    Uri save(File f, String name) throws Exception {
        String fn = name + ".mp4";
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Video.Media.DISPLAY_NAME, fn);
            cv.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
            cv.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Мои дела");
            cv.put(MediaStore.Video.Media.IS_PENDING, 1);
            Uri u = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, cv);
            if (u == null) throw new Exception("Не удалось создать файл в «Фильмах»");
            OutputStream os = getContentResolver().openOutputStream(u);
            InputStream is = new FileInputStream(f);
            byte[] buf = new byte[65536]; int n;
            while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
            is.close(); os.close();
            ContentValues c2 = new ContentValues();
            c2.put(MediaStore.Video.Media.IS_PENDING, 0);
            getContentResolver().update(u, c2, null, null);
            return u;
        }
        File d = getExternalFilesDir(Environment.DIRECTORY_MOVIES);
        File o = new File(d, fn);
        FileInputStream is = new FileInputStream(f); FileOutputStream os = new FileOutputStream(o);
        byte[] buf = new byte[65536]; int n;
        while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
        is.close(); os.close();
        return null;
    }
}
