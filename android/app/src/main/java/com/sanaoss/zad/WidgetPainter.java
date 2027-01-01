package com.sanaoss.zad;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.util.TypedValue;

import androidx.core.content.res.ResourcesCompat;

/**
 * The pictures of the widget: the sky at the time of a prayer above the roofs
 * of an old town, and text in the font of the app, which a widget cannot use
 * in its own text views.
 */
final class WidgetPainter {

    /** From the top of the sky to the horizon, by prayer. */
    private static final int[][] SKY = {
        { 0xFF131D3D, 0xFF4A5487, 0xFFE7A78C },
        { 0xFF1B659E, 0xFF4D9AC7, 0xFFCFE6E8 },
        { 0xFF2C6790, 0xFF86A59B, 0xFFF2C77C },
        { 0xFF35264F, 0xFFA94A57, 0xFFF6A259 },
        { 0xFF080F26, 0xFF17264C, 0xFF35497D },
    };
    private static final int[] GROUND = { 0xFF121A33, 0xFF174450, 0xFF35443A, 0xFF27182F, 0xFF050A19 };
    /** The roofs further away, lighter as they are in haze. */
    private static final int[] FAR = { 0xFF3A406B, 0xFF4488A0, 0xFF7C8E74, 0xFF6E3550, 0xFF14204A };
    private static final int[] ORB = { 0xFFFBE9D2, 0xFFFFF6D8, 0xFFFFF0C4, 0xFFFFDFA0, 0xFFF3ECD6 };

    private static final int LIGHT = 0xFFF8CE7E;

    private static final int FAJR = 0;
    private static final int MAGHRIB = 3;
    private static final int ISHA = 4;
    private final Context context;
    private final float density;

    WidgetPainter(Context context) {
        this.context = context;
        this.density = context.getResources().getDisplayMetrics().density;
    }

    /**
     * All sizes in dp. `ground` is the height of the dark ground at the bottom
     * and `town` the scale of the roofs. The domes, the sun or moon and the
     * minaret stand at a part of the width, away from the text; a negative
     * part leaves the sun, or the domes and the minaret, out. Drawn for right-to-left text, mirrored otherwise.
     */
    Bitmap sky(int prayer, float width, float height, float ground, float town, float orbX, float minaretX, boolean rtl) {
        float scale = Math.min(density, 3f);
        Bitmap bitmap = Bitmap.createBitmap(Math.round(width * scale), Math.round(height * scale), Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        canvas.scale(scale, scale);
        if (!rtl) canvas.scale(-1, 1, width / 2, 0);

        // Rounded here: before Android 12 the launcher does not do it.
        float radius = context.getResources().getDimension(R.dimen.widget_radius) / density;
        Path outline = new Path();
        outline.addRoundRect(new RectF(0, 0, width, height), radius, radius, Path.Direction.CW);

        float horizon = height - ground;
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setShader(new LinearGradient(0, 0, 0, horizon, SKY[prayer], new float[] { 0, 0.55f, 1 }, Shader.TileMode.CLAMP));
        canvas.drawPath(outline, paint);
        paint.setShader(null);
        paint.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP)); // within the outline

        if (prayer == FAJR || prayer == ISHA) stars(canvas, paint, width, horizon);
        if (orbX >= 0) orb(canvas, paint, prayer, width * orbX, horizon, Math.min(1, horizon / 110));

        boolean lit = prayer != 1 && prayer != 2;
        paint.setColor(FAR[prayer]);
        houses(canvas, paint, width, horizon - 3 * town, town * 0.9f, -70, false);
        dome(canvas, paint, width * 0.03f, horizon - 3 * town, town, 20);
        dome(canvas, paint, width * 0.51f, horizon - 3 * town, town, 13);
        paint.setColor(GROUND[prayer]);
        houses(canvas, paint, width, horizon, town, 0, lit);
        if (minaretX >= 0) {
            boolean atTheEdge = minaretX < 0.3f;
            dome(canvas, paint, width * (atTheEdge ? 0.42f : 0.14f), horizon, town, 24);
            dome(canvas, paint, width * (atTheEdge ? 0.72f : 0.36f), horizon, town, 13);
            minaret(canvas, paint, width * minaretX, horizon, town, lit);
        }
        canvas.drawRect(0, horizon - 0.5f, width, height, paint);
        return bitmap;
    }

    private static void stars(Canvas canvas, Paint paint, float width, float horizon) {
        paint.setColor(Color.WHITE);
        int count = Math.round(width * horizon / 900);
        for (int i = 0; i < count; i++) {
            // The golden ratio spreads them evenly without a visible pattern.
            float x = (i * 0.618034f % 1) * width;
            float y = (i * 0.754878f % 1) * horizon * 0.75f;
            paint.setAlpha(90 + i * 53 % 130);
            canvas.drawCircle(x, y, i % 4 == 0 ? 0.9f : 0.55f, paint);
        }
        paint.setAlpha(255);
    }

    private static void orb(Canvas canvas, Paint paint, int prayer, float x, float horizon, float scale) {
        boolean moon = prayer == FAJR || prayer == ISHA;
        float[] heights = { 0.45f, 0.30f, 0.45f, 0.82f, 0.36f };
        float y = horizon * heights[prayer];
        float r = (moon ? 11 : prayer == MAGHRIB ? 19 : 14) * scale;
        float glow = r * (moon ? 3 : 4.5f);
        int color = ORB[prayer];

        paint.setShader(new RadialGradient(x, y, glow,
            new int[] { color & 0xFFFFFF | (moon ? 0x30000000 : 0x80000000), color & 0xFFFFFF }, null, Shader.TileMode.CLAMP));
        canvas.drawCircle(x, y, glow, paint);
        paint.setShader(null);

        paint.setColor(color);
        Path disc = new Path();
        disc.addCircle(x, y, r, Path.Direction.CW);
        if (moon) {
            Path shade = new Path();
            shade.addCircle(x + r * 0.45f, y - r * 0.25f, r * 0.88f, Path.Direction.CW);
            disc.op(shade, Path.Op.DIFFERENCE);
        }
        canvas.drawPath(disc, paint);
    }

    /** Low houses, over and over along the horizon. */
    private static void houses(Canvas canvas, Paint paint, float width, float horizon, float scale, float from, boolean lit) {
        // Width and height of each, and of the gaps between them.
        float[][] row = { { 24, 5 }, { 30, 11 }, { 18, 4 }, { 26, 8 }, { 34, 12 }, { 20, 6 }, { 28, 9 }, { 16, 3 }, { 32, 7 }, { 24, 11 }, { 22, 5 } };
        int color = paint.getColor();
        float x = from;
        for (int i = 0; x < width; i++) {
            float w = row[i % row.length][0] * scale;
            float h = row[i % row.length][1] * scale;
            canvas.drawRect(x, horizon - h, x + w + 0.3f, horizon + 1, paint);
            if (lit && h > 8 * scale && i % 2 == 1) window(canvas, paint, x + w * 0.4f, horizon - h * 0.7f, scale, color);
            x += w;
        }
    }

    private static void window(Canvas canvas, Paint paint, float x, float y, float scale, int color) {
        paint.setColor(LIGHT);
        canvas.drawRoundRect(new RectF(x, y, x + 2.6f * scale, y + 4 * scale), 1.3f * scale, 1.3f * scale, paint);
        paint.setColor(color);
    }

    private static void dome(Canvas canvas, Paint paint, float x, float horizon, float scale, float r) {
        float base = -r * 0.45f;
        float top = base - r * 1.25f;
        Path path = new Path();
        path.addRect(-r - 3, base, r + 3, 1, Path.Direction.CW);
        path.moveTo(-r, base);
        path.cubicTo(-r * 1.02f, base - r * 0.8f, -r * 0.35f, base - r * 0.95f, 0, top);
        path.cubicTo(r * 0.35f, base - r * 0.95f, r * 1.02f, base - r * 0.8f, r, base);
        path.close();
        path.addRect(-0.6f, top - 6, 0.6f, top + 2, Path.Direction.CW);
        place(canvas, paint, path, x, horizon, scale);
    }

    /** A square one with a balcony, as in the old town of Tripoli. */
    private static void minaret(Canvas canvas, Paint paint, float x, float horizon, float scale, boolean lit) {
        Path path = new Path();
        path.addRect(-9, -52, 9, 1, Path.Direction.CW);
        path.addRect(-12, -55, 12, -51, Path.Direction.CW);
        path.addRect(-6, -67, 6, -54, Path.Direction.CW);
        path.addRect(-7.5f, -69, 7.5f, -66.5f, Path.Direction.CW);
        path.moveTo(-6, -68);
        path.lineTo(0, -79);
        path.lineTo(6, -68);
        path.close();
        path.addRect(-0.6f, -85, 0.6f, -78, Path.Direction.CW);
        place(canvas, paint, path, x, horizon, scale);
        if (lit) window(canvas, paint, x - 1.3f * scale, horizon - 42 * scale, scale, paint.getColor());
    }

    private static void place(Canvas canvas, Paint paint, Path path, float x, float horizon, float scale) {
        canvas.save();
        canvas.translate(x, horizon);
        canvas.scale(scale, scale);
        canvas.drawPath(path, paint);
        canvas.restore();
    }

    /** One line of text, `size` in sp, in a box 1.4 times as high, which holds the dots below a final ي. */
    Bitmap text(String text, float size, boolean bold, int color, boolean shadow) {
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        paint.setTypeface(font(bold ? R.font.plex_bold : R.font.plex_medium));
        float px = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, size, context.getResources().getDisplayMetrics());
        paint.setTextSize(px);
        paint.setColor(color);
        if (shadow) paint.setShadowLayer(2 * density, 0, density * 0.5f, 0x59000000);

        int edge = Math.round(density); // for what reaches beyond the advance width
        int width = Math.max(1, (int) Math.ceil(paint.measureText(text))) + 2 * edge;
        int height = Math.max(1, Math.round(px * 1.4f));
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        bitmap.setDensity(context.getResources().getDisplayMetrics().densityDpi);
        new Canvas(bitmap).drawText(text, edge, px * 0.95f, paint);
        return bitmap;
    }

    private Typeface font(int id) {
        try {
            return ResourcesCompat.getFont(context, id);
        } catch (RuntimeException e) {
            return Typeface.DEFAULT; // unreadable font: better another one than no widget
        }
    }
}
