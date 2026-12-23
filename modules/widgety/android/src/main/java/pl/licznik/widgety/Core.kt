package pl.licznik.widgety

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import com.facebook.react.ReactApplication
import com.reactnativeandroidwidget.WidgetyBridge
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.max
import kotlin.math.roundToInt

/*
 Pamięć i rysowanie widgetów po stronie Androida.
 JS przygotowuje z góry obrazki „po dotknięciu”, więc odpowiedź to sama podmiana obrazka, bez czekania na silnik aplikacji.
 Dotknięcia trafiają do kolejki zapisanej na dysku; JS dopisuje je do bazy i potwierdza (ack).
*/
object Core {
  val lock = Any()
  private fun prefs(c: Context) = c.getSharedPreferences("widgety", Context.MODE_PRIVATE)
  private fun obj(c: Context, k: String) = prefs(c).getString(k, null)?.let { try { JSONObject(it) } catch (_: Exception) { null } }
  fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
  fun rec(c: Context, id: Int) = obj(c, "w$id")
  fun state(c: Context) = obj(c, "state")
  fun setState(c: Context, s: String) = prefs(c).edit().putString("state", s).apply()
  fun pending(c: Context) = JSONArray(prefs(c).getString("pending", "[]"))
  fun ack(c: Context, upTo: Int) = synchronized(lock) {
    val a = pending(c); val r = JSONArray(); for (i in 0 until a.length()) if (a.getJSONObject(i).getInt("k") > upTo) r.put(a.get(i))
    prefs(c).edit().putString("pending", r.toString()).commit()
  }
  private fun push(c: Context, e: JSONObject) {
    val k = prefs(c).getInt("seq", 0) + 1
    prefs(c).edit().putString("pending", pending(c).put(e.put("k", k)).toString()).putInt("seq", k).commit()
  }

  class W(val id: Int, val name: String)
  fun all(c: Context): List<W> { val m = AppWidgetManager.getInstance(c); return m.installedProviders.filter { it.provider.packageName == c.packageName }.flatMap { p -> m.getAppWidgetIds(p.provider).map { W(it, p.provider.className.substringAfterLast('.')) } } }
  // Rozmiar podany przez launcher; proporcje są pewne, a dokładną skalę dopasowuje układ
  fun size(c: Context, id: Int): Pair<Int, Int> {
    val m = AppWidgetManager.getInstance(c); val o = m.getAppWidgetOptions(id); val land = c.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
    if (Build.VERSION.SDK_INT >= 31) {
      @Suppress("DEPRECATION") val s = o.getParcelableArrayList<SizeF>(AppWidgetManager.OPTION_APPWIDGET_SIZES)?.filter { it.width > 0 && it.height > 0 }
      if (!s.isNullOrEmpty()) { val b = if (land) s.maxByOrNull { it.width }!! else s.maxByOrNull { it.height }!!; return Pair(b.width.roundToInt(), b.height.roundToInt()) }
    }
    val w = o.getInt(if (land) AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH else AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH); val h = o.getInt(if (land) AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT else AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT)
    if (w > 0 && h > 0) return Pair(w, h)
    val i = m.getAppWidgetInfo(id); val d = c.resources.displayMetrics.density
    return Pair(max(40, ((i?.minWidth ?: 0) / d).roundToInt()), max(40, ((i?.minHeight ?: 0) / d).roundToInt()))
  }

  // Po aktualizacji aplikacji i po restarcie telefonu Android czyści widgety: inny znacznik oznacza rysowanie od nowa
  private fun stamp(c: Context) = "${c.packageManager.getPackageInfo(c.packageName, 0).lastUpdateTime}/${Settings.Global.getInt(c.contentResolver, Settings.Global.BOOT_COUNT, 0)}"
  // Zapis nowego wyglądu. Zwraca false, gdy w międzyczasie przyszło dotknięcie: wtedy obrazek z JS jest już nieaktualny.
  fun put(c: Context, id: Int, r: JSONObject, force: Boolean): Boolean = synchronized(lock) {
    if (pending(c).length() > 0) return false
    val old = rec(c, id); r.put("stamp", stamp(c)); val same = old != null && old.optString("stamp") == r.getString("stamp") && shown(old) == shown(r)
    prefs(c).edit().putString("w$id", r.toString()).apply()
    if (!same || force) apply(c, id, r)
    clean(c, id, r, old); true
  }
  // To, co widać i co się klika; bez zmian tutaj nie ma po co ruszać widgetu
  private fun shown(r: JSONObject): String { val s = StringBuilder(r.optString("T")).append(r.optString("main")).append(r.optString("head")); val rows = r.optJSONArray("rows"); if (rows != null) for (i in 0 until rows.length()) s.append(rows.getJSONObject(i).getString("h")); return s.toString() }
  private fun clean(c: Context, id: Int, r: JSONObject, old: JSONObject?) {
    val keep = HashSet<String>(); for (x in listOf(r, old)) x?.optJSONObject("imgs")?.let { m -> m.keys().forEach { keep.add(m.getJSONObject(it).getString("f")) } }
    File(c.filesDir, "widget_images").listFiles { f -> f.name.startsWith("widget_${id}_") && f.name !in keep }?.forEach { it.delete() }
  }
  fun forget(c: Context, id: Int) { prefs(c).edit().remove("w$id").apply() }

  private fun intent(c: Context, id: Int, a: JSONObject) = Intent(c, TapReceiver::class.java).addFlags(Intent.FLAG_RECEIVER_FOREGROUND).putExtra("id", id).putExtra("act", a.optString("act")).putExtra("data", a.optString("data"))
  private fun tap(c: Context, id: Int, i: Int, a: JSONObject, row: Boolean): RemoteViews {
    val v = RemoteViews(c.packageName, R.layout.w_tap); val l = a.getDouble("l").toFloat(); val r = a.getDouble("r").toFloat()
    v.setFloat(R.id.w_tap_a, "setWeightSum", 1f / (1f - l)); v.setFloat(R.id.w_tap_b, "setWeightSum", (1f - l) / (r - l))
    if (a.has("label")) v.setContentDescription(R.id.w_tap, a.getString("label"))
    if (row) { v.setOnClickFillInIntent(R.id.w_tap, Intent().putExtra("act", a.optString("act")).putExtra("data", a.optString("data"))); return v }
    val f = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE; val u = Uri.parse("widgety://$id/$i"); val act = a.optString("act")
    val direct = if (act == "OPEN_URI") ask(c, JSONObject(a.optString("data", "{}")).optString("uri")) else if (act == "OPEN_APP") c.packageManager.getLaunchIntentForPackage(c.packageName) else null
    // Okienko otwiera się wprost z pulpitu, bez pośredników
    v.setOnClickPendingIntent(R.id.w_tap, if (direct != null) PendingIntent.getActivity(c, id * 100 + i, direct, f) else PendingIntent.getBroadcast(c, 0, intent(c, id, a).setData(u), f)); return v
  }
  private fun taps(c: Context, id: Int, v: RemoteViews, areas: JSONArray, row: Boolean) { v.removeAllViews(R.id.w_taps); for (i in 0 until areas.length()) v.addView(R.id.w_taps, tap(c, id, i, areas.getJSONObject(i), row)) }
  fun row(c: Context, id: Int, r: JSONObject, i: Int): RemoteViews {
    val m = r.getJSONObject("imgs").getJSONObject(r.getJSONArray("rows").getJSONObject(i).getString("h")); val v = RemoteViews(c.packageName, R.layout.w_row)
    v.setImageViewUri(R.id.w_row_img, WidgetyBridge.uri(c, m.getString("f"))); taps(c, id, v, m.getJSONArray("a"), true); return v
  }
  fun apply(c: Context, id: Int, r: JSONObject) {
    val m = AppWidgetManager.getInstance(c); val imgs = r.getJSONObject("imgs"); val v = RemoteViews(c.packageName, R.layout.w_widget); val main = imgs.getJSONObject(r.getString("main")); val rows = r.optJSONArray("rows")
    // Tło listy rozciąga się na cały widget, zwykły widget zachowuje proporcje
    val img = if (rows != null) R.id.w_card else R.id.w_img; v.setImageViewUri(img, WidgetyBridge.uri(c, main.getString("f"))); v.setViewVisibility(R.id.w_card, if (rows != null) View.VISIBLE else View.GONE); v.setViewVisibility(R.id.w_img, if (rows == null) View.VISIBLE else View.GONE)
    v.setViewVisibility(R.id.w_box, if (rows != null) View.VISIBLE else View.GONE)
    if (rows == null) taps(c, id, v, main.getJSONArray("a"), false) else {
      val head = imgs.getJSONObject(r.getString("head")); v.removeAllViews(R.id.w_taps); v.setImageViewUri(R.id.w_head, WidgetyBridge.uri(c, head.getString("f")))
      head.getJSONArray("a").optJSONObject(0)?.let { v.setContentDescription(R.id.w_head, it.optString("label")) }
      v.setOnClickPendingIntent(R.id.w_head, PendingIntent.getActivity(c, id * 100, c.packageManager.getLaunchIntentForPackage(c.packageName)!!, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
      v.setPendingIntentTemplate(R.id.w_list, PendingIntent.getBroadcast(c, 0, Intent(c, TapReceiver::class.java).addFlags(Intent.FLAG_RECEIVER_FOREGROUND).setData(Uri.parse("widgety://$id/lista")).putExtra("id", id), PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)))
      // Te same identyfikatory wierszy: launcher podmienia zawartość na miejscu, bez migania i bez powrotu na górę
      if (Build.VERSION.SDK_INT >= 31) {
        val b = RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(1)
        for (i in 0 until rows.length()) b.addItem(rows.getJSONObject(i).getString("g").hashCode().toLong(), row(c, id, r, i))
        v.setRemoteAdapter(R.id.w_list, b.build())
      } else v.setRemoteAdapter(R.id.w_list, Intent(c, RowsService::class.java).setData(Uri.parse("widgety://$id/wiersze")).putExtra("id", id))
    }
    m.updateAppWidget(id, v); if (rows != null && Build.VERSION.SDK_INT < 31) m.notifyAppWidgetViewDataChanged(id, R.id.w_list)
  }

  // Podmienia obrazek na przygotowany „po dotknięciu”. key: ok, fail, add, q
  private fun swap(r: JSONObject, g: String, key: String): Boolean {
    val rows = r.optJSONArray("rows")
    if (rows != null) {
      for (i in 0 until rows.length()) { val x = rows.getJSONObject(i); if (x.getString("g") != g) continue
        val h = x.optString(key); if (h.isEmpty()) return false; x.put("h", h)
        if (!x.optBoolean("m")) { x.put("m", true); val hs = r.optJSONArray("heads"); if (hs != null && hs.length() > 0) { r.put("head", hs.getString(0)); hs.remove(0) } }
        return true }
      return false
    }
    if (r.optString("g") != g) return false
    val a = r.optJSONObject("alts")?.optJSONArray(key) ?: return false; if (a.length() == 0) return false
    r.put("main", a.getString(0)); if (key == "add" || key == "q") a.remove(0); return true
  }
  private fun swapAll(c: Context, g: String, key: String, first: Int) {
    val e = prefs(c).edit(); for (w in all(c).sortedBy { if (it.id == first) 0 else 1 }) { val r = rec(c, w.id) ?: continue; if (r.optString("T") == today() && swap(r, g, key)) { apply(c, w.id, r); e.putString("w${w.id}", r.toString()) } }; e.apply()
  }
  // Zapis z okienka lub przycisku: kolejka na dysk, widget od razu, reszta w tle
  fun save(c: Context, g: String, day: String, s: String?, v: Double?, skip: Boolean, key: String, from: Int) {
    synchronized(lock) {
      push(c, JSONObject().put("g", g).put("d", day).apply { if (s != null) put("s", s); if (v != null) put("v", v); if (skip) put("skip", true) })
      state(c)?.let { st -> st.optJSONObject("goals")?.optJSONObject(g)?.optJSONObject("days")?.optJSONObject(day)?.let { d -> d.remove("s"); d.remove("v"); if (s != null) d.put("s", s); if (v != null) d.put("v", v); setState(c, st.toString()) } }
      if (day == today() && key.isNotEmpty()) swapAll(c, g, key, from)
    }
    kick(c)
  }
  fun click(c: Context, id: Int, act: String, data: JSONObject) {
    val g = data.optString("id"); val T = today()
    when (act) {
      "OPEN_URI" -> open(c, ask(c, data.optString("uri")))
      "OPEN_APP" -> open(c, c.packageManager.getLaunchIntentForPackage(c.packageName)!!)
      "QUOTE" -> { synchronized(lock) { push(c, JSONObject().put("q", 1)); rec(c, id)?.let { if (swap(it, "", "q")) { apply(c, id, it); prefs(c).edit().putString("w$id", it.toString()).apply() } } }; kick(c) }
      // Widget narysowany wczoraj: nie wiadomo, czy trzeba dopytać o wczoraj, więc pyta okienko
      "SET", "ADD" -> if (rec(c, id)?.optString("T") != T) open(c, ask(c, "dlasiebie://wpis/$g")) else if (act == "SET") data.optString("s").let { save(c, g, T, it, null, false, it, id) }
        else { val st = state(c)?.optJSONObject("goals")?.optJSONObject(g); val d = st?.optJSONObject("days")?.optJSONObject(T); if (st == null || d == null) open(c, ask(c, "dlasiebie://wpis/$g")) else save(c, g, T, null, ((d.optDouble("v", 0.0) + st.optDouble("step", 1.0)) * 100).roundToInt() / 100.0, false, "add", id) }
    }
  }
  private fun open(c: Context, i: Intent) = c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  // Zwykły wpis obsługuje lekkie okienko; resztę (wybór postanowienia) ekran z aplikacji
  fun ask(c: Context, uri: String): Intent = if (uri.startsWith("dlasiebie://wpis/")) Intent(c, AskActivity::class.java).setData(Uri.parse(uri)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) else full(c, uri)
  fun full(c: Context, uri: String): Intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).setPackage(c.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
  fun warm(c: Context) { try { (c.applicationContext as ReactApplication).reactHost?.start() } catch (_: Exception) {} }
  // Działająca aplikacja dostaje sygnał od razu; zadanie w tle pilnuje, żeby zapis doszedł także po jej zamknięciu
  fun kick(c: Context) { WidgetyModule.ping(); warm(c); WidgetyBridge.run(c.applicationContext) }
}
