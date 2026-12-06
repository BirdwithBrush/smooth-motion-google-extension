package com.birdwithbrush.smoothmotion

import android.app.Activity
import android.app.AlertDialog
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.inputmethod.EditorInfo
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.io.ByteArrayInputStream
import java.util.Locale

class MainActivity : Activity() {
    private lateinit var browser: WebView
    private lateinit var address: EditText
    private lateinit var status: TextView
    @Volatile private var currentPageHost: String = ""
    private val prefs by lazy { getSharedPreferences("smoothmotion_settings", MODE_PRIVATE) }
    private val blockedDomains: Set<String> by lazy {
        assets.open("adblock-domains.txt").bufferedReader().useLines { lines ->
            lines.map { it.trim().lowercase(Locale.ROOT) }.filter { it.isNotEmpty() }.toSet()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(15, 19, 30)
        window.navigationBarColor = Color.rgb(15, 19, 30)
        buildInterface()
        configureBrowser()
        if (savedInstanceState != null) browser.restoreState(savedInstanceState)
        else browser.loadUrl("https://www.google.com")
    }

    private fun buildInterface() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(15, 19, 30))
            setPadding(dp(10), dp(8), dp(10), dp(6))
        }
        val heading = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val brand = TextView(this).apply {
            text = "SM  SmoothMotion"
            textSize = 20f
            setTextColor(Color.WHITE)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(4), dp(8), dp(8), dp(8))
        }
        heading.addView(brand, LinearLayout.LayoutParams(0, dp(44), 1f))
        heading.addView(button("Settings") { showSettings() }, LinearLayout.LayoutParams(dp(94), dp(42)))
        root.addView(heading)

        val addressRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        address = EditText(this).apply {
            hint = "Search or enter website"
            setSingleLine(true)
            textSize = 15f
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
            setPadding(dp(12), 0, dp(8), 0)
            setBackgroundColor(Color.rgb(37, 44, 61))
            imeOptions = EditorInfo.IME_ACTION_GO
            setOnEditorActionListener { _, action, _ ->
                if (action == EditorInfo.IME_ACTION_GO) {
                    navigate(address.text.toString())
                    true
                } else false
            }
        }
        addressRow.addView(address, LinearLayout.LayoutParams(0, dp(46), 1f))
        addressRow.addView(button("Go") { navigate(address.text.toString()) }, LinearLayout.LayoutParams(dp(58), dp(44)))
        root.addView(addressRow)

        browser = WebView(this)
        root.addView(browser, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        status = TextView(this).apply {
            text = "Ready"
            textSize = 11f
            setTextColor(Color.LTGRAY)
            setPadding(dp(4), dp(5), dp(4), dp(5))
        }
        root.addView(status)

        val controls = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        controls.addView(button("Back") { if (browser.canGoBack()) browser.goBack() }, LinearLayout.LayoutParams(0, dp(44), 1f))
        controls.addView(button("Forward") { if (browser.canGoForward()) browser.goForward() }, LinearLayout.LayoutParams(0, dp(44), 1f))
        controls.addView(button("Reload") { browser.reload() }, LinearLayout.LayoutParams(0, dp(44), 1f))
        controls.addView(button("Home") { browser.loadUrl("https://www.google.com") }, LinearLayout.LayoutParams(0, dp(44), 1f))
        root.addView(controls)
        setContentView(root)
    }

    private fun configureBrowser() {
        browser.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = false
            allowFileAccess = false
            allowContentAccess = true
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            safeBrowsingEnabled = true
            mediaPlaybackRequiresUserGesture = true
        }
        browser.addJavascriptInterface(PageBridge { fps, frameTime, canvases ->
            runOnUiThread {
                status.text = "Page animation: " + fps + " FPS  •  " + frameTime + "ms/frame  •  " + canvases + " canvas"
            }
        }, "SmoothMotionNative")
        browser.webChromeClient = WebChromeClient()
        browser.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
                val req = request ?: return null
                val host = req.url.host ?: return null
                if (!req.isForMainFrame && prefs.getBoolean("adBlock", true) && !isAllowlistedHost(currentPageHost) && isBlockedHost(host)) {
                    return WebResourceResponse("text/plain", "UTF-8", ByteArrayInputStream(ByteArray(0)))
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val req = request ?: return false
                if (!req.isForMainFrame) return false
                val target = req.url
                if (target.scheme != "https" && target.scheme != "http") return true
                val host = target.host ?: return true
                currentPageHost = host.lowercase(Locale.ROOT)
                if (prefs.getBoolean("adBlock", true) && isBlockedHost(host)) {
                    runOnUiThread { Toast.makeText(this@MainActivity, "Blocked an advertising destination", Toast.LENGTH_SHORT).show() }
                    return true
                }
                if (prefs.getBoolean("redirectGuard", true)) {
                    val reasons = riskReasons(target)
                    if (reasons.isNotEmpty()) {
                        runOnUiThread { showRiskWarning(target, reasons) }
                        return true
                    }
                }
                return false
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                currentPageHost = runCatching { Uri.parse(url ?: "").host?.lowercase(Locale.ROOT) ?: "" }.getOrDefault("")
                status.text = "Loading…"
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (!url.isNullOrBlank()) address.setText(url)
                injectPageTools()
                status.text = if (!prefs.getBoolean("performanceMonitor", true) || prefs.getBoolean("performanceBoost", false)) {
                    "Loaded  •  Performance monitor paused"
                } else "Loaded  •  SmoothMotion protection active"
            }
        }
    }

    private fun navigate(raw: String) {
        val input = raw.trim()
        if (input.isEmpty()) return
        val destination = if (input.contains(" ") || (!input.contains(".") && !input.startsWith("http"))) {
            "https://www.google.com/search?q=" + Uri.encode(input)
        } else if (input.startsWith("https://", true) || input.startsWith("http://", true)) input
        else "https://$input"
        val target = Uri.parse(destination)
        if (prefs.getBoolean("redirectGuard", true)) {
            val reasons = riskReasons(target)
            if (reasons.isNotEmpty()) {
                showRiskWarning(target, reasons)
                return
            }
        }
        browser.loadUrl(destination)
    }

    private fun isBlockedHost(host: String): Boolean {
        val normalized = host.lowercase(Locale.ROOT).trimEnd('.')
        if (isAllowlistedHost(normalized)) return false
        return blockedDomains.any { normalized == it || normalized.endsWith(".$it") }
    }

    private fun isAllowlistedHost(host: String): Boolean {
        val normalized = host.lowercase(Locale.ROOT).trimEnd('.')
        val allowed = prefs.getStringSet("allowedSites", emptySet()) ?: emptySet()
        return allowed.any { normalized == it || normalized.endsWith(".$it") }
    }

    private fun normalizeAllowedDomain(raw: String): String? {
        val value = raw.trim().let { if (it.startsWith("http://", true) || it.startsWith("https://", true)) it else "https://$it" }
        val host = runCatching { Uri.parse(value).host?.lowercase(Locale.ROOT)?.trimEnd('.') }.getOrNull()
        if (host.isNullOrBlank() || !host.contains(".") || host.any { !(it.isLetterOrDigit() || it == '.' || it == '-') }) return null
        return host.removePrefix("www.")
    }

    private fun showAllowedSites() {
        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(8), dp(18), dp(8))
        }
        val inputRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val domainInput = EditText(this).apply {
            hint = "example.com"
            setSingleLine(true)
            textSize = 15f
        }
        inputRow.addView(domainInput, LinearLayout.LayoutParams(0, dp(48), 1f))
        panel.addView(inputRow)
        val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        panel.addView(list)
        val dialog = AlertDialog.Builder(this)
            .setTitle("Sites excluded from ad blocking")
            .setView(ScrollView(this).apply { addView(panel) })
            .setNegativeButton("Close", null)
            .create()

        fun renderList() {
            list.removeAllViews()
            val domains = (prefs.getStringSet("allowedSites", emptySet()) ?: emptySet()).toSortedSet()
            if (domains.isEmpty()) {
                list.addView(TextView(this).apply {
                    text = "No sites added yet."
                    setTextColor(Color.DKGRAY)
                    setPadding(0, dp(12), 0, dp(12))
                })
            }
            domains.forEach { domain ->
                val row = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    gravity = Gravity.CENTER_VERTICAL
                    setPadding(0, dp(4), 0, dp(4))
                }
                row.addView(TextView(this).apply {
                    text = domain
                    textSize = 14f
                    setTextColor(Color.BLACK)
                }, LinearLayout.LayoutParams(0, dp(42), 1f))
                row.addView(button("Remove") {
                    val next = domains.toMutableSet().apply { remove(domain) }
                    prefs.edit().putStringSet("allowedSites", next).apply()
                    renderList()
                    browser.reload()
                })
                list.addView(row)
            }
        }

        val addButton = button("Add site") {
            val domain = normalizeAllowedDomain(domainInput.text.toString())
            if (domain == null) {
                Toast.makeText(this, "Enter a valid domain such as example.com", Toast.LENGTH_SHORT).show()
            } else {
                val next = (prefs.getStringSet("allowedSites", emptySet()) ?: emptySet()).toMutableSet()
                if (next.size >= 100 && domain !in next) {
                    Toast.makeText(this, "The allowlist is full (100 sites)", Toast.LENGTH_SHORT).show()
                } else {
                    next.add(domain)
                    prefs.edit().putStringSet("allowedSites", next).apply()
                    domainInput.text.clear()
                    renderList()
                    browser.reload()
                }
            }
        }
        panel.addView(addButton)
        renderList()
        dialog.show()
    }

    private fun riskReasons(target: Uri): List<String> {
        val host = (target.host ?: return emptyList()).lowercase(Locale.ROOT)
        val reasons = mutableListOf<String>()
        val current = runCatching { Uri.parse(browser.url ?: "") }.getOrNull()
        if (current?.scheme == "https" && target.scheme == "http") reasons += "This navigation downgrades from HTTPS to unencrypted HTTP."
        if (host.matches(Regex("""\d{1,3}(\.\d{1,3}){3}""")) || host.contains(":")) reasons += "The destination uses a raw IP address instead of a normal domain."
        if (host.contains("xn--")) reasons += "The domain contains punycode, which can be used in look-alike addresses."
        val tld = host.substringAfterLast('.', "")
        if (tld in setOf("zip", "mov", "click", "country", "gq", "tk", "work", "party", "top")) {
            reasons += "The destination uses a TLD often seen in suspicious redirect campaigns."
        }
        if (listOf("acscdn.com", "usrpubtrck.com", "rapidadexchange.com", "popads.net", "popcash.net", "onclickads.net").any { host == it || host.endsWith(".$it") }) {
            reasons += "The destination matches a known popunder or advertising network."
        }
        val redirectKeys = setOf("url", "target", "redirect", "r", "next", "dest", "destination", "continue", "return")
        if (target.queryParameterNames.any { it.lowercase(Locale.ROOT) in redirectKeys }) reasons += "The URL contains a redirect parameter."
        val score = reasons.fold(0) { total, reason ->
            total + when {
                reason.startsWith("This navigation") -> 60
                reason.startsWith("The destination matches") -> 60
                reason.startsWith("The domain contains") -> 30
                reason.startsWith("The destination uses a raw") -> 40
                reason.startsWith("The destination uses a TLD") -> 20
                else -> 10
            }
        }
        return if (score >= 50) reasons else emptyList()
    }

    private fun showRiskWarning(target: Uri, reasons: List<String>) {
        AlertDialog.Builder(this)
            .setTitle("Potentially risky destination")
            .setMessage("SmoothMotion noticed:\n\n• " + reasons.joinToString("\n• ") + "\n\nDestination:\n$target\n\nOnly continue if you trust this site.")
            .setNegativeButton("Go back", null)
            .setPositiveButton("Continue") { _, _ -> browser.loadUrl(target.toString()) }
            .show()
    }

    private fun showSettings() {
        val scroll = ScrollView(this)
        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(8), dp(18), dp(8))
        }
        val options = listOf(
            Triple("Ad and tracker blocking", "adBlock", true),
            Triple("Redirect protection", "redirectGuard", true),
            Triple("ClickFix / fake verification protection", "scamProtection", true),
            Triple("Video visual enhancement", "mediaEnhancement", false),
            Triple("Performance Boost", "performanceBoost", false),
            Triple("Performance monitoring", "performanceMonitor", true)
        )
        val checks = mutableMapOf<String, CheckBox>()
        options.forEach { (label, key, defaultValue) ->
            val check = CheckBox(this).apply {
                text = label
                textSize = 15f
                isChecked = prefs.getBoolean(key, defaultValue)
            }
            checks[key] = check
            panel.addView(check)
        }
        panel.addView(button("Manage allowed sites") { showAllowedSites() })
        val note = TextView(this).apply {
            text = "Performance Boost disables SmoothMotion's own page enhancements and monitoring. It cannot increase your phone's hardware performance."
            textSize = 12f
            setTextColor(Color.DKGRAY)
            setPadding(0, dp(8), 0, dp(8))
        }
        panel.addView(note)
        scroll.addView(panel)
        AlertDialog.Builder(this)
            .setTitle("SmoothMotion settings")
            .setView(scroll)
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Save") { _, _ ->
                checks.forEach { (key, check) -> prefs.edit().putBoolean(key, check.isChecked).apply() }
                injectPageTools()
                Toast.makeText(this, "Settings saved", Toast.LENGTH_SHORT).show()
            }
            .show()
    }

    private fun injectPageTools() {
        val media = prefs.getBoolean("mediaEnhancement", false) && !prefs.getBoolean("performanceBoost", false)
        val boost = prefs.getBoolean("performanceBoost", false)
        val monitor = prefs.getBoolean("performanceMonitor", true) && !boost
        val scam = prefs.getBoolean("scamProtection", true)
        val script = """
            (function() {
              const cfg = {media:$media, boost:$boost, monitor:$monitor, scam:$scam};
              if (window.__smoothMotionNativeTimer) cancelAnimationFrame(window.__smoothMotionNativeTimer);
              const applyMedia = () => {
                document.querySelectorAll('video').forEach(v => {
                  v.style.filter = cfg.media ? 'contrast(1.05) saturate(1.04)' : '';
                });
              };
              applyMedia();
              if (!window.__smoothMotionNativeObserver) {
                window.__smoothMotionNativeObserver = new MutationObserver(applyMedia);
                window.__smoothMotionNativeObserver.observe(document.documentElement, {childList:true,subtree:true});
              }
              if (cfg.scam) {
                const fakeVerification = () => {
                  const t = (document.body && document.body.innerText || '').slice(0, 30000);
                  return /(verify you are human|human verification|complete captcha|security verification|confirm you are not a robot)/i.test(t)
                    && /(windows\s*\+\s*r|win\s*\+\s*r|powershell|cmd\.exe|terminal)/i.test(t);
                };
                const dangerous = /(powershell|cmd\.exe|mshta|rundll32|wscript|cscript|certutil|bitsadmin)/i;
                document.addEventListener('copy', e => {
                  const selected = String(window.getSelection() || '');
                  if (fakeVerification() && dangerous.test(selected)) {
                    e.preventDefault();
                    alert('SmoothMotion blocked copying a suspicious command from a fake verification page.');
                  }
                }, true);
                try {
                  const clip = navigator.clipboard;
                  if (clip && clip.writeText) {
                    const original = clip.writeText.bind(clip);
                    clip.writeText = value => {
                      if (fakeVerification() && dangerous.test(String(value))) return Promise.reject(new Error('Blocked by SmoothMotion scam protection'));
                      return original(value);
                    };
                  }
                } catch (_) {}
              }
              if (cfg.monitor) {
                let frames = 0, start = 0, last = 0, intervals = [];
                const tick = now => {
                  frames++;
                  if (last && now - last < 250) intervals.push(now - last);
                  last = now;
                  if (!start) start = now;
                  if (now - start >= 1000) {
                    const fps = Math.round(frames * 1000 / (now - start));
                    const frame = intervals.length ? intervals.reduce((a,b)=>a+b,0)/intervals.length : 0;
                    if (window.SmoothMotionNative) window.SmoothMotionNative.report(fps, Math.round(frame*10)/10, document.querySelectorAll('canvas').length);
                    frames = 0; start = now; intervals = [];
                  }
                  window.__smoothMotionNativeTimer = requestAnimationFrame(tick);
                };
                window.__smoothMotionNativeTimer = requestAnimationFrame(tick);
              }
            })();
        """.trimIndent()
        browser.evaluateJavascript(script, null)
    }

    private fun button(label: String, action: () -> Unit): Button =
        Button(this).apply {
            text = label
            textSize = 12f
            setOnClickListener { action() }
        }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onSaveInstanceState(outState: Bundle) {
        browser.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    @Deprecated("Deprecated in Android 13; kept for compatibility with older devices")
    override fun onBackPressed() {
        if (browser.canGoBack()) browser.goBack() else super.onBackPressed()
    }

    private class PageBridge(private val callback: (Int, Double, Int) -> Unit) {
        @JavascriptInterface
        fun report(fps: Double, frameTime: Double, canvasCount: Int) {
            callback(fps.toInt(), frameTime, canvasCount)
        }
    }
}
