package com.moidela.app;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.GZIPInputStream;
import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException;

// HTTP-слой для библиотеки NewPipeExtractor (она сама ничего не качает, ей нужен «скачиватель» страниц)
public class YtHttp extends Downloader {
    public static final String UA_WEB = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0";
    static final String UA_ANDROID = "com.google.android.youtube/19.44.38 (Linux; U; Android 14; en_US) gzip";
    static final String UA_IOS = "com.google.ios.youtube/19.45.4 (iPhone16,2; U; CPU iOS 18_1_0 like Mac OS X;)";

    static boolean inited = false;

    public static synchronized void init() {
        if (inited) return;
        org.schabi.newpipe.extractor.NewPipe.init(new YtHttp(), org.schabi.newpipe.extractor.localization.Localization.DEFAULT);
        inited = true;
    }

    // User-Agent для самих потоков googlevideo зависит от клиента, которым получена ссылка (параметр c=)
    public static String uaFor(String url) {
        String u = url == null ? "" : url;
        if (u.contains("c=ANDROID")) return UA_ANDROID;
        if (u.contains("c=IOS")) return UA_IOS;
        return UA_WEB;
    }

    @Override public Response execute(Request request) throws IOException, ReCaptchaException {
        String method = request.httpMethod();
        HttpURLConnection c = (HttpURLConnection) new URL(request.url()).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(true);
        c.setRequestMethod(method);
        boolean ua = false;
        for (Map.Entry<String, List<String>> e : request.headers().entrySet()) {
            if (e.getKey() == null) continue;
            if (e.getKey().equalsIgnoreCase("User-Agent")) ua = true;
            boolean first = true;
            for (String v : e.getValue()) { if (first) c.setRequestProperty(e.getKey(), v); else c.addRequestProperty(e.getKey(), v); first = false; }
        }
        if (!ua) c.setRequestProperty("User-Agent", UA_WEB);
        byte[] data = request.dataToSend();
        if (data != null) {
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(data.length);
            OutputStream os = c.getOutputStream();
            os.write(data);
            os.close();
        }
        int code = c.getResponseCode();
        if (code == 429) { c.disconnect(); throw new ReCaptchaException("YouTube просит капчу (429)", request.url()); }
        InputStream is = code >= 400 ? c.getErrorStream() : c.getInputStream();
        String body = "";
        if (is != null) {
            String enc = c.getContentEncoding();
            if (enc != null && enc.toLowerCase().contains("gzip")) is = new GZIPInputStream(is);
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
            is.close();
            body = new String(bo.toByteArray(), "UTF-8");
        }
        Map<String, List<String>> hs = new HashMap<String, List<String>>();
        for (Map.Entry<String, List<String>> e : c.getHeaderFields().entrySet()) if (e.getKey() != null) hs.put(e.getKey(), new ArrayList<String>(e.getValue()));
        String last = c.getURL().toString();
        String msg = c.getResponseMessage();
        c.disconnect();
        return new Response(code, msg == null ? "" : msg, hs, body, last);
    }
}
