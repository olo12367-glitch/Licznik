package com.reactnativeandroidwidget;

import android.content.Context;
import android.graphics.Bitmap;
import android.net.Uri;
import android.appwidget.AppWidgetManager;

// Dostęp do części biblioteki widocznych tylko w jej pakiecie: zapis obrazka i zadanie w tle
public final class WidgetyBridge {
    public static String write(Context c, int id, Bitmap b) { return RNWidgetImageProvider.writeImage(c, "widget_" + id + "_mode_light", b); }
    public static Uri uri(Context c, String file) { return RNWidgetImageProvider.getImageUri(c, file); }
    public static void run(Context c) { RNWidgetJsCommunication.startBackgroundTask(c, new androidx.work.Data.Builder().putString("widgetName", "").putInt("widgetId", 0).putString("widgetAction", "WIDGET_CLICK").build()); }
}
