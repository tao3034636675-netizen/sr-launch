/**
 * GitHub 手机网页镜像加速增强脚本 (Shadowrocket 纯 JSC 原生版)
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
    "#sr-gh-bar{position:fixed;right:12px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:2147483644;display:flex;gap:6px;padding:7px 10px;border-radius:999px;background:rgba(13,17,23,0.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.18);box-shadow:0 6px 20px rgba(0,0,0,0.4);font-family:-apple-system,BlinkMacSystemFont,sans-serif;}",
    "#sr-gh-bar a,#sr-gh-bar button{border:0;border-radius:999px;padding:5px 10px;font-size:12px;font-weight:700;color:#fff;text-decoration:none;cursor:pointer;background:#238636;}",
    "#sr-gh-bar button.sec{background:#1f6feb;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_GH_ACCEL__) return;
    window.__SR_GH_ACCEL__ = true;
    var MIRROR = "https://ghfast.top/";
    function boot() {
      if (!document.body || document.getElementById("sr-gh-bar")) return;
      var m = location.pathname.match(/^\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/);
      if (!m) return;
      var repo = m[1] + "/" + m[2];
      var zipUrl = MIRROR + "https://github.com/" + repo + "/archive/refs/heads/main.zip";
      var cloneCmd = "git clone " + MIRROR + "https://github.com/" + repo + ".git";

      var bar = document.createElement("div");
      bar.id = "sr-gh-bar";
      var aZip = document.createElement("a");
      aZip.href = zipUrl;
      aZip.target = "_blank";
      aZip.textContent = "⚡ 镜像 ZIP";
      var bClone = document.createElement("button");
      bClone.type = "button";
      bClone.className = "sec";
      bClone.textContent = "📋 加速 Clone";
      bClone.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cloneCmd).then(function () {
            bClone.textContent = "已复制";
            setTimeout(function () { bClone.textContent = "📋 加速 Clone"; }, 1400);
          });
        }
      });
      bar.appendChild(aZip);
      bar.appendChild(bClone);
      document.body.appendChild(bar);

      // 给 Release 附件自动追加加速按钮
      var links = document.querySelectorAll('a[href*="/releases/download/"]');
      for (var i = 0; i < links.length; i++) {
        var lnk = links[i];
        if (lnk.getAttribute("data-sr-gh")) continue;
        lnk.setAttribute("data-sr-gh", "1");
        var raw = lnk.href;
        var fast = document.createElement("a");
        fast.href = MIRROR + raw;
        fast.textContent = " ⚡加速";
        fast.style.cssText = "color:#3fb950;font-weight:700;margin-left:6px;font-size:12px;";
        lnk.parentNode && lnk.parentNode.insertBefore(fast, lnk.nextSibling);
      }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }).toString() + ")();";

  var inj = '<style id="sr-gh-css">' + css + '</style><script id="sr-gh-js">' + js + "</script>";
  body = /<\/head>/i.test(body) ? body.replace(/<\/head>/i, function (m) { return inj + m; }) : (inj + body);
  var nh = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    nh[h] = headers[h];
  }
  $done({ headers: nh, body: body });
})();
