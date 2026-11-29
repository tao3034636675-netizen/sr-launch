/**
 * 网页专注阅读模式 + 自动去侧边栏脚本 (Shadowrocket 纯 JSC 原生版)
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
    ".open-app,.download-app,.app-download,.bottom-download,[class*='openApp'],[class*='OpenApp'],[class*='downloadBar']{display:none!important;}",
    "#sr-rd-btn{position:fixed;right:12px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483644;border:1px solid rgba(255,255,255,0.2);border-radius:999px;padding:8px 13px;background:rgba(15,23,42,0.88);color:#fff;font:700 12.5px/1 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.35);cursor:pointer;}",
    "#sr-rd-overlay{position:fixed;inset:0;z-index:2147483646;background:#f7f2e8;color:#2c251d;overflow-y:auto;-webkit-overflow-scrolling:touch;display:none;padding:calc(20px + env(safe-area-inset-top,0px)) 18px 60px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',serif;}",
    "#sr-rd-overlay.dark{background:#121316;color:#e4e4e7;}",
    "#sr-rd-overlay.open{display:block;}",
    ".sr-rd-in{max-width:680px;margin:0 auto;font-size:17px;line-height:1.85;}",
    ".sr-rd-in h1{font-size:22px;line-height:1.4;margin:0 0 14px;}",
    ".sr-rd-in img{max-width:100%;height:auto;border-radius:10px;margin:10px 0;}",
    ".sr-rd-bar{display:flex;gap:8px;justify-content:flex-end;margin-bottom:14px;}",
    ".sr-rd-bar button{border:0;border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:700;background:rgba(0,0,0,0.1);color:inherit;cursor:pointer;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_READER_MODE__) return;
    window.__SR_READER_MODE__ = true;
    function pickArticle() {
      var sels = ["article", ".article-content", ".post_body", ".content-article", "#content", ".art_content", ".news_txt", "main"];
      for (var i = 0; i < sels.length; i++) {
        var el = document.querySelector(sels[i]);
        if (el && (el.innerText || "").trim().length > 160) return el;
      }
      return document.body;
    }
    function boot() {
      if (!document.body || document.getElementById("sr-rd-btn")) return;
      var btn = document.createElement("button");
      btn.id = "sr-rd-btn"; btn.type = "button"; btn.textContent = "📖 专注阅读";
      var ov = document.createElement("div");
      ov.id = "sr-rd-overlay";
      ov.innerHTML = '<div class="sr-rd-in"><div class="sr-rd-bar"><button type="button" id="sr-rd-th">🌙 暗黑/暖纸</button><button type="button" id="sr-rd-x">退出阅读 ×</button></div><h1 id="sr-rd-h"></h1><div id="sr-rd-c"></div></div>';
      btn.addEventListener("click", function () {
        var src = pickArticle();
        document.getElementById("sr-rd-h").textContent = (document.querySelector("h1") && document.querySelector("h1").innerText.trim()) || document.title;
        var ps = src.querySelectorAll("p,h2,h3,blockquote,img");
        var out = "";
        for (var i = 0; i < ps.length; i++) {
          var n = ps[i];
          if (n.tagName === "IMG") {
            var s = n.currentSrc || n.src || "";
            if (s && /^https?:\/\//i.test(s) && (n.width || 200) >= 120) out += '<img src="' + s.replace(/"/g, "&quot;") + '"/>';
          } else {
            var t = (n.innerText || "").trim();
            if (t.length > 4) out += "<p>" + t.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</p>";
          }
        }
        document.getElementById("sr-rd-c").innerHTML = out || "<p>当前页面正文较少，可直接原页浏览。</p>";
        ov.classList.add("open");
      });
      ov.addEventListener("click", function (e) {
        if (e.target.id === "sr-rd-x") ov.classList.remove("open");
        if (e.target.id === "sr-rd-th") ov.classList.toggle("dark");
      });
      document.body.appendChild(btn);
      document.body.appendChild(ov);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }).toString() + ")();";

  var inj = '<style id="sr-rd-css">' + css + '</style><script id="sr-rd-js">' + js + "</script>";
  body = /<\/head>/i.test(body) ? body.replace(/<\/head>/i, function (m) { return inj + m; }) : (inj + body);
  var nh = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    nh[h] = headers[h];
  }
  $done({ headers: nh, body: body });
})();
