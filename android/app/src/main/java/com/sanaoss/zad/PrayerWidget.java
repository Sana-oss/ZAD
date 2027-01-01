package com.sanaoss.zad;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONException;

/**
 * The home-screen widget: the next prayer with a countdown, the five times and
 * today's portion of the khatma, as far as its size allows. The web app saves
 * the data ahead; the widget wakes at each change to show what comes next.
 */
public class PrayerWidget extends AppWidgetProvider {

    private static final String PREFS = "zad_widget";
    private static final String KEY_DATA = "data";

    /** Heights in dp the layouts need, as measured in PrayerWidgetTest. */
    private static final int SQUARE = 136;
    private static final int FULL = 132;
    private static final int FULL_WITH_KHATMA = 172;

    private static final int[] CELLS = {
        R.id.widget_cell_0, R.id.widget_cell_1, R.id.widget_cell_2, R.id.widget_cell_3, R.id.widget_cell_4
    };
    private static final int[] CELL_NAMES = {
        R.id.widget_cell_name_0, R.id.widget_cell_name_1, R.id.widget_cell_name_2, R.id.widget_cell_name_3, R.id.widget_cell_name_4
    };
    private static final int[] CELL_TIMES = {
        R.id.widget_cell_time_0, R.id.widget_cell_time_1, R.id.widget_cell_time_2, R.id.widget_cell_time_3, R.id.widget_cell_time_4
    };

    static void save(Context context, String json) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_DATA, json).apply();
        updateAll(context);
    }

    static boolean canPin(Context context) {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && AppWidgetManager.getInstance(context) != null
            && AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported();
    }

    static void pin(Activity activity) {
        if (canPin(activity) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AppWidgetManager.getInstance(activity).requestPinAppWidget(component(activity), null, null);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (Intent.ACTION_TIME_CHANGED.equals(intent.getAction())) updateAll(context);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        updateAll(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        updateAll(context);
    }

    @Override
    public void onDisabled(Context context) {
        alarms(context).cancel(updateIntent(context));
    }

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return; // a device without widgets
        int[] ids = manager.getAppWidgetIds(component(context));
        if (ids.length == 0) return;

        long now = System.currentTimeMillis();
        WidgetState state = load(context, now);
        for (int id : ids) {
            Bundle options = manager.getAppWidgetOptions(id);
            // Held upright, a widget is as wide as its minimum and as high as its maximum.
            int width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
            int height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
            manager.updateAppWidget(id, render(context, state, width, height, now));
        }
        if (state != null && state.changesAt > 0) updateAt(context, state.changesAt);
    }

    private static WidgetState load(Context context, long now) {
        String json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_DATA, null);
        if (json == null) return null;
        try {
            return new WidgetState(json, now);
        } catch (JSONException e) {
            Log.e("PrayerWidget", "Unreadable widget data", e);
            return null;
        }
    }

    /** `width` and `height` in dp, 0 when the launcher does not tell. */
    static RemoteViews render(Context context, WidgetState state, int width, int height, long now) {
        if (state == null || state.message != null) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_message);
            if (state != null) views.setTextViewText(R.id.widget_message, state.message);
            views.setOnClickPendingIntent(android.R.id.background, openIntent(context, null));
            return views;
        }

        // Larger letters need a larger widget.
        float scale = Math.max(1f, context.getResources().getConfiguration().fontScale);
        float w = (width > 0 ? width : 250) / scale;
        float h = (height > 0 ? height : FULL) / scale;
        boolean wide = w >= 230;
        int layout = h < (wide ? FULL : SQUARE) ? R.layout.widget_strip : wide ? R.layout.widget_full : R.layout.widget_square;

        RemoteViews views = new RemoteViews(context.getPackageName(), layout);
        views.setInt(android.R.id.background, "setLayoutDirection", state.rtl ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        views.setOnClickPendingIntent(android.R.id.background, openIntent(context, null));
        String time = state.times[state.next] + " " + state.suffix;
        views.setTextViewText(R.id.widget_name, state.names[state.next]);

        // Too narrow for both, the name matters more.
        boolean countdown = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && (layout != R.layout.widget_strip || w >= 165);
        if (countdown && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            views.setChronometerCountDown(R.id.widget_countdown, true);
            views.setChronometer(R.id.widget_countdown, SystemClock.elapsedRealtime() + state.nextAt - now, null, true);
        } else {
            views.setViewVisibility(R.id.widget_countdown, View.GONE);
        }

        if (layout == R.layout.widget_square) {
            views.setTextViewText(R.id.widget_city, state.city);
            views.setTextViewText(R.id.widget_time, time);
            return views;
        }
        views.setTextViewText(R.id.widget_time, state.city.isEmpty() || !wide ? time : time + " · " + state.city);
        if (layout == R.layout.widget_strip) return views;

        views.setTextViewText(R.id.widget_left, state.left);
        if (!countdown) views.setViewVisibility(R.id.widget_left, View.GONE);
        int text = context.getResources().getColor(R.color.widget_text);
        int dim = context.getResources().getColor(R.color.widget_text_dim);
        int green = context.getResources().getColor(R.color.widget_top);
        for (int i = 0; i < CELLS.length; i++) {
            boolean next = i == state.next;
            views.setTextViewText(CELL_NAMES[i], state.names[i]);
            views.setTextViewText(CELL_TIMES[i], state.times[i]);
            views.setInt(CELLS[i], "setBackgroundResource", next ? R.drawable.widget_next : 0);
            views.setTextColor(CELL_NAMES[i], next ? green : dim);
            views.setTextColor(CELL_TIMES[i], next ? green : i < state.next ? dim : text);
        }

        boolean khatma = !state.khatma.isEmpty() && h >= FULL_WITH_KHATMA;
        views.setViewVisibility(R.id.widget_khatma, khatma ? View.VISIBLE : View.GONE);
        views.setTextViewText(R.id.widget_khatma, state.khatma);
        views.setOnClickPendingIntent(R.id.widget_khatma, openIntent(context, "khatma"));
        return views;
    }

    private static void updateAt(Context context, long at) {
        // Without waking the phone: nobody sees the widget while it sleeps.
        AlarmManager alarms = alarms(context);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) {
            alarms.setExact(AlarmManager.RTC, at, updateIntent(context));
        } else {
            alarms.set(AlarmManager.RTC, at, updateIntent(context));
        }
    }

    private static ComponentName component(Context context) {
        return new ComponentName(context, PrayerWidget.class);
    }

    private static AlarmManager alarms(Context context) {
        return (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    }

    private static PendingIntent updateIntent(Context context) {
        Intent intent = new Intent(context, PrayerWidget.class)
            .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, new int[] { 0 }); // onUpdate takes them all
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Opens the app; `part` is what was tapped, null for the widget itself. */
    private static PendingIntent openIntent(Context context, String part) {
        Intent intent = new Intent(context, MainActivity.class)
            .setAction(Intent.ACTION_MAIN)
            .addCategory(Intent.CATEGORY_LAUNCHER)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (part != null) intent.putExtra(MainActivity.EXTRA_TAPPED, part);
        return PendingIntent.getActivity(
            context, part == null ? 1 : 2, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
