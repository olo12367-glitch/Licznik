package pl.licznik.widgety

import android.animation.ValueAnimator
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.content.res.ColorStateList
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.OvershootInterpolator
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.math.roundToLong

// Okienko nad pulpitem: „Jak poszło?”. Działa bez silnika aplikacji, więc otwiera się od razu.
class AskActivity : Activity() {
  private lateinit var root: FrameLayout; private lateinit var goal: JSONObject; private lateinit var day: JSONObject; private lateinit var theme: JSONObject; private lateinit var icons: JSONObject
  private var gid = ""; private var today = ""; private var past = ""; private val main = Handler(Looper.getMainLooper()); private val icon by lazy { try { Typeface.createFromAsset(assets, "fonts/MaterialCommunityIcons.ttf") } catch (_: Exception) { Typeface.DEFAULT } }
  private fun dp(x: Number) = (x.toFloat() * resources.displayMetrics.density).roundToInt()
  private fun col(k: String) = try { Color.parseColor(theme.getString(k)) } catch (_: Exception) { Color.WHITE }

  override fun onCreate(b: Bundle?) { super.onCreate(null); overridePendingTransition(0, 0); root = FrameLayout(this); setContentView(root); insets(); begin() }
  override fun onNewIntent(i: Intent) { super.onNewIntent(i); setIntent(i); begin() }
  override fun finish() { super.finish(); overridePendingTransition(0, 0) }
  override fun onDestroy() { main.removeCallbacksAndMessages(null); super.onDestroy() }
  private fun insets() {
    if (Build.VERSION.SDK_INT >= 30) { window.setDecorFitsSystemWindows(false); root.setOnApplyWindowInsetsListener { v, i -> val s = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime() or WindowInsets.Type.displayCutout()); v.setPadding(s.left, s.top, s.right, s.bottom); i } } else root.fitsSystemWindows = true
  }
  private fun begin() {
    main.removeCallbacksAndMessages(null); val uri = intent?.data?.toString().orEmpty(); gid = uri.substringAfterLast('/'); today = Core.today(); past = ""
    val s = Core.state(this); val g = s?.optJSONObject("goals")?.optJSONObject(gid); val d = g?.optJSONObject("days")?.optJSONObject(today)
    if (g == null || d == null || d.optBoolean("off")) { startActivity(Core.full(this, uri)); return finish() } // brak świeżych danych: pełny ekran z aplikacji
    goal = g; day = d; theme = s.getJSONObject("theme"); icons = s.getJSONObject("icons"); Core.warm(this)
    window.clearFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE); window.setLayout(-1, -1); window.setGravity(Gravity.FILL)
    val y = d.optJSONObject("late"); if (y != null && !y.optBoolean("done")) form(y) else form(null)
  }

  private fun shape(bg: Int, r: Int, line: Int? = null, w: Int = 1) = GradientDrawable().apply { setColor(bg); cornerRadius = dp(r).toFloat(); if (line != null) setStroke(dp(w), line) }
  private fun press(bg: GradientDrawable) = RippleDrawable(ColorStateList.valueOf(0x33888888), bg, null)
  private fun text(t: CharSequence, size: Int, c: Int = col("ink"), bold: Boolean = false, center: Boolean = false) = TextView(this).apply { text = t; textSize = size.toFloat(); setTextColor(c); if (bold) typeface = Typeface.DEFAULT_BOLD; if (center) gravity = Gravity.CENTER }
  private fun sign(k: String, size: Int, c: Int) = TextView(this).apply { typeface = icon; text = String(Character.toChars(icons.optInt(k, 63))); textSize = size.toFloat(); setTextColor(c); gravity = Gravity.CENTER; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }
  private fun lp(w: Int, h: Int, weight: Float = 0f, top: Int = 0, side: Int = 0) = LinearLayout.LayoutParams(w, h, weight).apply { topMargin = dp(top); marginEnd = dp(side) }
  private fun btn(t: String, alt: Boolean, on: () -> Unit) = text(t, 17, col(if (alt) "ink" else "onbtn"), true, true).apply { minHeight = dp(56); setPadding(dp(12), dp(8), dp(12), dp(8)); background = press(shape(col(if (alt) "card2" else "btn"), 16)); setOnClickListener { on() }; role(this) }
  private fun role(v: View) { v.isFocusable = true; v.accessibilityDelegate = object : View.AccessibilityDelegate() { override fun onInitializeAccessibilityNodeInfo(h: View, i: android.view.accessibility.AccessibilityNodeInfo) { super.onInitializeAccessibilityNodeInfo(h, i); i.className = "android.widget.Button" } } }

  private fun form(late: JSONObject?) {
    val T = late?.getString("d") ?: today; val src = late ?: day; val q = goal.optBoolean("q"); val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(18), dp(18), dp(18)) }
    box.addView(text(goal.getString("n"), 24, bold = true)); box.addView(text(src.getString("l"), 16, col("dim")))
    if (late != null || !q) box.addView(text(if (late != null) "Jak Ci poszło wczoraj?" else "Jak poszło dzisiaj?", 18, bold = true, center = true), lp(-1, -2, top = 14))
    if (q) number(box, src, T, late != null) else {
      val r = LinearLayout(this); fun b(s: String, l: String, bg: String, fg: String, side: Int) = r.addView(LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; background = press(shape(col(bg), 20)); addView(sign(s, 40, col(fg))); addView(text(l, 17, col(fg), true, true)); contentDescription = l; role(this); setOnClickListener { put(T, s, null, late != null) } }, lp(0, dp(108), 1f, side = side))
      b("ok", "Udało się", "btn", "onbtn", 12); b("fail", "Nie udało się", "red", "onred", 0); box.addView(r, lp(-1, -2, top = 14))
    }
    if (late == null && (day.has("s") || day.has("v"))) box.addView(btn("Wyczyść wpis", true) { Core.save(this, gid, today, null, null, false, "", 0); finish() }, lp(-1, -2, top = 12))
    box.addView(if (late != null) btn("Pomiń, przejdź do dzisiaj", true) { Core.save(this, gid, T, null, null, true, "", 0); past = ""; form(null) } else btn("Anuluj", true) { finish() }, lp(-1, -2, top = 12))
    root.removeAllViews(); root.setBackgroundColor(0xBB000000.toInt()); root.contentDescription = null; root.setOnClickListener { finish() }
    root.addView(ScrollView(this).apply { background = shape(col("bg"), 26, col("line")); clipToOutline = true; isClickable = true; addView(box) }, FrameLayout.LayoutParams(-1, -2, Gravity.CENTER).apply { setMargins(dp(16), dp(12), dp(16), dp(12)) })
  }

  private fun num(v: Double): String { val s = java.math.BigDecimal((v * 100).roundToLong()).movePointLeft(2).stripTrailingZeros().toPlainString().replace('.', ','); val p = s.split(","); return p[0].reversed().chunked(3).joinToString("\u00a0").reversed() + if (p.size > 1) "," + p[1] else "" }
  private fun fmt(v: Double): String { if (goal.optString("unit") != "min") return num(v) + "\u00a0" + goal.optString("unit"); val m = v.roundToInt(); val h = m / 60; return if (h > 0) "$h h" + (if (m % 60 > 0) " ${m % 60} min" else "") else "$m min" }
  private fun rich(a: String, b: String, c: Int) = SpannableStringBuilder(a).append(b).apply { setSpan(StyleSpan(Typeface.BOLD), a.length, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); setSpan(ForegroundColorSpan(c), a.length, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE) }
  private fun number(box: LinearLayout, src: JSONObject, T: String, late: Boolean) {
    val step = goal.optDouble("step", 1.0); val target = goal.optDouble("target"); val mx = goal.optString("dir") == "max"; val per = goal.optString("per"); val rest = src.optDouble("rest", 0.0)
    val sum = text("", 16, center = true); val cel = text("", 16, center = true); val err = text("Wpisz liczbę.", 16, col("red"), true, true).apply { visibility = View.GONE }
    val f = EditText(this).apply { setText(num(src.optDouble("v", 0.0)).replace("\u00a0", "")); inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL; keyListener = android.text.method.DigitsKeyListener.getInstance("0123456789,."); setSelectAllOnFocus(true); textSize = 34f; typeface = Typeface.DEFAULT_BOLD; gravity = Gravity.CENTER; setTextColor(col("green")); highlightColor = col("soft"); background = shape(col("card"), 16, col("line")); contentDescription = "Wartość, ${goal.optString("unit")}"; isSingleLine = true; setPadding(0, 0, 0, 0) }
    fun value() = f.text.toString().replace(',', '.').toDoubleOrNull()
    fun show() { val x = value() ?: 0.0; val all = x + rest; val over = mx && all > target; err.visibility = View.GONE; sum.text = rich("Tego dnia: ", fmt(x), col("ink")); cel.text = rich(if (per == "week") "Cały tydzień: " else if (per == "month") "Cały miesiąc: " else if (mx) "Limit: " else "Cel: ", (if (per == "day") "" else fmt(all) + " / ") + fmt(target), col(if (over) "red" else "green")) }
    fun set(x: Double) { f.setText(num(max(0.0, x)).replace("\u00a0", "")); f.setSelection(f.text.length) }
    f.addTextChangedListener(object : android.text.TextWatcher { override fun afterTextChanged(e: android.text.Editable?) = show(); override fun beforeTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {}; override fun onTextChanged(a: CharSequence?, b: Int, c: Int, d: Int) {} })
    fun sq(s: String, l: String, by: Double) = sign(s, 32, col("ink")).apply { background = press(shape(col("card2"), 20)); contentDescription = l; importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES; role(this); setOnClickListener { set((value() ?: 0.0) + by) } }
    box.addView(LinearLayout(this).apply { isFocusableInTouchMode = true; addView(sq("minus", "Mniej", -step), lp(dp(72), dp(72), side = 12)); addView(f, lp(0, dp(72), 1f, side = 12)); addView(sq("plus", "Więcej", step), lp(dp(72), dp(72))) }, lp(-1, -2, top = 14))
    val chips = goal.optJSONArray("chips") ?: JSONArray(); box.addView(LinearLayout(this).apply { for (i in 0 until chips.length()) { val c = chips.getJSONArray(i); addView(text(c.getString(0), 15, center = true).apply { minHeight = dp(48); background = press(shape(col("card"), 14, col("line"), 2)); role(this); setOnClickListener { set((value() ?: 0.0) + c.getDouble(1)) } }, lp(0, dp(48), 1f, side = if (i < chips.length() - 1) 8 else 0)) } }, lp(-1, -2, top = 14))
    box.addView(sum, lp(-1, -2, top = 14)); box.addView(cel); box.addView(err); show()
    box.addView(btn("Zapisz", false) { val v = value(); if (v == null) err.visibility = View.VISIBLE else put(T, null, v, late) }, lp(-1, -2, top = 12))
  }

  private fun put(T: String, s: String?, v: Double?, late: Boolean) {
    val target = goal.optDouble("target"); val mx = goal.optString("dir") == "max"
    if (late) { past = s ?: if (if (mx) v!! <= target else v!! >= target) "ok" else "fail"; Core.save(this, gid, T, s, v, false, "", 0); getSystemService(android.view.inputmethod.InputMethodManager::class.java).hideSoftInputFromWindow(root.windowToken, 0); return form(null) }
    val old = Pair(if (day.has("s")) day.getString("s") else null, if (day.has("v")) day.getDouble("v") else null); Core.save(this, gid, today, s, v, false, s ?: "", 0)
    val all = (v ?: 0.0) + day.optDouble("rest", 0.0); val kind = s ?: if (mx) (if (all > target) "fail" else "ok") else if (all >= target) "ok" else "part"
    val t = day.optJSONObject("t")?.let { it.optJSONObject(past) ?: it.optJSONObject("") } ?: return finish()
    if (kind == "part") return cheer(kind, "Dobry krok!", "Zostało " + fmt(max(0.0, target - all)), old)
    val p = t.optJSONArray(kind) ?: return finish()
    cheer(kind, p.getString(0), if (kind == "ok" && goal.optString("per") != "day") (if (goal.optString("per") == "week") "Ten tydzień: " else "Ten miesiąc: ") + fmt(all) + " / " + fmt(target) else p.getString(1), old)
  }

  // Krótka reakcja u góry; pulpit pod spodem można już normalnie klikać
  private fun cheer(kind: String, head: String, sub: String, old: Pair<String?, Double?>) {
    val ok = kind == "ok"; val ink = col(if (ok) "onbtn" else "ink"); getSystemService(android.view.inputmethod.InputMethodManager::class.java).hideSoftInputFromWindow(root.windowToken, 0)
    root.removeAllViews(); root.setBackgroundColor(Color.TRANSPARENT); root.setOnClickListener(null); root.isClickable = false
    window.addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE); window.setGravity(Gravity.TOP); window.setLayout(-1, -2)
    val card = FrameLayout(this).apply { background = shape(col(if (ok) "btn" else "card2"), 22, col(if (ok) "btn" else "line")); clipToOutline = true; accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE }
    if (ok && ValueAnimator.areAnimatorsEnabled()) card.addView(Confetti(this), FrameLayout.LayoutParams(-1, dp(92)))
    card.addView(LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL; minimumHeight = dp(92); setPadding(dp(14), dp(14), dp(14), dp(14)); addView(sign(if (kind == "fail") "heart" else "party", 42, ink), lp(-2, -2, side = 12))
      addView(LinearLayout(this@AskActivity).apply { orientation = LinearLayout.VERTICAL; addView(text(head, 21, ink, true)); addView(text(sub, 16, ink)) }, lp(0, -2, 1f))
      addView(text("Cofnij", 16, ink, true, true).apply { minHeight = dp(48); setPadding(dp(12), 0, dp(12), 0); role(this); setOnClickListener { Core.save(this@AskActivity, gid, today, old.first, old.second, false, old.first ?: "", 0); finish() } }) })
    root.addView(card, FrameLayout.LayoutParams(-1, -2).apply { setMargins(dp(12), dp(8), dp(12), dp(8)) }); card.translationY = -dp(150).toFloat(); card.animate().translationY(0f).setDuration(260).setInterpolator(OvershootInterpolator(1.1f)).start()
    main.postDelayed({ card.animate().translationY(-dp(190).toFloat()).setDuration(180).withEndAction { finish() }.start() }, 2600)
  }
  private class Confetti(c: Context) : View(c) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG); private var t = 0f; private val colors = intArrayOf(0xFFF0523D.toInt(), 0xFFFF9F1C.toInt(), 0xFF3B9CFF.toInt(), 0xFFA36BFF.toInt(), 0xFFF472B6.toInt(), 0xFFFFD43B.toInt())
    private val a = ValueAnimator.ofFloat(0f, 1f).apply { duration = 3200; repeatCount = ValueAnimator.INFINITE; interpolator = null; addUpdateListener { t = it.animatedValue as Float; invalidate() } }
    override fun onAttachedToWindow() { super.onAttachedToWindow(); a.start() }
    override fun onDetachedFromWindow() { a.cancel(); super.onDetachedFromWindow() }
    override fun onDraw(c: Canvas) { val d = resources.displayMetrics.density; for (i in 0 until 18) { val y = (t + (i * 37 % 100) / 100f) % 1f; p.color = colors[i % 6]; c.save(); c.translate(width * (i * 47 % 100) / 100f, -20 * d + y * (height + 40 * d)); c.rotate(y * 600); c.drawRect(-4 * d, -7 * d, 4 * d, 7 * d, p); c.restore() } }
  }
}
