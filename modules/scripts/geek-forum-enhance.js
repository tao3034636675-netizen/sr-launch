/**
 * 极客论坛手机端增强脚本（V2EX / NodeSeek / Linux.do · Shadowrocket 纯 JSC 原生版）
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
    ".sidebar_compliance,.wwads-cn,.wwads-horizontal,.adsbygoogle,[class*='promo-banner'],.pro-ad{display:none!important;}",
    "#sr-top-btn{position:fixed;right:14px;bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:2147483644;width:40px;height:40px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);background:rgba(15,23,42,0.82);color:#fff;font-size:16px;font-weight:700;display:none;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,0.3);cursor:pointer;}",
    "#sr-top-btn.show{display:flex;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_GEEK_FORUM__) return;
    window.__SR_GEEK_FORUM__ = true;
    function boot() {
      if (!document.body || document.getElementById("sr-top-btn")) return;
      var b = document.createElement("button");
      b.id = "sr-top-btn"; b.type = "button"; b.textContent = "↑";
      b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
      document.body.appendChild(b);
      window.addEventListener("scroll", function () {
        b.classList.toggle("show", (window.scrollY || document.documentElement.scrollTop || 0) > 360);
      }, { passive: true });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }).toString() + ")();";

  var inj = '<style id="sr-gf-css">' + css + '</style><script id="sr-gf-js">' + js + "</script>";
  body = /<\/head>/i.test(body) ? body.replace(/<\/head>/i, function (m) { return inj + m; }) : (inj + body);
  var nh = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    nh[h] = headers[h];
  }
  $done({ headers: nh, body: body });
})();
