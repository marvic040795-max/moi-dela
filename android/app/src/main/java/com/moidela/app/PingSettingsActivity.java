package com.moidela.app;

import android.app.Activity;
import android.app.TimePickerDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.CompoundButton;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Настройки «Что делал?»: вкл/выкл, интервал, часы для будней и выходных, проверка и подсказка про батарею. */
public class PingSettingsActivity extends Activity {
    private static final int BG = Color.parseColor("#0F0F14"), CARD = Color.parseColor("#1A1A22"), TX = Color.parseColor("#F2F2F7"), DIM = Color.parseColor("#8E8E99"), AC = Color.parseColor("#8FA8FF"), BTN = Color.parseColor("#2A2A36");
    private SharedPreferences sp;
    private TextView status, diag;
    private final TextView[] iv = new TextView[3];
    private final int[] IV = {15, 30, 60};
    private TextView wdF, wdT, weF, weT;

    private int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density + 0.5f); }

    private GradientDrawable rr(int color, int r) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(dp(r)); return g; }

    private TextView text(String s, int sp2, int color, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sp2); t.setTextColor(color);
        if (bold) t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        return t;
    }

    private TextView pill(String s) {
        TextView t = text(s, 16, TX, true); t.setGravity(Gravity.CENTER); t.setBackground(rr(BTN, 12)); t.setPadding(dp(14), dp(10), dp(14), dp(10));
        return t;
    }

    private LinearLayout card(LinearLayout root) {
        LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL); c.setBackground(rr(CARD, 16)); c.setPadding(dp(16), dp(14), dp(16), dp(14));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = dp(14); root.addView(c, p);
        return c;
    }

    static String fmt(int m) { return String.format(Locale.ROOT, "%02d:%02d", (m / 60) % 24, m % 60); }

    private void pickTime(final String key, final TextView v, final int def) {
        int cur = sp.getInt(key, def);
        new TimePickerDialog(this, new TimePickerDialog.OnTimeSetListener() { public void onTimeSet(android.widget.TimePicker p, int h, int m) {
            sp.edit().putInt(key, h * 60 + m).apply(); v.setText(fmt(h * 60 + m)); PingReceiver.schedule(PingSettingsActivity.this); refresh();
        } }, cur / 60, cur % 60, true).show();
    }

    private LinearLayout winRow(LinearLayout c, String name, final String kf, final String kt, int df, int dt, TextView[] out) {
        LinearLayout r = new LinearLayout(this); r.setGravity(Gravity.CENTER_VERTICAL);
        TextView l = text(name, 16, TX, false); r.addView(l, new LinearLayout.LayoutParams(0, -2, 1));
        final TextView a = pill(fmt(sp.getInt(kf, df))), b = pill(fmt(sp.getInt(kt, dt)));
        final int fdf = df, fdt = dt;
        a.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pickTime(kf, a, fdf); } });
        b.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pickTime(kt, b, fdt); } });
        r.addView(a); TextView d = text("  –  ", 16, DIM, false); r.addView(d); r.addView(b);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = dp(10); c.addView(r, p);
        out[0] = a; out[1] = b;
        return r;
    }

    private void paintIv() {
        int cur = sp.getInt("pg_int", 30);
        for (int i = 0; i < 3; i++) { boolean on = cur == IV[i]; iv[i].setBackground(rr(on ? AC : BTN, 12)); iv[i].setTextColor(on ? Color.parseColor("#0F0F14") : TX); }
    }

    private void refresh() {
        long n = sp.getLong("pg_next", 0);
        String s;
        if (!Store.linked(this)) s = "Сначала подключи телефон: Настройки → Интеграции → Android.";
        else if (!sp.getBoolean("pg_on", false)) s = "Выключено.";
        else if (n <= 0) s = "Не нашёл время вопроса: будни " + fmt(sp.getInt("pg_wd_from", 1050)) + "–" + fmt(sp.getInt("pg_wd_to", 1380)) + ", выходные " + fmt(sp.getInt("pg_we_from", 540)) + "–" + fmt(sp.getInt("pg_we_to", 1380)) + ", шаг " + sp.getInt("pg_int", 30) + " мин.";
        else s = "Следующий вопрос: " + new SimpleDateFormat("EEE HH:mm", new Locale("ru")).format(new Date(n));
        status.setText(s);
        if (diag != null) diag.setText(diagText());
    }

    private static String hmm(long t) { return t > 0 ? new SimpleDateFormat("EEE HH:mm", new Locale("ru")).format(new Date(t)) : "ещё ни разу"; }

    /** что мешает вопросам: уведомления, точные будильники, батарея, когда срабатывал будильник и что решил в последний раз */
    private String diagText() {
        StringBuilder b = new StringBuilder();
        boolean nOn = true;
        try { nOn = ((android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled(); } catch (Throwable e) { /* старый Android */ }
        b.append(nOn ? "✓ Уведомления разрешены" : "✗ Уведомления ВЫКЛЮЧЕНЫ — включи в настройках телефона для «Мои дела»").append('\n');
        boolean ex = true;
        if (Build.VERSION.SDK_INT >= 31) { try { ex = ((android.app.AlarmManager) getSystemService(ALARM_SERVICE)).canScheduleExactAlarms(); } catch (Throwable e) { /* неизвестно */ } }
        b.append(ex ? "✓ Точные будильники разрешены" : "✗ Точные будильники запрещены — разреши «Будильники и напоминания» в настройках приложения").append('\n');
        boolean ig = false;
        if (Build.VERSION.SDK_INT >= 23) { try { ig = ((android.os.PowerManager) getSystemService(POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName()); } catch (Throwable e) { /* неизвестно */ } }
        b.append(ig ? "✓ Батарея: без ограничений" : "• Батарея: есть ограничения (из-за этого телефон может «усыпить» вопросы)").append('\n');
        b.append(PingReceiver.canOverlay(this) ? "✓ Окно поверх других приложений разрешено" : "✗ Окно поверх других приложений НЕ разрешено — вопрос будет только плашкой").append('\n');
        b.append(PingReceiver.canFull(this) ? "✓ Полный экран при блокировке разрешён" : "✗ Полный экран запрещён — разреши «Полноэкранные уведомления»").append('\n');
        b.append("Будильник срабатывал: ").append(hmm(sp.getLong("pg_tick", 0))).append('\n');
        String d = sp.getString("pg_dbg", "");
        b.append("Последнее решение: ").append(d.length() > 0 ? d : "—").append('\n');
        int q = JQueue.pending(this);
        b.append("Не отправлено в журнал: ").append(q);
        String h = sp.getString("pg_hist", "");
        if (h.length() > 0) b.append("\n\nПоследние вопросы:\n").append(h);
        return b.toString();
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        sp = Store.p(this);
        ScrollView sv = new ScrollView(this); sv.setBackgroundColor(BG);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setPadding(dp(16), dp(20), dp(16), dp(32));
        sv.addView(root);
        setContentView(sv);
        setTitle("Что делал? · настройки");

        root.addView(text("⏱ «Что делал?» по расписанию", 22, TX, true));
        TextView sub = text("Телефон сам спросит, чем ты занимался: окно откроется поверх экрана, сигнал повторится каждые 2 минуты (до 5 раз), пока не ответишь. Несколько дел — время делится поровну. Пропустил — ничего не теряется: следующий отрезок просто станет длиннее.", 14, DIM, false);
        sub.setPadding(0, dp(6), 0, 0); root.addView(sub);

        LinearLayout c1 = card(root);
        LinearLayout top = new LinearLayout(this); top.setGravity(Gravity.CENTER_VERTICAL);
        top.addView(text("Спрашивать", 18, TX, true), new LinearLayout.LayoutParams(0, -2, 1));
        Switch sw = new Switch(this); sw.setChecked(sp.getBoolean("pg_on", false));
        top.addView(sw); c1.addView(top);
        status = text("", 14, AC, false); status.setPadding(0, dp(8), 0, 0); c1.addView(status);
        sw.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener() { public void onCheckedChanged(CompoundButton v, boolean on) {
            sp.edit().putBoolean("pg_on", on).apply();
            if (on && Build.VERSION.SDK_INT >= 33) { try { requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 31); } catch (Throwable e) { /* уже есть */ } }
            PingReceiver.schedule(PingSettingsActivity.this); refresh();
        } });

        LinearLayout cd = card(root);
        cd.addView(text("Диагностика", 16, TX, true));
        diag = text("", 13, DIM, false); diag.setPadding(0, dp(8), 0, 0); cd.addView(diag);
        TextView ns = pill("Открыть настройки уведомлений"); LinearLayout.LayoutParams nsp = new LinearLayout.LayoutParams(-1, -2); nsp.topMargin = dp(10); cd.addView(ns, nsp);
        ns.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            try { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); } catch (Throwable e) { Toast.makeText(PingSettingsActivity.this, "Настройки телефона → Приложения → Мои дела → Уведомления", Toast.LENGTH_LONG).show(); }
        } });
        if (Build.VERSION.SDK_INT >= 31) {
            TextView es = pill("Разрешить точные будильники"); LinearLayout.LayoutParams esp = new LinearLayout.LayoutParams(-1, -2); esp.topMargin = dp(8); cd.addView(es, esp);
            es.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
                try { startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, android.net.Uri.parse("package:" + getPackageName()))); } catch (Throwable e) { Toast.makeText(PingSettingsActivity.this, "Настройки → Приложения → Мои дела → Будильники и напоминания", Toast.LENGTH_LONG).show(); }
            } });
        }

        if (Build.VERSION.SDK_INT >= 23) {
            TextView ov = pill("Разрешить окно поверх других приложений"); LinearLayout.LayoutParams ovp = new LinearLayout.LayoutParams(-1, -2); ovp.topMargin = dp(8); cd.addView(ov, ovp);
            ov.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
                try { startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:" + getPackageName()))); } catch (Throwable e) { Toast.makeText(PingSettingsActivity.this, "Настройки → Приложения → Мои дела → Поверх других приложений", Toast.LENGTH_LONG).show(); }
            } });
        }
        if (Build.VERSION.SDK_INT >= 34) {
            TextView fs = pill("Разрешить полноэкранные уведомления"); LinearLayout.LayoutParams fsp = new LinearLayout.LayoutParams(-1, -2); fsp.topMargin = dp(8); cd.addView(fs, fsp);
            fs.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
                try { startActivity(new Intent("android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT", android.net.Uri.parse("package:" + getPackageName()))); } catch (Throwable e) { Toast.makeText(PingSettingsActivity.this, "Настройки → Приложения → Мои дела → Полноэкранные уведомления", Toast.LENGTH_LONG).show(); }
            } });
        }

        LinearLayout ct = card(root);
        ct.addView(text("Оформление окна", 16, TX, true));
        JournalActivity.Flow tr = new JournalActivity.Flow(this);
        String cur = sp.getString("jr_theme", "light");
        for (int i = 0; i < JournalActivity.THEMES.length; i++) {
            final String k = JournalActivity.THEMES[i];
            TextView t = pill(JournalActivity.THEME_NAMES[i]);
            boolean on = k.equals(cur);
            t.setBackground(rr(on ? AC : BTN, 12)); t.setTextColor(on ? Color.parseColor("#0F0F14") : TX);
            t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { sp.edit().putString("jr_theme", k).apply(); recreate(); } });
            tr.addView(t);
        }
        LinearLayout.LayoutParams trp = new LinearLayout.LayoutParams(-1, -2); trp.topMargin = dp(10); ct.addView(tr, trp);
        TextView pv = pill("Посмотреть окно"); LinearLayout.LayoutParams pvp = new LinearLayout.LayoutParams(-1, -2); pvp.topMargin = dp(10); ct.addView(pv, pvp);
        pv.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { startActivity(new Intent(PingSettingsActivity.this, JournalActivity.class)); } });

        LinearLayout c2 = card(root);
        c2.addView(text("Как часто", 16, TX, true));
        LinearLayout ir = new LinearLayout(this);
        for (int i = 0; i < 3; i++) {
            final int k = i;
            iv[i] = pill(IV[i] + " мин"); iv[i].setSingleLine();
            iv[i].setOnClickListener(new View.OnClickListener() { public void onClick(View v) { sp.edit().putInt("pg_int", IV[k]).apply(); paintIv(); PingReceiver.schedule(PingSettingsActivity.this); refresh(); } });
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -2, 1); if (i > 0) p.leftMargin = dp(8);
            ir.addView(iv[i], p);
        }
        LinearLayout.LayoutParams ip = new LinearLayout.LayoutParams(-1, -2); ip.topMargin = dp(10); c2.addView(ir, ip);
        paintIv();

        LinearLayout c3 = card(root);
        c3.addView(text("Когда спрашивать", 16, TX, true));
        TextView[] o1 = new TextView[2], o2 = new TextView[2];
        winRow(c3, "Будни", "pg_wd_from", "pg_wd_to", 17 * 60 + 30, 23 * 60, o1);
        winRow(c3, "Выходные", "pg_we_from", "pg_we_to", 9 * 60, 23 * 60, o2);
        TextView hint = text("Вопросы приходят на круглые :00 / :30 внутри окна. Днём на работе про дела спрашивает виджет на ПК, поэтому для будней окно начинается вечером.", 13, DIM, false);
        hint.setPadding(0, dp(10), 0, 0); c3.addView(hint);

        LinearLayout c4 = card(root);
        TextView test = pill("Проверить: прислать вопрос сейчас"); c4.addView(test);
        test.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            if (!Store.linked(PingSettingsActivity.this)) { Toast.makeText(PingSettingsActivity.this, "Сначала подключи телефон", Toast.LENGTH_LONG).show(); return; }
            PingReceiver.fire(PingSettingsActivity.this, true);
            // окно откроется поверх (если разрешено), иначе — плашка в шторке
        } });
        TextView bat = pill("Батарея: убрать ограничения для приложения"); LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(-1, -2); bp.topMargin = dp(10); c4.addView(bat, bp);
        bat.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Throwable e) { Toast.makeText(PingSettingsActivity.this, "Открой: Настройки → Приложения → Мои дела → Батарея → «Не ограничено»", Toast.LENGTH_LONG).show(); }
        } });
        TextView bh = text("Чтобы вопрос не пропадал, в настройках телефона для «Мои дела» поставь батарею «Не ограничено» (на Samsung ещё убери приложение из «Спящих»).", 13, DIM, false);
        bh.setPadding(0, dp(10), 0, 0); c4.addView(bh);
        refresh();
    }

    @Override protected void onResume() { super.onResume(); if (status != null) refresh(); }
}
