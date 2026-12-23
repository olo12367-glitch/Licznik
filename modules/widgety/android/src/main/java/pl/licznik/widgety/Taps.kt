package pl.licznik.widgety

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import org.json.JSONObject

class TapReceiver : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    try { Core.click(c, i.getIntExtra("id", 0), i.getStringExtra("act") ?: return, JSONObject(i.getStringExtra("data").orEmpty().ifEmpty { "{}" })) } catch (e: Exception) { android.util.Log.e("Widgety", "Dotknięcie", e) }
  }
}
// Wiersze listy dla Androida 11 i starszych; nowsze dostają je razem z widgetem
class RowsService : RemoteViewsService() {
  override fun onGetViewFactory(i: Intent): RemoteViewsFactory = object : RemoteViewsFactory {
    val id = i.getIntExtra("id", 0); var r: JSONObject? = null
    override fun onCreate() {}
    override fun onDestroy() {}
    override fun onDataSetChanged() { r = Core.rec(this@RowsService, id) }
    override fun getCount() = r?.optJSONArray("rows")?.length() ?: 0
    override fun getViewAt(p: Int): RemoteViews? = try { r?.let { Core.row(this@RowsService, id, it, p) } } catch (_: Exception) { null }
    override fun getLoadingView() = RemoteViews(packageName, R.layout.w_row)
    override fun getViewTypeCount() = 1
    override fun getItemId(p: Int) = r?.optJSONArray("rows")?.optJSONObject(p)?.optString("g").hashCode().toLong()
    override fun hasStableIds() = true
  }
}
