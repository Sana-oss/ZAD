package com.sanaoss.zad;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What the widget shows at a moment, picked from the WidgetData of src/services/widget.ts. */
final class WidgetState {

    final boolean rtl;
    final String city;
    final String left;
    /** Instead of the times, when they have run out. */
    final String message;
    final String[] names = new String[5];
    /** The times of the day of the next prayer. */
    final String[] times = new String[5];
    String suffix = "";
    int next = -1;
    long nextAt;
    /** Empty without a khatma. */
    String khatma = "";
    /** When something changes, or 0. */
    long changesAt;

    WidgetState(String json, long now) throws JSONException {
        JSONObject data = new JSONObject(json);
        rtl = data.getBoolean("rtl");
        city = data.getString("city");
        left = data.getString("left");

        JSONArray days = data.getJSONArray("days");
        for (int d = 0; d < days.length() && next < 0; d++) {
            JSONArray day = days.getJSONArray(d);
            for (int i = 0; i < 5 && next < 0; i++) {
                if (day.getJSONObject(i).getLong("at") > now) pick(data.getJSONArray("names"), day, i);
            }
        }
        message = next < 0 ? data.getString("expired") : null;
        changesAt = nextAt;

        JSONArray lines = data.getJSONArray("khatma");
        for (int i = 0; i < lines.length(); i++) {
            long from = lines.getJSONObject(i).getLong("from");
            if (from > now) {
                if (changesAt == 0 || from < changesAt) changesAt = from;
                break;
            }
            khatma = lines.getJSONObject(i).getString("text");
        }
    }

    private void pick(JSONArray prayerNames, JSONArray day, int index) throws JSONException {
        next = index;
        nextAt = day.getJSONObject(index).getLong("at");
        suffix = day.getJSONObject(index).getString("suffix");
        for (int i = 0; i < 5; i++) {
            names[i] = prayerNames.getString(i);
            times[i] = day.getJSONObject(i).getString("time");
        }
    }
}
