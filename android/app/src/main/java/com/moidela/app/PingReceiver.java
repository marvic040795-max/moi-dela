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
    static final String CH = "jr_ping";
    static final int NID = 7710, RC_TICK = 7711, RC_SAME = 7712, RC_SKIP = 7713, RC_OPEN = 7714;

    @Override public void onReceive(Context c0, Intent i) {
        final Context c = c0.getApplicationContext();
        String a = i == null ? null : i.getAction();
        if ("tick".equals(a)) {
            try { fire(c, false); } catch (Throwable e) { /* не роняем расписание */ }
            schedule(c);
        } else if ("skip".equals(a)) {
            cancel(c);
        } else if ("same".equals(a)) {
            final PendingResult r = goAsync();
            new Thread(new Runnable() { public void run() { try { same(c); } finally { r.finish(); } } }).start();
        } else {
            schedule(c);   // загрузка телефона, обновление приложения, смена настроек
        }
    }

    static void cancel(Context c) {
        try { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NID); } catch (Throwable e) { /* нечего */ }
    }

    /** окно дня: {с, по} в минутах от полуночи (будни/выходные раздельно) */
    static int[] win(SharedPreferences sp, Calendar d) {
        int w = d.get(Calendar.DAY_OF_WEEK);
        boolean we = w == Calendar.SATURDAY || w == Calendar.SUNDAY;
        return we ? new int[]{sp.getInt("pg_we_from", 9 * 60), sp.getInt("pg_we_to", 23 * 60)}
                  : new int[]{sp.getInt("pg_wd_from", 17 * 60 + 30), sp.getInt("pg_wd_to", 23 * 60)};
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
    static void fire(Context c, boolean force) {
        SharedPreferences sp = Store.p(c);
        if (!Store.linked(c)) return;
        long now = System.currentTimeMillis();
        if (!force) {
            if (!sp.getBoolean("pg_on", false)) return;
            if (sp.getLong("jt_start", 0) > 0) return;                        // идёт ручной таймер — он сам запишет
            long last = sp.getLong("jt_last", 0);
            if (last > 0 && now - last < 6 * 60000L) return;                  // только что записал — не дёргаем
        }
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "Что делал? (вопрос по расписанию)", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Каждые 15–60 минут в выбранные часы: запиши, чем занимался");
            ch.enableVibration(true); ch.setVibrationPattern(new long[]{0, 250, 120, 250}); ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        long st = since(sp, now);
        String lt = sp.getString("jl_title", "");
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent open = PendingIntent.getActivity(c, RC_OPEN, new Intent(c, JournalActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("ping", true), fl);
        PendingIntent same = PendingIntent.getBroadcast(c, RC_SAME, new Intent(c, PingReceiver.class).setAction("same"), fl);
        PendingIntent skip = PendingIntent.getBroadcast(c, RC_SKIP, new Intent(c, PingReceiver.class).setAction("skip"), fl);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c);
        String body = lt.length() > 0 ? "Прошлое дело: " + lt : "Нажми и запиши, что делал";
        b.setSmallIcon(R.drawable.ic_tile_jr).setContentTitle("Что делал с " + hm(st) + "?").setContentText(body)
         .setStyle(new Notification.BigTextStyle().bigText(body))
         .setContentIntent(open).setAutoCancel(false).setOnlyAlertOnce(false).setWhen(now).setShowWhen(true)
         .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC);
        if (Build.VERSION.SDK_INT < 26) { b.setPriority(Notification.PRIORITY_HIGH); b.setDefaults(Notification.DEFAULT_ALL); }
        if (lt.length() > 0) b.addAction(R.drawable.ic_tile_jr, "То же", same);
        b.addAction(R.drawable.ic_tile_jr, "Другое…", open);
        b.addAction(R.drawable.ic_tile_jr, "Пропустить", skip);
        try { nm.notify(NID, b.build()); } catch (Exception e) { /* нет разрешения на уведомления */ }
    }

    private static void toast(final Context c, final String s) {
        new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() { Toast.makeText(c, s, Toast.LENGTH_SHORT).show(); } });
    }

    /** «То же»: записать прошлое дело на отрезок с конца последней записи до сейчас */
    static void same(Context c) {
        SharedPreferences sp = Store.p(c);
        String t = sp.getString("jl_title", ""), ct = sp.getString("jl_cat", "");
        long end = System.currentTimeMillis(), st = since(sp, end);
        if (t.length() == 0 || end - st < 30000) { cancel(c); return; }
        String res = null;
        try {
            JSONObject j = new JSONObject().put("title", t).put("start", st).put("end", end);
            if (ct.length() > 0) j.put("cat", ct);
            res = Net.post(Store.api(c, "jr", ""), j.toString());
        } catch (Exception e) { /* ниже */ }
        if (res == null) { toast(c, "Нет связи — не записал. Нажми «Другое…»"); return; }
        sp.edit().putLong("jt_last", end).apply();
        cancel(c);
        try { JournalWidget.refreshAll(c); } catch (Throwable e) { /* виджета может не быть */ }
        toast(c, "В журнале ✓ " + hm(st) + "–" + hm(end));
    }
}
