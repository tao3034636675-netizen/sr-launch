/**
 * 网页护眼暗黑/解锁复制 HTML 明文请求脚本 (Shadowrocket 纯 JSC 原生版)
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  if (String(req.method || "GET").toUpperCase() !== "GET") { $done({}); return; }
  var src = req.headers || {};
  var accept = "";
  for (var k in src) {
    if (k.toLowerCase() === "accept") { accept = String(src[k] || ""); break; }
  }
  if (accept && accept.toLowerCase().indexOf("text/html") === -1 && accept.indexOf("*/*") === -1) {
    $done({}); return;
  }
  var headers = {};
  for (var h in src) {
    if (h.toLowerCase() === "accept-encoding") continue;
    headers[h] = src[h];
  }
  headers["Accept-Encoding"] = "identity";
  $done({ headers: headers });
})();
