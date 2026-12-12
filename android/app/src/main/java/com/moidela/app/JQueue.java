package com.moidela.app;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.UUID;

/**
 * Очередь записей журнала на телефоне: запись сначала кладётся сюда (и сразу считается сделанной — от её конца считается следующий отрезок),
 * потом уходит на сервер. Нет связи — лежит в очереди и отправляется при ближайшей синхронизации / следующем вопросе / открытии карточки.
 * У каждой записи свой id: сервер игнорирует повторную отправку, дублей не будет.
 */
final class JQueue {
    private static final String K = "jq";
    private static final Object LOCK = new Object();

    static JSONArray load(SharedPreferences sp) {
        try { return new JSONArray(sp.getString(K, "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    static int pending(Context c) { return load(Store.p(c)).length(); }

    static void add(Context c, String title, long st, long en, String cat, String val) {
        synchronized (LOCK) {
            SharedPreferences sp = Store.p(c);
            JSONArray a = load(sp);
            try {
                JSONObject o = new JSONObject().put("id", UUID.randomUUID().toString()).put("title", title).put("start", st).put("end", en).put("ts", System.currentTimeMillis());
                if (cat != null && cat.length() > 0) o.put("cat", cat);
                if (val != null && val.length() > 0) o.put("val", val);
                a.put(o);
            } catch (Exception e) { return; }
            sp.edit().putString(K, a.toString()).apply();
        }
    }

    /** отправить всё, что накопилось; true — очередь пуста. Вызывать не из главного потока. */
    static boolean flush(Context c) {
        if (!Store.linked(c)) return false;
        synchronized (LOCK) {
            SharedPreferences sp = Store.p(c);
            JSONArray a = load(sp);
            if (a.length() == 0) return true;
            JSONArray left = new JSONArray();
            boolean stop = false;
            long now = System.currentTimeMillis();
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.optJSONObject(i);
                if (o == null) continue;
                if (stop) { left.put(o); continue; }
                String res = null;
                try {
                    JSONObject j = new JSONObject().put("id", o.optString("id")).put("title", o.optString("title")).put("start", o.optLong("start")).put("end", o.optLong("end"));
                    if (o.has("cat")) j.put("cat", o.optString("cat"));
                    if (o.has("val")) j.put("val", o.optString("val"));
                    res = Net.post(Store.api(c, "jr", ""), j.toString());
                } catch (Exception e) { /* ниже */ }
                if (res != null) continue;                                   // ушла
                if (now - o.optLong("ts", now) > 14 * 86400e3) continue;    // совсем старая и не принимается — не держим вечно
                left.put(o); stop = true;                                    // нет связи — остальные не мучаем
            }
            sp.edit().putString(K, left.toString()).apply();
            return left.length() == 0;
        }
    }
}
