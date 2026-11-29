/**
 * 网页解除禁止复制/存图 + 深夜护眼暗黑模式脚本 (Shadowrocket 纯 JSC 原生版)
 * 1. 自动解除 user-select: none、-webkit-touch-callout: none、oncopy/oncontextmenu/onselectstart 拦截；
 * 2. 左下角极简悬浮按钮「🌙 暗黑 / ☀️ 日间」，智能反色同时还原图片与视频原色；自动记忆当前站点开关。
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
  var headers = rsp.headers || {};
  var body = rsp.body;
  if (!body || typeof body !== "string" || body.length < 100) { $done({}); return; }

  var ct = "";
  for (var k in headers) {
    if (k.toLowerCase() === "content-type") { ct = String(headers[k] || ""); break; }
  }
  if (ct.toLowerCase().indexOf("text/html") === -1) { $done({}); return; }

  var css = [
    /* 1. 强行解除禁止选中复制与禁止长按存图 */
    "*{user-select:text!important;-webkit-user-select:text!important;-webkit-touch-callout:default!important;}",
    /* 2. 智能护眼暗黑模式（媒体元素双重反转还原自然色彩） */
    "html.__sr-dark{filter:invert(0.92) hue-rotate(180deg)!important;background:#111!important;}",
    "html.__sr-dark img,html.__sr-dark video,html.__sr-dark picture,html.__sr-dark canvas,html.__sr-dark svg,html.__sr-dark iframe,html.__sr-dark #sr-dark-btn{filter:invert(1) hue-rotate(180deg)!important;}",
    /* 3. 左下角极简开关胶囊 */
    "#sr-dark-btn{position:fixed;left:12px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483644;padding:7px 11px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);background:rgba(15,23,42,0.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#f8fafc;font:600 12px/1 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,0.32);cursor:pointer;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_DARK_COPY__) return;
    window.__SR_DARK_COPY__ = true;

    // 1. 捕获阶段拦截网页注册的 copy/selectstart/contextmenu/cut 阻断事件
    var evs = ["copy", "cut", "selectstart", "contextmenu", "dragstart"];
    for (var i = 0; i < evs.length; i++) {
      document.addEventListener(evs[i], function (e) {
        e.stopPropagation();
      }, true);
    }
    function clearHandlers() {
      try {
        document.oncopy = null;
        document.onselectstart = null;
        document.oncontextmenu = null;
        if (document.body) {
          document.body.oncopy = null;
          document.body.onselectstart = null;
          document.body.oncontextmenu = null;
        }
      } catch (e) {}
    }

    var key = "__sr_dark_" + location.hostname;
    function applyDark(on) {
      if (on) document.documentElement.classList.add("__sr-dark");
      else document.documentElement.classList.remove("__sr-dark");
      var btn = document.getElementById("sr-dark-btn");
      if (btn) btn.textContent = on ? "☀️ 日间" : "🌙 护眼";
      try { localStorage.setItem(key, on ? "1" : "0"); } catch (e) {}
    }

    function boot() {
      clearHandlers();
      var saved = false;
      try { saved = localStorage.getItem(key) === "1"; } catch (e) {}
      if (saved) applyDark(true);
      if (!document.body || document.getElementById("sr-dark-btn")) return;
      var btn = document.createElement("button");
      btn.id = "sr-dark-btn";
      btn.type = "button";
      btn.textContent = saved ? "☀️ 日间" : "🌙 护眼";
      btn.addEventListener("click", function () {
        applyDark(!document.documentElement.classList.contains("__sr-dark"));
      });
      document.body.appendChild(btn);
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
    setTimeout(clearHandlers, 1200);
  }).toString() + ")();";

  var injected = '<style id="sr-dark-copy-css">' + css + "</style><script id=\"sr-dark-copy-js\">" + js + "</script>";
  if (/<\/head>/i.test(body)) {
    body = body.replace(/<\/head>/i, function (m) { return injected + m; });
  } else {
    body = injected + body;
  }

  var newHeaders = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    newHeaders[h] = headers[h];
  }
  $done({ headers: newHeaders, body: body });
})();
