package pl.licznik.widgety

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Rect
import android.view.ViewGroup
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.reactnativeandroidwidget.WidgetyBridge
import com.reactnativeandroidwidget.builder.WidgetFactory
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference

class WidgetyModule : Module() {
  companion object {
    private var live: WeakReference<WidgetyModule>? = null
    fun ping() { try { live?.get()?.sendEvent("wpis") } catch (_: Exception) {} }
  }
  private val ctx: Context get() = appContext.reactContext!!.applicationContext
  override fun definition() = ModuleDefinition {
    Name("Widgety")
    Events("wpis")
    OnCreate { live = WeakReference(this@WidgetyModule) }
    Function("pending") { Core.pending(ctx).toString() }
    Function("ack") { k: Int -> Core.ack(ctx, k); Unit }
    Function("forget") { id: Int -> Core.forget(ctx, id) }
    Function("list") { JSONArray().also { a -> Core.all(ctx).forEach { w -> val s = Core.size(ctx, w.id); a.put(JSONObject().put("id", w.id).put("name", w.name).put("width", s.first).put("height", s.second).put("fontScale", ctx.resources.configuration.fontScale.toDouble())) } }.toString() }
    Function("state") { s: String -> synchronized(Core.lock) { if (Core.pending(ctx).length() == 0) Core.setState(ctx, s) } }
    AsyncFunction("draw") { json: String, force: Boolean -> draw(JSONObject(json), force) }
  }
  private fun draw(s: JSONObject, force: Boolean): Boolean {
    val id = s.getInt("id"); val w = s.getInt("w"); val h = s.getInt("h"); val had = Core.rec(ctx, id)?.optJSONObject("imgs"); val imgs = JSONObject()
    // Obrazek o tej samej treści i rozmiarze rysuje się tylko raz
    fun img(tree: String): String {
      val key = Integer.toHexString(tree.hashCode()) + "_" + tree.length + "_" + w + "x" + h; if (!imgs.has(key)) imgs.put(key, had?.optJSONObject(key) ?: paint(id, tree, w, h)); return key
    }
    val r = JSONObject().put("T", s.getString("T")).put("g", s.optString("g")).put("main", img(s.getString("main")))
    s.optJSONObject("alts")?.let { a -> val o = JSONObject(); a.keys().forEach { k -> val l = a.getJSONArray(k); val n = JSONArray(); for (i in 0 until l.length()) n.put(img(l.getString(i))); o.put(k, n) }; r.put("alts", o) }
    s.optJSONArray("rows")?.let { l ->
      val rows = JSONArray(); for (i in 0 until l.length()) { val x = l.getJSONObject(i); val o = JSONObject().put("g", x.getString("g")).put("m", x.getBoolean("m")); for (k in listOf("h", "ok", "fail")) if (x.has(k)) o.put(k, img(x.getString(k))); rows.put(o) }
      val hs = s.getJSONArray("heads"); val heads = JSONArray(); for (i in 1 until hs.length()) heads.put(img(hs.getString(i))); r.put("rows", rows).put("head", img(hs.getString(0))).put("heads", heads)
    }
    return Core.put(ctx, id, r.put("imgs", imgs), force)
  }
  private fun map(o: JSONObject): Map<String, Any?> = o.keys().asSequence().associateWith { conv(o.get(it)) }
  private fun conv(v: Any?): Any? = when (v) { is JSONObject -> map(v); is JSONArray -> List(v.length()) { conv(v.get(it)) }; JSONObject.NULL -> null; is Int -> v.toDouble(); is Long -> v.toDouble(); else -> v }
  private fun paint(id: Int, tree: String, w: Int, h: Int): JSONObject {
    val x = WidgetFactory.buildWidgetFromRoot(appContext.reactContext as ReactApplicationContext, Arguments.makeNativeMap(map(JSONObject(tree))), w, h); val root = x.rootView as ViewGroup; val view = root.getChildAt(0)
    val b = Bitmap.createBitmap(view.measuredWidth, view.measuredHeight, Bitmap.Config.ARGB_8888); view.draw(Canvas(b)); val areas = JSONArray(); val full = view.measuredWidth.toDouble()
    for (c in x.clickableViews) {
      val q = Rect(); c.view.getDrawingRect(q); root.offsetDescendantRectToMyCoords(c.view, q); val l = (q.left / full).coerceIn(0.0, 0.99); val rr = (q.right / full).coerceIn(l + 0.01, 1.0)
      areas.put(JSONObject().put("l", l).put("r", rr).put("act", c.clickAction).put("data", c.clickActionData?.let { JSONObject(it.toHashMap() as Map<*, *>).toString() } ?: "{}").apply { c.accessibilityLabel?.let { put("label", it) } })
    }
    return JSONObject().put("f", WidgetyBridge.write(ctx, id, b)).put("a", areas).also { b.recycle() }
  }
}
