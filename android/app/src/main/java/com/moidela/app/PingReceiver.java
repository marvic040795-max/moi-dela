package com.moidela.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/**
 * «Что делал?» по расписанию: каждые 15/30/60 минут в выбранные часы приходит уведомление.
 * Кнопки: «То же» (одним тапом продлить прошлое дело), «Другое…» (карточка журнала с плашками), «Пропустить».
 * Записи идут цепочкой: начало = конец последней записи, поэтому пропуск ничего не теряет — следующий отрезок просто длиннее.
 */
public class PingReceiver extends BroadcastReceiver {
    static final String CH = "jr_ping2", CH_OLD = "jr_ping";
    static final int NID = 7710, RC_TICK = 7711, RC_SAME = 7712, RC_SKIP = 7713, RC_OPEN = 7714, RC_REP = 7715, RC_FULL = 7716;
    static final int REP_MAX = 5;
    static final long REP_EVERY = 2 * 60000L;

    @Override public void onReceive(Context c0, Intent i) {
        final Context c = c0.getApplicationContext();
        String a = i == null ? null : i.getAction();
        if ("tick".equals(a)) {
            Store.p(c).edit().putLong("pg_tick", System.currentTimeMillis()).apply();
            try { fire(c, false); } catch (Throwable e) { dbg(c, "ошибка: " + e); }
            schedule(c);
        } else if ("rep".equals(a)) {   // повтор сигнала, пока не ответил
            SharedPreferences sp = Store.p(c);
            int n = sp.getInt("pg_rep", 0);
            if (!sp.getBoolean("pg_open", false) || JournalActivity.visible || n >= REP_MAX) { stopRepeat(c); return; }
            sp.edit().putInt("pg_rep", n + 1).apply();
            try { show(c, true); } catch (Throwable e) { dbg(c, "повтор: ошибка " + e); }
            if (n + 1 < REP_MAX) repeatAt(c, System.currentTimeMillis() + REP_EVERY); else show(c, false);   // после последнего — висит молча
        } else if ("skip".equals(a)) {
            cancel(c);
        } else if ("same".equals(a)) {
            final PendingResult r = goAsync();
            new Thread(new Runnable() { public void run() { try { same(c); } finally { r.finish(); } } }).start();
        } else {
            schedule(c);   // загрузка телефона, обновление приложения, смена настроек
        }
    }

    /** последняя причина «показал / не показал» — видна в настройках, чтобы понимать, что происходит */
    static void dbg(Context c, String m) { Store.p(c).edit().putString("pg_dbg", hm(System.currentTimeMillis()) + " " + m).apply(); }

    /** страховка: если точный будильник не сработал (экономия батареи), а время вопроса уже прошло — показать вопрос при ближайшей синхронизации */
    static void catchUp(Context c) {
        SharedPreferences sp = Store.p(c);
        if (!sp.getBoolean("pg_on", false)) return;
        long now = System.currentTimeMillis(), nx = sp.getLong("pg_next", 0);
        if (nx > 0 && now - nx > 60000 && now - nx < 25 * 60000L && sp.getLong("pg_tick", 0) < nx) {
            sp.edit().putLong("pg_tick", now).apply();
            try { fire(c, false, "с опозданием"); dbg(c, "вопрос показан с опозданием (будильник не сработал вовремя)"); } catch (Throwable e) { dbg(c, "ошибка: " + e); }
        }
        if (nx <= 0 || now - nx > 60000) schedule(c);
    }

    static void cancel(Context c) {
        try { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NID); } catch (Throwable e) { /* нечего */ }
        Store.p(c).edit().putBoolean("pg_open", false).apply();
        stopRepeat(c);
    }

    static PendingIntent repPi(Context c) {
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(c, RC_REP, new Intent(c, PingReceiver.class).setAction("rep"), fl);
    }
    static void repeatAt(Context c, long at) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, repPi(c)); }
        catch (Throwable e) { try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, repPi(c)); } catch (Throwable e2) { /* без повтора */ } }
    }
    /** снять повторы сигнала (окно открыто, ответил или пропустил) */
    static void stopRepeat(Context c) {
        try { ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(repPi(c)); } catch (Throwable e) { /* нечего */ }
        Store.p(c).edit().putInt("pg_rep", 0).apply();
    }
    static boolean canOverlay(Context c) { return Build.VERSION.SDK_INT < 23 || android.provider.Settings.canDrawOverlays(c); }
    static boolean canFull(Context c) {
        if (Build.VERSION.SDK_INT < 34) return true;
        try { return ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).canUseFullScreenIntent(); } catch (Throwable e) { return true; }
    }

    /** окно дня: {с, по} в минутах от полуночи (будни/выходные раздельно) */
    static int[] win(SharedPreferences sp, Calendar d) {
        int w = d.get(Calendar.DAY_OF_WEEK);
        boolean we = w == Calendar.SATURDAY || w == Calendar.SUNDAY;
        int a = we ? sp.getInt("pg_we_from", 9 * 60) : sp.getInt("pg_wd_from", 17 * 60 + 30);
        int b = we ? sp.getInt("pg_we_to", 23 * 60) : sp.getInt("pg_wd_to", 23 * 60);
        if (b <= a) b = 24 * 60; // «до 00:00» (или конец раньше начала) = до конца суток
        return new int[]{a, b};
    }

    /** ближайшее время вопроса строго после `after`: сетка по часам (:00/:30), внутри окна, первое — после начала окна, последнее — в конце */
    static long next(SharedPreferences sp, long after) {
        int iv = Math.max(5, sp.getInt("pg_int", 30));
        for (int d = 0; d < 8; d++) {
            Calendar day = Calendar.getInstance(); day.setTimeInMillis(after); day.add(Calendar.DAY_OF_YEAR, d);
            int[] w = win(sp, day);
            if (w[1] <= w[0]) continue;
            for (int m = (w[0] / iv + 1) * iv; m <= w[1]; m += iv) {
                Calendar t = (Calendar) day.clone();
                t.set(Calendar.HOUR_OF_DAY, m / 60); t.set(Calendar.MINUTE, m % 60); t.set(Calendar.SECOND, 0); t.set(Calendar.MILLISECOND, 0);
                if (t.getTimeInMillis() > after) return t.getTimeInMillis();
            }
        }
        return 0;
    }

    static PendingIntent tickPi(Context c) {
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(c, RC_TICK, new Intent(c, PingReceiver.class).setAction("tick"), fl);
    }

    /** (пере)поставить будильник на ближайший вопрос; выключено — снять */
    static void schedule(Context c) {
        SharedPreferences sp = Store.p(c);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = tickPi(c);
        try { am.cancel(pi); } catch (Throwable e) { /* нечего снимать */ }
        if (!sp.getBoolean("pg_on", false)) { sp.edit().remove("pg_next").apply(); cancel(c); return; }
        long at = next(sp, System.currentTimeMillis() + 15000);
        if (at <= 0) { sp.edit().remove("pg_next").apply(); return; }
        sp.edit().putLong("pg_next", at).apply();
        try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); }
        catch (Throwable e) { try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); } catch (Throwable e2) { /* остаётся ручной ввод */ } }
    }

    static boolean sameDay(long a, long b) {
        Calendar x = Calendar.getInstance(), y = Calendar.getInstance(); x.setTimeInMillis(a); y.setTimeInMillis(b);
        return x.get(Calendar.YEAR) == y.get(Calendar.YEAR) && x.get(Calendar.DAY_OF_YEAR) == y.get(Calendar.DAY_OF_YEAR);
    }

    /** с какого времени считать отрезок: конец последней записи сегодня, иначе один интервал назад */
    static long since(SharedPreferences sp, long now) {
        long last = sp.getLong("jt_last", 0);
        if (last > 0 && last < now && sameDay(last, now) && now - last <= 12 * 3600e3) return last;
        return now - Math.max(5, sp.getInt("pg_int", 30)) * 60000L;
    }

    static String hm(long t) { return new SimpleDateFormat("HH:mm", Locale.getDefault()).format(new Date(t)); }

    /** показать вопрос; force — для кнопки «Проверить» в настройках (без проверок «только что записал» и «таймер идёт») */
    static void note(Context c, String why) {
        SharedPreferences sp = Store.p(c);
        Calendar n = Calendar.getInstance();
        int[] w = win(sp, n);
        int off = n.getTimeZone().getOffset(n.getTimeInMillis()) / 60000;
        String line = new SimpleDateFormat("EEE HH:mm", new Locale("ru")).format(n.getTime()) + " · " + why + " · окно " + mm(w[0]) + "–" + mm(w[1]) + " · шаг " + sp.getInt("pg_int", 30) + " · UTC" + (off >= 0 ? "+" : "-") + mm(Math.abs(off));
        String[] old = sp.getString("pg_hist", "").split("\n");
        StringBuilder b = new StringBuilder(line);
        for (int i = 0; i < old.length && i < 7; i++) if (old[i].length() > 0) b.append('\n').append(old[i]);
        sp.edit().putString("pg_hist", b.toString()).apply();
    }
    static String mm(int m) { return String.format(Locale.US, "%02d:%02d", m / 60, m % 60); }

    static void fire(Context c, boolean force) { fire(c, force, force ? "проверка" : "по расписанию"); }

    static void fire(Context c, boolean force, String why) {
        SharedPreferences sp = Store.p(c);
        if (!Store.linked(c)) { dbg(c, "пропуск: телефон не подключён"); return; }
        long now = System.currentTimeMillis();
        if (!force) {
            if (!sp.getBoolean("pg_on", false)) { dbg(c, "пропуск: выключено"); return; }
            Calendar cn = Calendar.getInstance(); cn.setTimeInMillis(now);
            int[] wn = win(sp, cn); int mn = cn.get(Calendar.HOUR_OF_DAY) * 60 + cn.get(Calendar.MINUTE);
            if (mn < wn[0] || mn > wn[1] + 25) { dbg(c, "пропуск: вне окна " + mm(wn[0]) + "–" + mm(wn[1]) + " (" + why + ")"); return; }   // вне заданных часов не спрашиваем никогда
            long ts = sp.getLong("jt_start", 0);
            if (ts > 0 && now - ts < 3 * 3600e3) { dbg(c, "пропуск: идёт ручной таймер с " + hm(ts)); return; }   // забытый старый таймер (>3 ч) не блокирует вопросы
            long last = sp.getLong("jt_last", 0);
            if (last > 0 && now - last < 6 * 60000L) { dbg(c, "пропуск: запись была только что (" + hm(last) + ")"); return; }
        }
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        try { if (!nm.areNotificationsEnabled()) { dbg(c, "уведомления для приложения ВЫКЛЮЧЕНЫ в настройках телефона"); return; } } catch (Throwable e) { /* старый Android */ }
        sp.edit().putBoolean("pg_open", true).putInt("pg_rep", 0).apply();
        note(c, why);
        show(c, true);
        // поверх всего: при разрешении «Поверх других приложений» окно ввода открывается сразу (и на работающем экране)
        if (canOverlay(c) && !JournalActivity.visible) {
            try { c.startActivity(new Intent(c, JournalActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("ping", true)); }
            catch (Throwable e) { dbg(c, "окно поверх не открылось: " + e); }
        }
        repeatAt(c, now + REP_EVERY);
        dbg(c, "вопрос показан" + (canOverlay(c) ? " (окно поверх)" : "") + (canFull(c) ? "" : "; полный экран запрещён"));
    }

    /** само уведомление: громкое (alert) или тихое обновление; полноэкранное — включает экран и показывает окно поверх блокировки */
    static void show(Context c, boolean alert) {
        SharedPreferences sp = Store.p(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        long now = System.currentTimeMillis();
        if (Build.VERSION.SDK_INT >= 26) {
            try { if (nm.getNotificationChannel(CH_OLD) != null) nm.deleteNotificationChannel(CH_OLD); } catch (Throwable e) { /* нет */ }
            if (nm.getNotificationChannel(CH) == null) {
                NotificationChannel ch = new NotificationChannel(CH, "Что делал? (вопрос по расписанию)", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Вопрос «что делал?»: поверх экрана, со звуком; повторяется, пока не ответишь");
                ch.enableVibration(true); ch.setVibrationPattern(new long[]{0, 400, 200, 400, 200, 400}); ch.setShowBadge(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                ch.setBypassDnd(false);
                nm.createNotificationChannel(ch);
            }
        }
        long st = since(sp, now);
        String lt = sp.getString("jl_title", "");
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        Intent oi = new Intent(c, JournalActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("ping", true);
        PendingIntent open = PendingIntent.getActivity(c, RC_OPEN, oi, fl);
        PendingIntent full = PendingIntent.getActivity(c, RC_FULL, oi, fl);
        PendingIntent same = PendingIntent.getBroadcast(c, RC_SAME, new Intent(c, PingReceiver.class).setAction("same"), fl);
        PendingIntent skip = PendingIntent.getBroadcast(c, RC_SKIP, new Intent(c, PingReceiver.class).setAction("skip"), fl);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c);
        String body = lt.length() > 0 ? "Прошлое дело: " + lt : "Нажми и запиши, что делал";
        int q = JQueue.pending(c);
        if (q > 0) body += "\nНе отправлено в журнал: " + q + " (уйдёт при связи)";
        b.setSmallIcon(R.drawable.ic_tile_jr).setContentTitle("Что делал с " + hm(st) + "?").setContentText(body)
         .setStyle(new Notification.BigTextStyle().bigText(body))
         .setContentIntent(open).setAutoCancel(false).setOngoing(true).setOnlyAlertOnce(!alert).setWhen(now).setShowWhen(true)
         .setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC).setDeleteIntent(skip);
        if (alert) b.setFullScreenIntent(full, true);
        if (Build.VERSION.SDK_INT < 26) { b.setPriority(Notification.PRIORITY_MAX); if (alert) b.setDefaults(Notification.DEFAULT_ALL); }
        if (lt.length() > 0) b.addAction(R.drawable.ic_tile_jr, "То же", same);
        b.addAction(R.drawable.ic_tile_jr, "Записать…", open);
        b.addAction(R.drawable.ic_tile_jr, "Пропуск", skip);
        try { nm.notify(NID, b.build()); } catch (Exception e) { dbg(c, "не удалось показать: " + e); }
    }

    private static void toast(final Context c, final String s) {
        new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() { Toast.makeText(c, s, Toast.LENGTH_SHORT).show(); } });
    }

    /** «То же»: записать прошлое дело на отрезок с конца последней записи до сейчас (через очередь — работает и без сети) */
    static void same(Context c) {
        SharedPreferences sp = Store.p(c);
        String t = sp.getString("jl_title", ""), ct = sp.getString("jl_cat", "");
        long end = System.currentTimeMillis(), st = since(sp, end);
        try {   // последняя запись могла быть сделана на ПК — не накладываться на неё (мы здесь не в главном потоке)
            String r = Net.get(Store.api(c, "jrc", ""));
            long l = r == null ? 0 : new JSONObject(r).optLong("last", 0);
            if (l > st && l < end && sameDay(l, end)) st = l;
        } catch (Exception e) { /* нет связи — считаем по телефону */ }
        if (t.length() == 0 || end - st < 30000) { cancel(c); return; }
        JQueue.add(c, t, st, end, ct, "");
        sp.edit().putLong("jt_last", end).apply();
        cancel(c);
        JournalActivity.closeIfEmpty();
        boolean sent = JQueue.flush(c);
        try { JournalWidget.refreshAll(c); } catch (Throwable e) { /* виджета может не быть */ }
        toast(c, sent ? "В журнале ✓ " + hm(st) + "–" + hm(end) : "Записал " + hm(st) + "–" + hm(end) + ". Нет связи: отправится позже (в очереди " + JQueue.pending(c) + ")");
    }
}
