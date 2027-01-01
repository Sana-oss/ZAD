package com.sanaoss.zad;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.AlarmManager;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowAlarmManager;
import org.robolectric.shadows.ShadowAppWidgetManager;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** The resources are written by src/services/widget.ts: Tripoli, 8 and 9 February 2027, a khatma of 20 days. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = { 24, 28, 31, 35 }, qualifiers = "w400dp-h800dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class PrayerWidgetTest {

    private static final long HOUR = 3600000L;
    private static final long NOW = 1802098800000L; // 17:00 in Tripoli

    private final Context context = RuntimeEnvironment.getApplication();

    private static String data(String language) throws Exception {
        try (InputStream in = PrayerWidgetTest.class.getResourceAsStream("/widget-" + language + ".json")) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    /** As the launcher shows it; also saved as an image to look at. */
    private View show(String name, WidgetState state, int width, int height) throws Exception {
        return show(name, state, width, height, NOW);
    }

    private View show(String name, WidgetState state, int width, int height, long now) throws Exception {
        float density = context.getResources().getDisplayMetrics().density;
        int w = Math.round(width * density);
        int h = Math.round(height * density);
        FrameLayout host = new FrameLayout(context);
        host.addView(PrayerWidget.render(context, state, width, height, now).apply(context, host));
        host.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        host.layout(0, 0, w, h);
        Bitmap bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        host.draw(new Canvas(bitmap));
        File dir = new File("build/widget-images/" + android.os.Build.VERSION.SDK_INT);
        dir.mkdirs();
        try (FileOutputStream out = new FileOutputStream(new File(dir, name + ".png"))) {
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
        }
        return host;
    }

    /** Nothing is cut off at the edges, and no line is shortened. */
    private static void assertFits(View view) {
        if (view.getVisibility() != View.VISIBLE) return;
        if (view instanceof TextView) {
            TextView text = (TextView) view;
            assertTrue(text.getText() + " is cut off", text.getLayout().getEllipsisCount(0) == 0);
            assertTrue(text.getText() + " is too low", text.getHeight() >= text.getLayout().getHeight());
        }
        if (view instanceof ImageView && view.getId() != R.id.widget_sky) {
            Drawable image = ((ImageView) view).getDrawable();
            assertTrue(view.getContentDescription() + " is made smaller", view.getWidth() >= image.getIntrinsicWidth()
                && view.getHeight() >= image.getIntrinsicHeight());
        }
        if (view instanceof android.view.ViewGroup) {
            android.view.ViewGroup group = (android.view.ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                View child = group.getChildAt(i);
                if (child.getVisibility() != View.VISIBLE) continue;
                assertTrue("outside the widget", child.getTop() >= 0 && child.getBottom() <= group.getHeight());
                assertFits(child);
            }
        }
    }

    private static String text(View view, int id) {
        View found = view.findViewById(id);
        return (found instanceof TextView ? ((TextView) found).getText() : found.getContentDescription()).toString();
    }

    @Test
    public void showsTheNextPrayerAtEverySize() throws Exception {
        int[][] sizes = { { 380, 210 }, { 340, 180 }, { 340, 160 }, { 250, 150 }, { 180, 180 }, { 130, 128 }, { 340, 70 }, { 200, 60 }, { 165, 60 } };
        for (String language : new String[] { "ar", "en" }) {
            WidgetState state = new WidgetState(data(language), NOW);
            for (int[] size : sizes) {
                View view = show(language + "-" + size[0] + "x" + size[1], state, size[0], size[1]);
                assertEquals(language.equals("ar") ? "المغرب" : "Maghrib", text(view, R.id.widget_name));
                assertFits(view);
            }
            // The longest countdown, in the narrowest widgets.
            WidgetState night = new WidgetState(data(language), NOW + 4 * HOUR);
            assertFits(show(language + "-night-110x60", night, 110, 60));
            assertFits(show(language + "-night-165x60", night, 165, 60));
            assertFits(show(language + "-night-110x128", night, 110, 128));
        }
    }

    @Test
    @Config(fontScale = 1.3f)
    public void fitsLargeLetters() throws Exception {
        WidgetState state = new WidgetState(data("ar"), NOW);
        int[][] sizes = { { 380, 234 }, { 340, 190 }, { 180, 190 }, { 340, 90 } };
        for (int[] size : sizes) assertFits(show("large-" + size[0] + "x" + size[1], state, size[0], size[1]));
    }

    @Test
    public void showsTheSkyOfEachPrayer() throws Exception {
        long[] before = { NOW - 11 * HOUR, NOW - 5 * HOUR, NOW - HOUR, NOW, NOW + 2 * HOUR };
        for (int i = 0; i < 5; i++) {
            WidgetState state = new WidgetState(data("ar"), before[i]);
            assertEquals(i, state.next);
            show("sky-" + i, state, 372, 186, before[i]);
        }
    }

    @Test
    public void goesOnToTheNextDay() throws Exception {
        WidgetState isha = new WidgetState(data("ar"), NOW + 2 * HOUR);
        assertEquals(4, isha.next);
        WidgetState night = new WidgetState(data("ar"), NOW + 5 * HOUR);
        assertEquals(0, night.next);
        assertEquals(new WidgetState(data("ar"), NOW + 12 * HOUR).nextAt, night.nextAt);
        // The khatma changes at 3 a.m., before Fajr.
        assertEquals(NOW + 10 * HOUR, night.changesAt);
        assertTrue(night.khatma.contains("إلى 31"));
        assertTrue(new WidgetState(data("ar"), NOW + 10 * HOUR).khatma.contains("إلى 32"));
    }

    @Test
    public void asksToOpenTheAppOnceTheTimesRunOut() throws Exception {
        WidgetState state = new WidgetState(data("ar"), NOW + 72 * HOUR);
        assertNotNull(state.message);
        assertEquals(state.message, text(show("expired", state, 340, 160), R.id.widget_message));
        assertFits(show("empty", null, 150, 60));
    }

    /** Writes the data as if the moment `then` were now. */
    private void saveAt(long then) throws Exception {
        long shift = System.currentTimeMillis() - then;
        JSONObject data = new JSONObject(data("ar"));
        JSONArray days = data.getJSONArray("days");
        for (int d = 0; d < days.length(); d++) {
            for (int i = 0; i < 5; i++) {
                JSONObject prayer = days.getJSONArray(d).getJSONObject(i);
                prayer.put("at", prayer.getLong("at") + shift);
            }
        }
        data.put("khatma", new JSONArray());
        context.getSharedPreferences("zad_widget", Context.MODE_PRIVATE).edit().putString("data", data.toString()).commit();
    }

    @Test
    public void updatesItselfAtTheNextPrayer() throws Exception {
        ShadowAppWidgetManager widgets = shadowOf(AppWidgetManager.getInstance(context));
        int id = widgets.createWidget(PrayerWidget.class, R.layout.widget_message);
        saveAt(NOW);
        PrayerWidget.updateAll(context);
        assertEquals("المغرب", text(widgets.getViewFor(id), R.id.widget_name));

        ShadowAlarmManager alarms = shadowOf((AlarmManager) context.getSystemService(Context.ALARM_SERVICE));
        ShadowAlarmManager.ScheduledAlarm alarm = alarms.getNextScheduledAlarm();
        long untilMaghrib = new WidgetState(data("ar"), NOW).nextAt - NOW;
        assertEquals(untilMaghrib, alarm.triggerAtTime - System.currentTimeMillis(), 60000);

        saveAt(NOW + untilMaghrib);
        new PrayerWidget().onReceive(context, shadowOf(alarm.operation).getSavedIntent());
        assertEquals("العشاء", text(widgets.getViewFor(id), R.id.widget_name));
    }

    @Test
    public void tappingThePortionOpensIt() throws Exception {
        View view = show("tap", new WidgetState(data("ar"), NOW), 340, 180);
        view.findViewById(R.id.widget_khatma).performClick();
        Intent intent = shadowOf(RuntimeEnvironment.getApplication()).getNextStartedActivity();
        assertEquals(new ComponentName(context, MainActivity.class), intent.getComponent());
        assertEquals("khatma", intent.getStringExtra(MainActivity.EXTRA_TAPPED));
        view.findViewById(android.R.id.background).performClick();
        assertNull(shadowOf(RuntimeEnvironment.getApplication()).getNextStartedActivity().getStringExtra(MainActivity.EXTRA_TAPPED));
    }
}
