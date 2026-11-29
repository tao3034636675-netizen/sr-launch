/**
 * 外网登录墙 / 软付费墙遮罩清理脚本 (Shadowrocket 纯 JSC 原生版)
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
    "html,body{overflow:auto!important;position:static!important;height:auto!important;}",
    "[class*='paywall'],[id*='paywall'],[class*='Paywall'],[class*='regiwall'],[id*='gateway-content'],.tp-modal,.tp-backdrop,[data-testid='paywall'],[data-test-id='full-page-signup-wall'],.signup_wall_prevent_scroll{display:none!important;}",
    ".q-box.qu-filter--blur,[style*='blur(']{filter:none!important;-webkit-filter:none!important;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_WALL_CLEAN__) return;
    window.__SR_WALL_CLEAN__ = true;
    function clean() {
      try {
        document.documentElement.style.overflow = "auto";
        if (document.body) document.body.style.overflow = "auto";
        var els = document.querySelectorAll(".tp-modal,.tp-backdrop,#gateway-content,[data-testid='paywall']");
        for (var i = 0; i < els.length; i++) els[i].remove();
      } catch (e) {}
    }
    clean();
    setTimeout(clean, 800);
    setTimeout(clean, 2200);
  }).toString() + ")();";

  var inj = '<style id="sr-wall-css">' + css + '</style><script id="sr-wall-js">' + js + "</script>";
  body = /<\/head>/i.test(body) ? body.replace(/<\/head>/i, function (m) { return inj + m; }) : (inj + body);
  var nh = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    nh[h] = headers[h];
  }
  $done({ headers: nh, body: body });
})();
