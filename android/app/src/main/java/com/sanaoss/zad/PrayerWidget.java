package com.sanaoss.zad;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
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
    private static final int SQUARE = 128;
    private static final int FULL = 150;
    private static final int FULL_WITH_KHATMA = 180;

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
            manager.updateAppWidget(id, render(context, state, manager.getAppWidgetOptions(id), now));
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

    private static RemoteViews render(Context context, WidgetState state, Bundle options, long now) {
        int minWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int maxWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH);
        int minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT);
        int maxHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        // Held upright, a widget is as wide as its minimum and as high as its maximum.
        RemoteViews upright = render(context, state, minWidth, maxHeight, now);
        if (minWidth == maxWidth && minHeight == maxHeight) return upright;
        return new RemoteViews(render(context, state, maxWidth, minHeight, now), upright);
    }

    /** `width` and `height` in dp, 0 when the launcher does not tell. */
    static RemoteViews render(Context context, WidgetState state, int width, int height, long now) {
        if (state == null || state.message != null) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_message);
            if (state != null) views.setTextViewText(R.id.widget_message, state.message);
            views.setOnClickPendingIntent(android.R.id.background, openIntent(context, null));
            return views;
        }
        if (width <= 0) width = 320;
        if (height <= 0) height = FULL_WITH_KHATMA;

        // Larger letters need a larger widget.
        float scale = Math.max(1f, context.getResources().getConfiguration().fontScale);
        float w = width / scale;
        float h = height / scale;
        boolean wide = w >= 230;
        int layout = h < (wide ? FULL : SQUARE) ? R.layout.widget_strip : wide ? R.layout.widget_full : R.layout.widget_square;
        boolean full = layout == R.layout.widget_full;
        boolean strip = layout == R.layout.widget_strip;
        boolean khatma = full && !state.khatma.isEmpty() && h >= FULL_WITH_KHATMA;
        RemoteViews views = new RemoteViews(context.getPackageName(), layout);
        WidgetPainter painter = new WidgetPainter(context);
        Bitmap name = painter.text(state.names[state.next], strip ? 20 : full ? 28 : 26, true, Color.WHITE, true);
        // On one line there may be no room for both, and the name matters more.
        float beside = (width - name.getWidth() / context.getResources().getDisplayMetrics().density - 40) / scale;
        boolean countdown = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N
            && (!strip || beside >= (state.nextAt - now >= 10 * 3600000 ? 80 : 70));
        views.setInt(android.R.id.background, "setLayoutDirection", state.rtl ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);
        views.setOnClickPendingIntent(android.R.id.background, openIntent(context, null));

        float ground = strip ? 7 : full ? (khatma ? 81 : 52) * scale : 20;
        float horizon = height - ground;
        float town = strip ? 0.5f : full ? Math.min(1.1f, horizon / 105) : Math.min(0.9f, horizon / 165);
        float orb = strip ? (w >= 230 ? 0.42f : -1) : full ? 0.25f : 0.3f;
        float minaret = strip ? -1 : full ? 0.43f : 0.14f;
        views.setImageViewBitmap(R.id.widget_sky, painter.sky(state.next, width, height, ground, town, orb, minaret, state.rtl));

        String time = state.times[state.next] + " " + state.suffix;
        if (!state.city.isEmpty() && wide) time += state.rtl ? "، " + state.city : ", " + state.city;
        views.setImageViewBitmap(R.id.widget_name, name);
        views.setContentDescription(R.id.widget_name, state.names[state.next]);
        setText(views, painter, R.id.widget_time, time, strip ? 12 : 14, false, Color.WHITE, true);

        if (countdown && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            views.setChronometerCountDown(R.id.widget_countdown, true);
            views.setChronometer(R.id.widget_countdown, SystemClock.elapsedRealtime() + state.nextAt - now, null, true);
        } else {
            views.setViewVisibility(R.id.widget_countdown, View.GONE);
        }
        if (!full) return views;

        if (countdown) {
            setText(views, painter, R.id.widget_left, state.left, 14, false, Color.WHITE, true);
        } else {
            views.setViewVisibility(R.id.widget_left, View.GONE);
        }
        for (int i = 0; i < CELL_NAMES.length; i++) {
            boolean next = i == state.next;
            int color = next ? Color.WHITE : i < state.next ? 0x99FFFFFF : 0xCCFFFFFF;
            setText(views, painter, CELL_NAMES[i], state.names[i], w < 290 ? 10 : 12, next, color, false);
            setText(views, painter, CELL_TIMES[i], state.times[i], 15, next, color, false);
        }
        views.setViewVisibility(R.id.widget_khatma, khatma ? View.VISIBLE : View.GONE);
        if (khatma) {
            setText(views, painter, R.id.widget_khatma, state.khatma, 12, false, Color.WHITE, false);
            views.setOnClickPendingIntent(R.id.widget_khatma, openIntent(context, "khatma"));
        }
        return views;
    }

    private static void setText(RemoteViews views, WidgetPainter painter, int id, String text, float size, boolean bold, int color, boolean shadow) {
        views.setImageViewBitmap(id, painter.text(text, size, bold, color, shadow));
        views.setContentDescription(id, text);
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
