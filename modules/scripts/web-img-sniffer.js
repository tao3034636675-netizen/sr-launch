/**
 * 网页全页高清原图嗅探器脚本 (Shadowrocket 纯 JSC 原生版)
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
  var headers = rsp.headers || {};
  var body = rsp.body;
  if (!body || typeof body !== "string" || body.length < 100) { $done({}); return; }
  var ct = "";
  for (var k in headers) { if (k.toLowerCase() === "content-type") { ct = String(headers[k] || ""); break; } }
  if (ct.toLowerCase().indexOf("text/html") === -1) { $done({}); return; }

  var css = [
    "#sr-is-fab{position:fixed;right:12px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483645;border:1px solid rgba(255,255,255,0.2);border-radius:999px;padding:8px 13px;background:rgba(15,23,42,0.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font:700 12.5px/1 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.35);cursor:pointer;}",
    "#sr-is-mask{position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,0.55);display:none;align-items:flex-end;justify-content:center;}",
    "#sr-is-mask.open{display:flex;}",
    "#sr-is-box{width:100%;max-width:540px;max-height:80vh;background:#0f172a;color:#f8fafc;border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,sans-serif;padding-bottom:env(safe-area-inset-bottom,12px);}",
    ".sr-is-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 15px;border-bottom:1px solid rgba(255,255,255,0.1);font-weight:700;font-size:14.5px;}",
    ".sr-is-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;padding:12px;overflow-y:auto;-webkit-overflow-scrolling:touch;}",
    ".sr-is-card{background:rgba(255,255,255,0.06);border-radius:12px;padding:8px;}",
    ".sr-is-card img{width:100%;height:140px;object-fit:cover;border-radius:8px;display:block;margin-bottom:6px;background:#020617;}",
    ".sr-is-card a{display:block;text-align:center;background:#2563eb;color:#fff;text-decoration:none;font-size:12px;font-weight:700;padding:6px;border-radius:8px;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_IMG_SNIFF__) return;
    window.__SR_IMG_SNIFF__ = true;
    function collect() {
      var seen = {}, list = [];
      var imgs = document.querySelectorAll("img");
      for (var i = 0; i < imgs.length; i++) {
        var im = imgs[i];
        var src = im.currentSrc || im.getAttribute("data-original") || im.getAttribute("data-src") || im.src || "";
        if (!src || !/^https?:\/\//i.test(src)) continue;
        var w = im.naturalWidth || im.width || 0;
        var h = im.naturalHeight || im.height || 0;
        if (w < 180 && h < 180) continue;
        var key = src.split("?")[0];
        if (seen[key]) continue;
        seen[key] = 1;
        list.push({ src: src, dim: (w && h) ? (w + "×" + h) : "原图" });
      }
      return list;
    }
    function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
    function boot() {
      if (!document.body || document.getElementById("sr-is-fab")) return;
      var fab = document.createElement("button");
      fab.id = "sr-is-fab"; fab.type = "button"; fab.textContent = "🖼️ 原图嗅探";
      var mask = document.createElement("div");
      mask.id = "sr-is-mask";
      mask.innerHTML = '<div id="sr-is-box"><div class="sr-is-hd"><span>🖼️ 页面高清原图提取</span><button type="button" id="sr-is-x" style="border:0;background:rgba(255,255,255,0.14);color:#fff;border-radius:999px;width:28px;height:28px;cursor:pointer;">×</button></div><div class="sr-is-grid" id="sr-is-grid"></div></div>';
      mask.addEventListener("click", function (e) { if (e.target === mask || e.target.id === "sr-is-x") mask.classList.remove("open"); });
      fab.addEventListener("click", function () {
        var list = collect();
        var g = document.getElementById("sr-is-grid");
        g.innerHTML = list.length
          ? list.map(function (it) {
              return '<div class="sr-is-card"><img src="' + esc(it.src) + '" /><a href="' + esc(it.src) + '" target="_blank" rel="noreferrer">打开原图 (' + esc(it.dim) + ')</a></div>';
            }).join("")
          : '<div style="grid-column:1/-1;text-align:center;color:#94a3b8;padding:24px;">未检测到大于 180px 的高清图片，请向下滑动加载后再点</div>';
        mask.classList.add("open");
      });
      document.body.appendChild(fab);
      document.body.appendChild(mask);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }).toString() + ")();";

  var inj = '<style id="sr-is-css">' + css + '</style><script id="sr-is-js">' + js + "</script>";
  body = /<\/head>/i.test(body) ? body.replace(/<\/head>/i, function (m) { return inj + m; }) : (inj + body);
  var nh = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    nh[h] = headers[h];
  }
  $done({ headers: nh, body: body });
})();
