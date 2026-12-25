package com.moidela.app;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * «Что делал?»: отрезок (с конца прошлой записи до сейчас) делится ПОРОВНУ между делами.
 * Дело = строка: текст, один тег (цель или тема — выбор из списка, автоподбор по тексту), оценка 🟢⚪🔴.
 * Новая пустая строка появляется, когда заполнена последняя. Каждое дело — отдельная запись журнала.
 */
public class JournalActivity extends Activity {
    static volatile boolean visible;
    static java.lang.ref.WeakReference<JournalActivity> open = new java.lang.ref.WeakReference<>(null);
    static final int ACC = Color.parseColor("#6D5CE8"), ACC2 = Color.parseColor("#8B7CF6"), WARN = Color.parseColor("#F59E0B");
    static final String[] VK = {"u", "n", "x"};
    static final int[] VC = {Color.parseColor("#22C55E"), Color.parseColor("#94A3B8"), Color.parseColor("#EF4444")};

    /** темы окна: светлая (по умолчанию), тёплая, графит, тёмная, как в системе */
    static final String[] THEMES = {"light", "warm", "graphite", "dark", "sys"};
    static final String[] THEME_NAMES = {"Светлая", "Тёплая", "Графит", "Тёмная", "Как в системе"};
    int cBd2, cCard, cFld, cIt, cBd, cTx, cMut, cMin, cDd, cHl, cShade, cOnG, cOnR, cOnN;
    boolean dark;

    void palette() {
        String th = Store.p(this).getString("jr_theme", "light");
        if ("sys".equals(th)) th = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES ? "dark" : "light";
        String[] p;
        if ("warm".equals(th)) p = new String[]{"#FBF6EE", "#F1E9DC", "#F6EFE3", "#E6DAC6", "#3B2F23", "#8A7A66", "#9A5B1F", "#FFFDF8", "#F3E6D0", "#8C3C2814", "#BBF7D0", "#FECACA", "#E6DAC6"};
        else if ("graphite".equals(th)) p = new String[]{"#2B303B", "#373D4A", "#323845", "#434A59", "#F1F5F9", "#A3ADBF", "#C7D2FE", "#373D4A", "#434A59", "#B3000000", "#14532D", "#5B1D1D", "#4B5366"};
        else if ("dark".equals(th)) p = new String[]{"#1E2330", "#2A3142", "#252B3A", "#2F3749", "#F1F5F9", "#94A3B8", "#C7D2FE", "#2A3142", "#343C50", "#B3000000", "#14532D", "#5B1D1D", "#3A4357"};
        else p = new String[]{"#F2F4F8", "#F6F8FB", "#FFFFFF", "#CBD3E0", "#0F172A", "#64748B", "#4F46E5", "#FFFFFF", "#EEF2FF", "#8C0F172A", "#BBF7D0", "#FECACA", "#E2E8F0"};
        cCard = col(p[0]); cFld = col(p[1]); cIt = col(p[2]); cBd = col(p[3]); cTx = col(p[4]); cMut = col(p[5]); cMin = col(p[6]);
        cDd = col(p[7]); cHl = col(p[8]); cShade = col(p[9]); cOnG = col(p[10]); cOnR = col(p[11]); cOnN = col(p[12]);
        dark = "graphite".equals(th) || "dark".equals(th);
        cBd2 = (dark || "warm".equals(th)) ? cBd : col("#B2BDCF");
    }
    static int col(String s) { return Color.parseColor(s); }

    int dp(float v) { return (int) (v * getResources().getDisplayMetrics().density + 0.5f); }
    GradientDrawable rr(int color, float radiusDp) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(dp(radiusDp)); return g; }
    GradientDrawable rrs(int color, float radiusDp, int stroke, int sw) { GradientDrawable g = rr(color, radiusDp); g.setStroke(dp(sw), stroke); return g; }
    TextView tv(String s, float sp, int color, boolean bold) { TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(color); if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); return t; }

    // ── состояние ──
    long start, endT;          // отрезок записи
    boolean timer, startPicked, endPicked;
    LinearLayout list, chips;
    TextView rngTv, sumL, sumR, saveB;
    EditText stB, enB;
    ScrollView body;
    final android.os.Handler ui = new android.os.Handler(android.os.Looper.getMainLooper());
    final ArrayList<Item> items = new ArrayList<>();
    // справочники из кэша/сервера
    final ArrayList<String[]> goals = new ArrayList<>();      // {tg, t}
    final ArrayList<String> tags = new ArrayList<>();         // все темы по частоте
    final Map<String, Integer> tagMin = new HashMap<>();      // минут за 30 дней
    final ArrayList<Object[]> hist = new ArrayList<>();       // {title, tag, n}

    class Item {
        boolean atWas; long fix = -1;
        LinearLayout root, drop;
        TextView num, min, x;
        EditText title, tag;
        TextView[] vb = new TextView[3];
        String val = "";
        boolean valMan, tagMan, tagAuto, prog;
        Runnable atRun;
        boolean filled() { return title.getText().toString().trim().length() > 0 || tag.getText().toString().trim().length() > 0; }
    }

    /** «То же» нажали в шторке, а окно открыто поверх — убрать и его (если в нём ещё ничего не набрано) */
    static void closeIfEmpty() {
        new android.os.Handler(android.os.Looper.getMainLooper()).post(new Runnable() { public void run() {
            JournalActivity a = open.get();
            if (a == null || a.isFinishing()) return;
            for (Item it : a.items) if (it.filled()) return;
            a.closeNow();
        } });
    }

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        open = new java.lang.ref.WeakReference<>(this);
        if (!Store.linked(this)) {
            Toast.makeText(this, "Сначала подключите телефон: Настройки → Интеграции → Android", Toast.LENGTH_LONG).show();
            startActivity(W.openApp(this)); finish(); return;
        }
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE | WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE);
        palette();
        final SharedPreferences sp = Store.p(this);
        JournalNotif.enable(this);
        PingReceiver.stopRepeat(this);   // окно открыто — повторные сигналы не нужны
        start = sp.getLong("jt_start", 0);
        timer = start > 0;
        endT = System.currentTimeMillis() / 60000 * 60000;
        if (!timer) { start = 0; pickStart(sp.getLong("jt_last", 0)); }
        loadCache();

        FrameLayout shade = new FrameLayout(this);
        shade.setBackgroundColor(cShade);
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable cg = rr(cCard, 28);
        cg.setCornerRadii(new float[]{dp(28), dp(28), dp(28), dp(28), 0, 0, 0, 0});
        card.setBackground(cg);
        card.setClickable(true);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-1, -1);
        lp.topMargin = dp(28);
        shade.addView(card, lp);
        setContentView(shade);

        // шапка: заголовок и отрезок
        LinearLayout hd = new LinearLayout(this); hd.setOrientation(LinearLayout.VERTICAL); hd.setPadding(dp(20), dp(18), dp(20), dp(8));
        rngTv = tv("Что делал?", 14, cMut, false);
        hd.addView(rngTv);
        // начало и конец отрезка: поля, время вписывается цифрами (1630 = 16:30)
        LinearLayout rr = new LinearLayout(this); rr.setGravity(Gravity.BOTTOM); rr.setPadding(0, dp(8), 0, 0);
        stB = timeField(true); enB = timeField(false);
        rr.addView(timeBox("Начало", stB), new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout.LayoutParams eb = new LinearLayout.LayoutParams(0, -2, 1); eb.leftMargin = dp(10);
        rr.addView(timeBox("Конец", enB), eb);
        hd.addView(rr);
        if (timer) {
            TextView drop = tv("Шёл таймер журнала · сбросить", 13, cMut, false); drop.setPadding(0, dp(8), 0, 0);
            drop.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { sp.edit().remove("jt_start").remove("jt_title").apply(); toastFinish("Таймер сброшен"); } });
            hd.addView(drop);
        }
        card.addView(hd);

        // тело: недавние + строки дел
        body = new ScrollView(this); body.setFillViewport(false);
        LinearLayout bl = new LinearLayout(this); bl.setOrientation(LinearLayout.VERTICAL); bl.setPadding(dp(16), 0, dp(16), dp(16));
        body.addView(bl);
        chips = new LinearLayout(this); chips.setOrientation(LinearLayout.VERTICAL);
        bl.addView(chips);
        list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL);
        bl.addView(list);
        card.addView(body, new LinearLayout.LayoutParams(-1, 0, 1));

        // низ: итог и кнопки
        LinearLayout ft = new LinearLayout(this); ft.setOrientation(LinearLayout.VERTICAL); ft.setPadding(dp(16), dp(10), dp(16), dp(18));
        GradientDrawable fb = new GradientDrawable(); fb.setColor(cCard); ft.setBackground(fb);
        View ln = new View(this); ln.setBackgroundColor(cFld); card.addView(ln, new LinearLayout.LayoutParams(-1, dp(1)));
        LinearLayout sr = new LinearLayout(this);
        sumL = tv("", 13.5f, cMut, false); sumR = tv("", 13.5f, cMut, false); sumR.setGravity(Gravity.END);
        sr.addView(sumL, new LinearLayout.LayoutParams(0, -2, 1)); sr.addView(sumR);
        ft.addView(sr);
        LinearLayout br = new LinearLayout(this); br.setPadding(0, dp(10), 0, 0);
        TextView skip = tv("Пропуск", 16, cTx, false); skip.setGravity(Gravity.CENTER); skip.setBackground(rrs(cIt, 16, cBd2, 2));
        skip.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { PingReceiver.cancel(getApplicationContext()); finish(); } });
        saveB = tv("Записать", 16, Color.WHITE, true); saveB.setGravity(Gravity.CENTER);
        GradientDrawable sg = rr(col("#1F6FEB"), 16); saveB.setBackground(sg); saveB.setElevation(dp(4));
        saveB.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { save(); } });
        br.addView(skip, new LinearLayout.LayoutParams(dp(110), dp(52)));
        LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(0, dp(52), 1); sl.leftMargin = dp(10);
        br.addView(saveB, sl);
        ft.addView(br);
        card.addView(ft);

        drawChips();
        addItem();
        showRange();
        items.get(0).title.requestFocus();

        final Context c = getApplicationContext();
        new Thread(new Runnable() { public void run() {   // свежие темы, цели, история «дело → тег», конец последней записи
            try { JQueue.flush(c); } catch (Throwable e) { /* накопленное без сети — отправить сначала */ }
            String r = null;
            try { r = Net.get(Store.api(c, "jrc", "")); } catch (Exception e) { /* офлайн — работаем по кэшу */ }
            if (r == null) return;
            long lst = 0;
            try {
                JSONObject o = new JSONObject(r);
                SharedPreferences.Editor ed = Store.p(c).edit();
                if (o.has("cats")) ed.putString("jr_tags", o.optJSONArray("cats").toString());
                if (o.has("goals")) ed.putString("jr_goals", o.optJSONArray("goals").toString());
                if (o.has("recent")) ed.putString("jr_recent", o.optJSONArray("recent").toString());
                if (o.has("tm")) ed.putString("jr_tm", o.optJSONObject("tm").toString());
                if (o.has("hist")) ed.putString("jr_hist", o.optJSONArray("hist").toString());
                ed.apply();
                lst = o.optLong("last", 0);
            } catch (Exception e) { return; }
            final long fl2 = Math.max(lst, Store.p(c).getLong("jt_last", 0));
            runOnUiThread(new Runnable() { public void run() {
                loadCache(); drawChips();
                if (fl2 > 0) { pickStart(fl2); showRange(); }
                for (Item it : items) { if (!it.tagMan) autoTag(it); if (it.drop.getVisibility() == View.VISIBLE) drawDrop(it); }
            } });
        } }).start();
    }

    @Override protected void onResume() {
        super.onResume(); visible = true;
        // окно долго лежало в фоне — конец отрезка подтягиваем к «сейчас», если его не правили руками
        if (stB == null) return;
        if (!endPicked) endT = Math.max(endT, System.currentTimeMillis() / 60000 * 60000);
        if (!startPicked && !timer) {   // пока окно лежало, могли записать «То же» или прошёл день
            long l = Store.p(this).getLong("jt_last", 0);
            if (l > start && l < endT && sameDay(l, endT)) start = l;
            else if (endT - start > 12 * 3600e3) { start = 0; pickStart(l); }
        }
        showRange();
    }
    @Override protected void onPause() { super.onPause(); visible = false; }
    @Override public void onBackPressed() {
        for (Item it : items) if (it.drop.getVisibility() == View.VISIBLE) { it.drop.setVisibility(View.GONE); it.tag.clearFocus(); return; }
        super.onBackPressed();
    }

    TextView pill(String s) { TextView t = tv(s, 15, cTx, true); t.setBackground(rr(cFld, 10)); t.setPadding(dp(11), dp(7), dp(11), dp(7)); return t; }

    // ── отрезок ──
    static boolean sameDay(long a, long b) { java.util.Calendar x = java.util.Calendar.getInstance(), y = java.util.Calendar.getInstance(); x.setTimeInMillis(a); y.setTimeInMillis(b); return x.get(java.util.Calendar.YEAR) == y.get(java.util.Calendar.YEAR) && x.get(java.util.Calendar.DAY_OF_YEAR) == y.get(java.util.Calendar.DAY_OF_YEAR); }
    /** начало: идущий таймер → конец последней записи сегодня (не старше 12 ч) → 30 минут назад */
    void pickStart(long last) {
        if (timer || startPicked) return;
        long now = endT;
        if (last > 0 && last < now && sameDay(last, now) && now - last <= 12 * 3600e3) start = last; else if (start <= 0) start = now - 30 * 60000L;
    }
    static String hm(long t) { return new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date(t)); }
    static String dur(long ms) {
        long m = Math.max(0, Math.round(ms / 60000.0));
        if (m < 60) return m + " мин";
        return (m / 60) + " ч" + (m % 60 > 0 ? " " + (m % 60) + " мин" : "");
    }
    static String hmm(long ms) { long m = Math.max(0, Math.round(ms / 60000.0)); return m < 60 ? m + " мин" : (m / 60) + ":" + String.format(Locale.ROOT, "%02d", m % 60); }
    void showRange() {
        if (!stB.hasFocus()) stB.setText(hm(start));
        if (!enB.hasFocus()) enB.setText(hm(endT));
        boolean bad = endT - start < 60000L;
        rngTv.setText(bad ? "Конец должен быть позже начала" : "Что делал? · " + dur(endT - start));
        rngTv.setTextColor(bad ? 0xFFDC2626 : cMut);
        split();
    }
    EditText timeField(final boolean isStart) {
        final EditText f = new EditText(this);
        f.setTextSize(24); f.setTextColor(cTx); f.setTypeface(Typeface.DEFAULT_BOLD); f.setSingleLine(); f.setGravity(Gravity.CENTER);
        f.setInputType(InputType.TYPE_CLASS_DATETIME | InputType.TYPE_DATETIME_VARIATION_TIME);
        f.setImeOptions(EditorInfo.IME_ACTION_DONE); f.setSelectAllOnFocus(true);
        f.setBackground(rrs(cFld, 14, cBd2, 2)); f.setPadding(dp(8), dp(8), dp(8), dp(8));
        f.setContentDescription(isStart ? "Начало отрезка" : "Конец отрезка");
        f.setOnFocusChangeListener(new View.OnFocusChangeListener() { public void onFocusChange(View v, boolean on) { if (!on) applyTime(isStart); } });
        f.setOnEditorActionListener(new TextView.OnEditorActionListener() { public boolean onEditorAction(TextView v, int a, KeyEvent ev) { applyTime(isStart); items.get(0).title.requestFocus(); return true; } });
        return f;
    }
    View timeBox(String label, EditText f) {
        LinearLayout b = new LinearLayout(this); b.setOrientation(LinearLayout.VERTICAL);
        TextView l = tv(label, 12.5f, cMut, false); l.setPadding(dp(4), 0, 0, dp(3));
        b.addView(l); b.addView(f, new LinearLayout.LayoutParams(-1, -2));
        return b;
    }
    /** вписанное время → отрезок; непонятное или ещё не наступившее — вернуть прежнее и сказать почему */
    boolean applyTime(boolean isStart) {
        EditText f = isStart ? stB : enB;
        long old = isStart ? start : endT;
        String typed = f.getText().toString().trim();
        if (typed.equals(hm(old))) return true;
        long t = parseTime(typed, isStart ? endT : start, isStart);
        if (t <= 0) {
            Toast.makeText(this, t == 0 ? "Время вписывается так: 1630 или 16:30" : "Это время ещё не наступило", Toast.LENGTH_SHORT).show();
            f.setText(hm(old)); return false;
        }
        if (isStart) { start = t; startPicked = true; } else { endT = t; endPicked = true; }
        f.setText(hm(t));
        showRange();
        return true;
    }
    /** «9», «930», «16:30», «16.30» → мс. 0 = непонятно, -1 = в будущем. Вчерашний день берётся, только если отрезок переходит через полночь */
    long parseTime(String v, long other, boolean isStart) {
        v = v.replaceAll("[.,\\- ]+", ":");
        int h, m;
        try {
            if (v.matches("\\d{1,2}:\\d{2}")) { String[] x = v.split(":"); h = Integer.parseInt(x[0]); m = Integer.parseInt(x[1]); }
            else if (v.matches("\\d{1,2}")) { h = Integer.parseInt(v); m = 0; }
            else if (v.matches("\\d{3,4}")) { h = Integer.parseInt(v.substring(0, v.length() - 2)); m = Integer.parseInt(v.substring(v.length() - 2)); }
            else return 0;
        } catch (Throwable e) { return 0; }
        if (h > 23 || m > 59) return 0;
        long now = System.currentTimeMillis();
        java.util.Calendar c = java.util.Calendar.getInstance(); c.setTimeInMillis(now);
        c.set(java.util.Calendar.HOUR_OF_DAY, h); c.set(java.util.Calendar.MINUTE, m); c.set(java.util.Calendar.SECOND, 0); c.set(java.util.Calendar.MILLISECOND, 0);
        long t = c.getTimeInMillis();
        if (t <= now + 60000) return t;
        c.add(java.util.Calendar.DAY_OF_YEAR, -1);
        long y = c.getTimeInMillis();
        return (isStart ? other - y : now - y) <= 12 * 3600e3 ? y : -1;
    }
    // ── справочники ──
    void loadCache() {
        SharedPreferences sp = Store.p(this);
        goals.clear(); tags.clear(); tagMin.clear(); hist.clear();
        try { JSONArray a = new JSONArray(sp.getString("jr_goals", "[]")); for (int i = 0; i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o == null) continue; String tg = o.optString("tg", ""), t = o.optString("t", ""); if (tg.length() > 0) goals.add(new String[]{tg, t}); } } catch (Exception e) { /* пусто */ }
        try { JSONArray a = new JSONArray(sp.getString("jr_tags", "[]")); for (int i = 0; i < a.length(); i++) { String t = a.optString(i, "").trim(); if (t.length() > 0) tags.add(t); } } catch (Exception e) { /* пусто */ }
        try { JSONObject o = new JSONObject(sp.getString("jr_tm", "{}")); java.util.Iterator<String> k = o.keys(); while (k.hasNext()) { String n = k.next(); tagMin.put(n.toLowerCase(), o.optInt(n)); } } catch (Exception e) { /* пусто */ }
        try { JSONArray a = new JSONArray(sp.getString("jr_hist", "[]")); for (int i = 0; i < a.length(); i++) { JSONArray x = a.optJSONArray(i); if (x != null && x.length() >= 2) { String ht = x.optString(0); hist.add(new Object[]{ht, x.optString(1), x.optInt(2, 1), nrm(ht), stems(ht)}); } } } catch (Exception e) { /* пусто */ }
    }
    boolean isGoal(String tag) {
        if (tag.startsWith("🎯")) return true;
        for (String[] g : goals) if (g[0].equalsIgnoreCase(tag)) return true;
        return false;
    }
    static String nrm(String s) { return s.toLowerCase(Locale.ROOT).replace('ё', 'е').replaceAll("[^\\p{L}\\p{N} ]+", " ").replaceAll("\\s+", " ").trim(); }
    static HashSet<String> stems(String s) {
        HashSet<String> r = new HashSet<>();
        for (String w : nrm(s).split(" ")) if (w.length() >= 3) r.add(w.length() > 5 ? w.substring(0, 5) : w);
        return r;
    }
    /** тег по тексту дела: точное совпадение с прошлыми делами, иначе по общим основам слов; чаще встречавшийся — выше */
    String guessTag(String title) {
        String q = nrm(title); if (q.length() < 2) return "";
        Map<String, Double> sc = new HashMap<>();
        for (Object[] h : hist) if (((String) h[3]).equals(q)) { String c = (String) h[1]; sc.put(c, (sc.containsKey(c) ? sc.get(c) : 0) + 100 + (Integer) h[2]); }
        if (sc.isEmpty()) {
            HashSet<String> qs = stems(title); if (qs.isEmpty()) return "";
            for (Object[] h : hist) {
                @SuppressWarnings("unchecked") HashSet<String> hs = (HashSet<String>) h[4]; int o = 0; for (String w : qs) if (hs.contains(w)) o++;
                if (o == 0) continue;
                double v = (double) o / Math.max(qs.size(), hs.size()) * Math.log(2 + (Integer) h[2]);
                String c = (String) h[1]; sc.put(c, (sc.containsKey(c) ? sc.get(c) : 0) + v);
            }
        }
        String best = ""; double bv = 0;
        for (Map.Entry<String, Double> e : sc.entrySet()) if (e.getValue() > bv) { bv = e.getValue(); best = e.getKey(); }
        return bv >= 0.3 ? best : "";
    }

    // ── недавние ──
    void drawChips() {
        chips.removeAllViews();
        SharedPreferences sp = Store.p(this);
        final String lt = sp.getString("jl_title", ""), lc = sp.getString("jl_cat", "");
        if (lt.length() == 0) return;
        String s = "↻ То же: " + (lt.length() > 30 ? lt.substring(0, 29) + "…" : lt);
        TextView ch = tv(s, 15, dark ? col("#D9CCFF") : col("#1D4FD7"), true);
        ch.setSingleLine(); ch.setEllipsize(TextUtils.TruncateAt.END); ch.setGravity(Gravity.CENTER);
        ch.setBackground(rrs(cIt, 14, cBd2, 2)); ch.setPadding(dp(12), dp(12), dp(12), dp(12));
        ch.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            boolean typed = false; for (Item x : items) if (x.filled()) typed = true;
            fillFromChip(lt, firstTag(lc));
            if (typed) return;   // уже что-то набрано — только добавить строку
            if (firstTag(lc).length() == 0) autoTag(items.get(0));
            save();   // пустое окно: «То же» = записать и закрыть
        } });
        LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(-1, -2); cl.bottomMargin = dp(2);
        chips.addView(ch, cl);
    }
    static String firstTag(String c) { if (c == null) return ""; String[] p = c.split(","); return p.length > 0 ? p[0].trim() : ""; }
    void fillFromChip(String t, String tg) {
        Item it = null;
        for (Item x : items) if (!x.filled()) { it = x; break; }
        if (it == null) { addItem(); it = items.get(items.size() - 1); }
        it.title.setText(t);
        if (tg.length() > 0) { setTag(it, tg, false); it.tagMan = true; }
        it.title.setSelection(it.title.getText().length());
    }

    // ── строки дел ──
    void addItem() {
        final Item it = new Item();
        it.atRun = new Runnable() { public void run() { if (!it.tagMan) autoTag(it); } };
        it.root = new LinearLayout(this); it.root.setOrientation(LinearLayout.VERTICAL);
        it.root.setBackground(rrs(cIt, 18, cBd, 2)); it.root.setPadding(dp(12), dp(12), dp(12), dp(12));
        LinearLayout r1 = new LinearLayout(this); r1.setGravity(Gravity.CENTER_VERTICAL);
        it.num = tv("", 13, cTx, true); it.num.setGravity(Gravity.CENTER);
        GradientDrawable nb = new GradientDrawable(); nb.setShape(GradientDrawable.OVAL); nb.setColor(cBd); it.num.setBackground(nb);
        r1.addView(it.num, new LinearLayout.LayoutParams(dp(24), dp(24)));
        it.title = new EditText(this);
        it.title.setHint("Что делал?"); it.title.setTextSize(16); it.title.setTextColor(cTx); it.title.setHintTextColor(cMut);
        it.title.setBackground(rrs(cFld, 12, cBd2, 2)); it.title.setPadding(dp(12), dp(10), dp(12), dp(10));
        it.title.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        it.title.setMaxLines(4); it.title.setImeOptions(EditorInfo.IME_ACTION_NEXT);
        LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(0, -2, 1); tl.leftMargin = dp(10);
        r1.addView(it.title, tl);
        final EditText mf = new EditText(this); it.min = mf;
        mf.setTextSize(13.5f); mf.setTextColor(cMin); mf.setTypeface(Typeface.DEFAULT_BOLD); mf.setSingleLine(); mf.setGravity(Gravity.CENTER);
        mf.setInputType(InputType.TYPE_CLASS_TEXT); mf.setImeOptions(EditorInfo.IME_ACTION_DONE); mf.setSelectAllOnFocus(false);
        mf.setBackground(rrs(cFld, 10, cBd2, 2)); mf.setPadding(dp(6), dp(7), dp(6), dp(7));
        mf.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence x, int a, int b, int c) {}
            public void onTextChanged(CharSequence x, int a, int b, int c) {}
            public void afterTextChanged(Editable e) { if (it.prog) return; it.fix = parseMin(e.toString()); split(); }
        });
        mf.setOnFocusChangeListener(new View.OnFocusChangeListener() { public void onFocusChange(View v, boolean f) {
            if (f && it.fix < 0) { it.prog = true; mf.setText(""); it.prog = false; }
            if (!f) split();
        } });
        LinearLayout.LayoutParams ml = new LinearLayout.LayoutParams(dp(66), -2); ml.leftMargin = dp(6);
        r1.addView(mf, ml);
        it.x = tv("×", 20, cMut, false); it.x.setGravity(Gravity.CENTER);
        it.x.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { removeItem(it); } });
        r1.addView(it.x, new LinearLayout.LayoutParams(dp(30), dp(40)));
        it.root.addView(r1);

        LinearLayout r2 = new LinearLayout(this); r2.setGravity(Gravity.CENTER_VERTICAL); r2.setPadding(dp(34), dp(10), 0, 0);
        it.tag = new EditText(this);
        it.tag.setHint("Тег ▾"); it.tag.setTextSize(14.5f); it.tag.setTextColor(cTx); it.tag.setHintTextColor(cMut); it.tag.setSingleLine();
        it.tag.setBackground(rrs(cFld, 12, cBd2, 2)); it.tag.setPadding(dp(11), dp(9), dp(11), dp(9));
        it.tag.setImeOptions(EditorInfo.IME_ACTION_DONE);
        it.tag.setEllipsize(TextUtils.TruncateAt.END);
        r2.addView(it.tag, new LinearLayout.LayoutParams(0, dp(42), 1));
        LinearLayout vr = new LinearLayout(this); vr.setBackground(rr(cFld, 12)); vr.setPadding(dp(3), dp(3), dp(3), dp(3));
        for (int i = 0; i < 3; i++) {
            final int k = i;
            it.vb[i] = new TextView(this);
            it.vb[i].setOnClickListener(new View.OnClickListener() { public void onClick(View v) { it.valMan = true; it.val = it.val.equals(VK[k]) ? "" : VK[k]; paintVal(it); } });
            LinearLayout.LayoutParams vp = new LinearLayout.LayoutParams(dp(38), dp(36)); if (i > 0) vp.leftMargin = dp(2);
            vr.addView(it.vb[i], vp);
        }
        LinearLayout.LayoutParams vl = new LinearLayout.LayoutParams(-2, -2); vl.leftMargin = dp(8);
        r2.addView(vr, vl);
        it.root.addView(r2);
        it.drop = new LinearLayout(this); it.drop.setOrientation(LinearLayout.VERTICAL); it.drop.setVisibility(View.GONE);
        it.drop.setBackground(rrs(cDd, 14, cBd, 1));
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(-1, -2); dl.leftMargin = dp(34); dl.topMargin = dp(6);
        it.root.addView(it.drop, dl);
        paintVal(it);

        it.title.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable e) {
                ensureEmpty(); split();
                if (!it.tagMan) { ui.removeCallbacks(it.atRun); ui.postDelayed(it.atRun, 300); }
            }
        });
        it.title.setOnEditorActionListener(new TextView.OnEditorActionListener() { public boolean onEditorAction(TextView v, int a, KeyEvent ev) { it.tag.requestFocus(); return true; } });
        it.tag.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable e) {
                if (it.prog) return;
                it.tagMan = e.toString().trim().length() > 0; it.tagAuto = false; it.tag.setTextColor(cTx); it.tag.setTypeface(Typeface.DEFAULT);
                if (it.tag.hasFocus()) drawDrop(it);
                ensureEmpty(); split();
            }
        });
        it.tag.setOnFocusChangeListener(new View.OnFocusChangeListener() { public void onFocusChange(View v, boolean f) {
            if (f) { if (it.tagAuto) { it.prog = true; it.tag.setText(""); it.prog = false; it.tagAuto = false; it.tagMan = false; it.tag.setTextColor(cTx); it.tag.setTypeface(Typeface.DEFAULT); it.atWas = true; }
                drawDrop(it); it.drop.setVisibility(View.VISIBLE); scrollTo(it.drop); }
            else { it.drop.setVisibility(View.GONE); if (it.atWas && it.tag.getText().toString().trim().length() == 0) { it.atWas = false; autoTag(it); } it.atWas = false; }
        } });
        it.tag.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { drawDrop(it); it.drop.setVisibility(View.VISIBLE); scrollTo(it.drop); } });
        it.tag.setOnEditorActionListener(new TextView.OnEditorActionListener() { public boolean onEditorAction(TextView v, int a, KeyEvent ev) {
            it.drop.setVisibility(View.GONE);
            int i = items.indexOf(it);
            if (i >= 0 && i + 1 < items.size()) items.get(i + 1).title.requestFocus(); else it.tag.clearFocus();
            return true;
        } });

        LinearLayout.LayoutParams il = new LinearLayout.LayoutParams(-1, -2); il.topMargin = dp(10);
        list.addView(it.root, il);
        items.add(it);
        renum();
    }
    void scrollTo(final View v) { body.postDelayed(new Runnable() { public void run() { int[] a = new int[2], b = new int[2]; v.getLocationInWindow(a); body.getLocationInWindow(b); int bottom = a[1] + v.getHeight() - b[1]; if (bottom > body.getHeight()) body.smoothScrollBy(0, bottom - body.getHeight() + dp(12)); } }, 120); }

    void removeItem(Item it) {
        if (items.size() <= 1) { it.prog = true; it.title.setText(""); it.tag.setText(""); it.prog = false; it.tagMan = false; it.tagAuto = false; it.val = ""; it.valMan = false; it.fix = -1; paintVal(it); split(); return; }
        list.removeView(it.root); items.remove(it); renum(); ensureEmpty(); split();
    }
    /** последняя строка всегда пустая: заполнил — появилась следующая; лишних пустых не держим */
    void ensureEmpty() {
        Item last = items.get(items.size() - 1);
        if (last.filled()) { addItem(); return; }
        for (int i = items.size() - 2; i >= 0; i--) {
            Item it = items.get(i);
            if (it.filled() || it.title.hasFocus() || it.tag.hasFocus()) break;
            list.removeView(it.root); items.remove(i);
        }
        renum();
    }
    void renum() {
        for (int i = 0; i < items.size(); i++) {
            Item it = items.get(i); boolean last = i == items.size() - 1 && i > 0 && !it.filled();
            it.num.setText(String.valueOf(i + 1));
            it.root.setBackground(rrs(cIt, 18, cBd, 2));
            it.x.setVisibility(last ? View.INVISIBLE : View.VISIBLE);
            it.title.setHint(i == 0 ? "Что делал?" : "Ещё дело…");
        }
    }
    GradientDrawable dashed() { GradientDrawable g = new GradientDrawable(); g.setColor(Color.TRANSPARENT); g.setCornerRadius(dp(18)); g.setStroke(dp(1.5f), cBd, dp(6), dp(4)); return g; }

    void setTag(Item it, String tg, boolean auto) {
        it.prog = true; it.tag.setText(tg); it.prog = false;
        it.tagAuto = auto; it.tagMan = !auto && tg.length() > 0;
        it.tag.setTextColor(auto ? cMut : cTx);
        it.tag.setTypeface(auto ? Typeface.defaultFromStyle(Typeface.ITALIC) : Typeface.DEFAULT);
        if (isGoal(tg) && !it.valMan) { it.val = "u"; paintVal(it); }
        else if (auto && !it.valMan && "u".equals(it.val)) { it.val = ""; paintVal(it); }
        ensureEmpty(); split();
    }
    void autoTag(Item it) {
        if (it.tag.hasFocus()) return;
        String g = guessTag(it.title.getText().toString());
        if (g.length() > 0) { if (!g.equals(it.tag.getText().toString())) setTag(it, g, true); }
        else if (it.tagAuto) { setTag(it, "", true); it.tagAuto = false; }
    }

    /** выпадающий список тегов: цели, затем темы (частые за месяц сверху), фильтр по набранному, «＋ Новый тег» */
    void drawDrop(final Item it) {
        it.drop.removeAllViews();
        String q = it.tagAuto ? "" : nrm(it.tag.getText().toString());
        int n = 0;
        ArrayList<String[]> gl = new ArrayList<>();
        for (String[] g : goals) if (q.length() == 0 || nrm(g[0]).contains(q) || nrm(g[1]).contains(q)) gl.add(g);
        if (!gl.isEmpty()) { it.drop.addView(sec("Цели")); for (String[] g : gl) { it.drop.addView(opt(it, g[0], col("#F59E0B"), "")); n++; } }
        ArrayList<String> tl = new ArrayList<>();
        for (String t : tags) if (!isGoal(t) && (q.length() == 0 || nrm(t).contains(q))) tl.add(t);
        java.util.Collections.sort(tl, new java.util.Comparator<String>() { public int compare(String a, String b) { return mins(b) - mins(a); } });
        if (!tl.isEmpty()) {
            it.drop.addView(sec(q.length() == 0 ? "Теги — частые сверху" : "Теги"));
            int k = 0;
            for (String t : tl) { if (k++ >= (q.length() == 0 ? 30 : 12)) break; int m = mins(t); it.drop.addView(opt(it, t, dot(t), m >= 60 ? (m / 60) + " ч за мес" : m > 0 ? m + " мин" : "")); n++; }
        }
        String raw = it.tag.getText().toString().trim();
        boolean exact = false;
        for (String t : tags) if (t.equalsIgnoreCase(raw)) exact = true;
        for (String[] g : goals) if (g[0].equalsIgnoreCase(raw)) exact = true;
        if (!it.tagAuto && raw.length() > 0 && !exact) {
            final String nt = raw.replace(",", " ");
            TextView a = tv("＋ Новый тег «" + nt + "»", 15, ACC2, false); a.setPadding(dp(12), dp(12), dp(12), dp(12));
            a.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pick(it, nt); } });
            it.drop.addView(a); n++;
        }
        if (n == 0) { TextView e = tv("Тегов пока нет — впиши новый", 14, cMut, false); e.setPadding(dp(12), dp(12), dp(12), dp(12)); it.drop.addView(e); }
    }
    int mins(String t) { Integer v = tagMin.get(t.toLowerCase()); return v == null ? 0 : v; }
    int dot(String t) { int h = 0; for (char ch : t.toLowerCase().toCharArray()) h = h * 31 + ch; float[] hsv = {Math.abs(h % 360), 0.55f, 0.85f}; return Color.HSVToColor(hsv); }
    TextView sec(String s) { TextView t = tv(s.toUpperCase(Locale.getDefault()), 11.5f, cMut, true); t.setLetterSpacing(0.05f); t.setPadding(dp(12), dp(9), dp(12), dp(4)); return t; }
    View opt(final Item it, final String tag, int dc, String meta) {
        LinearLayout r = new LinearLayout(this); r.setGravity(Gravity.CENTER_VERTICAL); r.setPadding(dp(12), dp(11), dp(12), dp(11));
        View d = new View(this); GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(dc); d.setBackground(g);
        r.addView(d, new LinearLayout.LayoutParams(dp(9), dp(9)));
        TextView t = tv(tag, 15, cTx, false); t.setSingleLine(); t.setEllipsize(TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(0, -2, 1); tl.leftMargin = dp(9); r.addView(t, tl);
        if (meta.length() > 0) r.addView(tv(meta, 12.5f, cMut, false));
        if (tag.equalsIgnoreCase(it.tag.getText().toString().trim())) r.setBackgroundColor(cHl);
        r.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pick(it, tag); } });
        return r;
    }
    void pick(Item it, String tag) {
        setTag(it, tag, false);
        it.drop.setVisibility(View.GONE);
        it.tag.clearFocus();
        int i = items.indexOf(it);
        if (i >= 0 && i + 1 < items.size()) items.get(i + 1).title.requestFocus();
    }

    void paintVal(Item it) {
        for (int i = 0; i < 3; i++) {
            boolean on = it.val.equals(VK[i]);
            GradientDrawable ring = new GradientDrawable(); ring.setShape(GradientDrawable.OVAL); ring.setStroke(dp(2), VC[i]); ring.setColor(on ? VC[i] : Color.TRANSPARENT); ring.setSize(dp(15), dp(15));
            GradientDrawable bg = rr(on ? (i == 0 ? cOnG : i == 2 ? cOnR : cOnN) : Color.TRANSPARENT, 9);
            android.graphics.drawable.LayerDrawable ld = new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[]{bg, ring});
            int ix = (dp(38) - dp(15)) / 2, iy = (dp(36) - dp(15)) / 2;
            ld.setLayerInset(1, ix, iy, ix, iy);
            it.vb[i].setBackground(ld);
            it.vb[i].setContentDescription(i == 0 ? "Полезно" : i == 1 ? "Нейтрально" : "Зря");
        }
    }

    /** «90», «1:30», «1,5ч», «45м» → мс; пусто/непонятно → -1 (считается само) */
    static long parseMin(String t) {
        t = t.trim().toLowerCase(Locale.ROOT).replace(',', '.'); if (t.length() == 0) return -1;
        try {
            if (t.contains(":")) { String[] a = t.split(":"); return (Long.parseLong(a[0].trim()) * 60 + Long.parseLong(a[1].replaceAll("[^0-9]", ""))) * 60000L; }
            boolean h = t.endsWith("ч") || t.endsWith("h"); String n = t.replaceAll("[^0-9.]", ""); if (n.length() == 0) return -1;
            double v = Double.parseDouble(n); long ms = Math.round(v * (h ? 60 : 1)) * 60000L; return ms > 0 ? ms : -1;
        } catch (Throwable e) { return -1; }
    }
    String allocErr = "";
    /** длительности дел: заданные руками фиксированы, остаток отрезка делится поровну между остальными; -1 = дело пустое */
    long[] alloc() {
        long tot = endT - start; int n = 0, na = 0; long fx = 0;
        for (Item it : items) if (it.filled()) { n++; if (it.fix >= 0) fx += it.fix; else na++; }
        long[] r = new long[items.size()]; java.util.Arrays.fill(r, -1); allocErr = "";
        if (n == 0) return r;
        long rest = tot - fx;
        if (na > 0) { if (rest < 60000L * na) allocErr = rest <= 0 ? "заданное время больше отрезка" : "на остальные дела не хватает времени"; }
        else if (rest < -30000L) allocErr = "заданное время больше отрезка на " + dur(-rest);
        long auto = na > 0 ? Math.max(0, rest) / na : 0; int seenA = 0; long used = 0; int lastI = -1;
        for (int i = 0; i < items.size(); i++) {
            Item it = items.get(i); if (!it.filled()) continue;
            if (it.fix >= 0) r[i] = it.fix; else { seenA++; r[i] = seenA == na ? Math.max(0, rest) - auto * (na - 1) : auto; }
            used += r[i]; lastI = i;
        }
        return r;
    }
    static long sumOf(long[] a) { long t = 0; for (long x : a) if (x > 0) t += x; return t; }
    /** итог внизу, длительности в полях */
    void split() {
        if (sumL == null) return;
        int n = 0, noTag = 0, nf = 0;
        for (Item it : items) if (it.filled()) { n++; if (it.fix >= 0) nf++; if (it.tag.getText().toString().trim().length() == 0) noTag++; }
        long tot = endT - start; long[] a = alloc();
        for (int i = 0; i < items.size(); i++) {
            Item it = items.get(i);
            it.min.setTextColor(it.fix >= 0 ? cTx : cMin);
            it.min.setTypeface(it.fix >= 0 ? Typeface.DEFAULT_BOLD : Typeface.defaultFromStyle(Typeface.ITALIC));
            if (it.min.hasFocus()) continue;
            String tx = it.filled() ? hmm(it.fix >= 0 ? it.fix : a[i]) : (n == 0 && i == 0 ? hmm(tot) : "");
            if (!tx.equals(it.min.getText().toString())) { it.prog = true; it.min.setText(tx); it.prog = false; }
        }
        boolean bad = allocErr.length() > 0;
        if (n == 0) { sumL.setText("1 дело"); sumR.setText("всё время на него"); }
        else if (n == 1 && nf == 0) { sumL.setText("1 дело · " + dur(tot)); sumR.setText(noTag > 0 ? "нет тега" : "всё время на него"); }
        else { sumL.setText(n + " " + plural(n) + (nf > 0 ? " · заданы вручную: " + nf : " · по " + dur(tot / n))); sumR.setText(bad ? allocErr : noTag > 0 ? (noTag == 1 ? "у одного нет тега" : "без тега: " + noTag) : nf > 0 ? (nf == n ? (tot - sumOf(a) > 30000L ? "свободно останется " + dur(tot - sumOf(a)) : "") : "остаток делится сам") : "время делится поровну"); }
        sumR.setTextColor(bad ? 0xFFDC2626 : noTag > 0 ? WARN : cMut);
        saveB.setText(n > 1 ? "Записать · " + n + " " + plural(n) : "Записать");
        saveB.setAlpha(n > 0 && !bad ? 1f : 0.45f);
    }
    static String plural(int n) { int m = n % 100, k = n % 10; return (m >= 11 && m <= 14) ? "дел" : k == 1 ? "дело" : (k >= 2 && k <= 4) ? "дела" : "дел"; }

    void toastFinish(String msg) { Toast.makeText(this, msg, Toast.LENGTH_SHORT).show(); JournalWidget.refreshAll(getApplicationContext()); closeNow(); }

    void save() {
        if (stB.hasFocus() && !applyTime(true)) return;
        if (enB.hasFocus() && !applyTime(false)) return;
        if (endT - start < 60000L) { Toast.makeText(this, "Конец должен быть позже начала", Toast.LENGTH_SHORT).show(); return; }
        ArrayList<Item> f = new ArrayList<>();
        for (Item it : items) if (it.filled()) f.add(it);
        if (f.isEmpty()) { Toast.makeText(this, "Напиши, что делал", Toast.LENGTH_SHORT).show(); items.get(0).title.requestFocus(); return; }
        long tot = endT - start;
        if (tot < 60000L * f.size()) { Toast.makeText(this, "Отрезок слишком короткий для " + f.size() + " " + plural(f.size()), Toast.LENGTH_SHORT).show(); return; }
        final Context c = getApplicationContext();
        long[] al = alloc();
        if (allocErr.length() > 0) { Toast.makeText(this, "Время не сходится: " + allocErr, Toast.LENGTH_LONG).show(); return; }
        boolean part = true; for (Item it : f) if (it.fix < 0) part = false;
        long endEff = part ? start + sumOf(al) : endT;
        long acc = 0; String lastT = "", lastC = "";
        for (int i = 0; i < f.size(); i++) {
            Item it = f.get(i);
            String tg = it.tag.getText().toString().trim().replace(",", " ");
            String t = it.title.getText().toString().trim();
            if (t.length() == 0) { t = tg; for (String[] g : goals) if (g[0].equalsIgnoreCase(tg) && g[1].length() > 0) t = g[1]; if (t.startsWith("🎯")) t = t.substring(2).trim(); }
            long s0 = start + acc, e0 = i == f.size() - 1 && !part ? endT : s0 + al[items.indexOf(it)]; acc = e0 - start;
            JQueue.add(c, t, s0, e0, tg, it.val);
            pushRecent(c, t, tg); learn(c, t, tg);
            lastT = t; lastC = tg;
        }
        Store.p(c).edit().remove("jt_start").remove("jt_title").putLong("jt_last", Math.max(endEff, Store.p(c).getLong("jt_last", 0) > System.currentTimeMillis() ? 0 : Store.p(c).getLong("jt_last", 0))).putString("jl_title", lastT).putString("jl_cat", lastC).apply();
        PingReceiver.cancel(c);
        JournalWidget.refreshAll(c);
        final int nn = f.size();
        new Thread(new Runnable() { public void run() {
            final boolean sent = JQueue.flush(c);
            final int left = JQueue.pending(c);
            ui.post(new Runnable() { public void run() {
                Toast.makeText(c, sent ? "В журнале ✓ " + (nn > 1 ? nn + " " + plural(nn) : "") : "Записал. Нет связи: отправится позже (в очереди " + left + ")", sent ? Toast.LENGTH_SHORT : Toast.LENGTH_LONG).show();
            } });
        } }).start();
        closeNow();
    }
    /** окно пропадает сразу: прячем содержимое и клавиатуру, убираем задачу из «недавних», без анимации */
    void closeNow() {
        try { android.view.inputmethod.InputMethodManager im = (android.view.inputmethod.InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE); if (im != null && getCurrentFocus() != null) im.hideSoftInputFromWindow(getCurrentFocus().getWindowToken(), 0); } catch (Throwable e) { /* не критично */ }
        try { findViewById(android.R.id.content).setVisibility(View.GONE); } catch (Throwable e) { /* не критично */ }
        finishAndRemoveTask();
        overridePendingTransition(0, 0);
    }

    static void pushRecent(Context c, String title, String cat) {
        try {
            SharedPreferences sp = Store.p(c);
            JSONArray old = new JSONArray(sp.getString("jr_recent", "[]")), nw = new JSONArray();
            nw.put(new JSONObject().put("t", title).put("c", cat));
            for (int i = 0; i < old.length() && nw.length() < 12; i++) {
                JSONObject o = old.optJSONObject(i);
                if (o != null && !o.optString("t", "").equalsIgnoreCase(title)) nw.put(o);
            }
            sp.edit().putString("jr_recent", nw.toString()).apply();
        } catch (Exception e) { /* кэш — не критично */ }
    }
    /** запомнить пару «дело → тег» локально, чтобы автоподбор учился сразу, без связи */
    static void learn(Context c, String title, String tag) {
        if (tag.length() == 0) return;
        try {
            SharedPreferences sp = Store.p(c);
            JSONArray old = new JSONArray(sp.getString("jr_hist", "[]")), nw = new JSONArray();
            int n = 1;
            for (int i = 0; i < old.length(); i++) { JSONArray x = old.optJSONArray(i); if (x != null && x.optString(0).equalsIgnoreCase(title) && x.optString(1).equalsIgnoreCase(tag)) n += x.optInt(2, 1); }
            nw.put(new JSONArray().put(title).put(tag).put(n));
            for (int i = 0; i < old.length() && nw.length() < 400; i++) { JSONArray x = old.optJSONArray(i); if (x != null && !(x.optString(0).equalsIgnoreCase(title) && x.optString(1).equalsIgnoreCase(tag))) nw.put(x); }
            JSONArray tg = new JSONArray(sp.getString("jr_tags", "[]")); boolean has = false;
            for (int i = 0; i < tg.length(); i++) if (tg.optString(i).equalsIgnoreCase(tag)) has = true;
            SharedPreferences.Editor ed = sp.edit().putString("jr_hist", nw.toString());
            if (!has && !tag.startsWith("🎯")) { tg.put(tag); ed.putString("jr_tags", tg.toString()); }
            ed.apply();
        } catch (Exception e) { /* кэш — не критично */ }
    }

    /** строки «ширина по тексту, перенос на следующую строку» для плашек */
    static class Flow extends ViewGroup {
        int gap;
        Flow(Context c) { super(c); gap = (int) (8 * c.getResources().getDisplayMetrics().density); }
        @Override protected void onMeasure(int wms, int hms) {
            int w = MeasureSpec.getSize(wms), x = 0, y = 0, rowH = 0;
            for (int i = 0; i < getChildCount(); i++) {
                View v = getChildAt(i);
                v.measure(MeasureSpec.makeMeasureSpec(w, MeasureSpec.AT_MOST), MeasureSpec.UNSPECIFIED);
                int cw = v.getMeasuredWidth(), ch = v.getMeasuredHeight();
                if (x > 0 && x + cw > w) { x = 0; y += rowH + gap; rowH = 0; }
                x += cw + gap; rowH = Math.max(rowH, ch);
            }
            setMeasuredDimension(w, y + rowH);
        }
        @Override protected void onLayout(boolean ch, int l, int t, int r, int b) {
            int w = r - l, x = 0, y = 0, rowH = 0;
            for (int i = 0; i < getChildCount(); i++) {
                View v = getChildAt(i);
                int cw = v.getMeasuredWidth(), chh = v.getMeasuredHeight();
                if (x > 0 && x + cw > w) { x = 0; y += rowH + gap; rowH = 0; }
                v.layout(x, y, x + cw, y + chh);
                x += cw + gap; rowH = Math.max(rowH, chh);
            }
        }
    }
}
