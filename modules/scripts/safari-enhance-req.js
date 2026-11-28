/**
 * Safari 网页增强请求头处理脚本（仅限 HTML 文档请求 identity 明文）
 * 静态资源、API、媒体文件 0.01ms 立即放行，绝不拖慢网页加载。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = req.url || "";
  var method = (req.method || "GET").toUpperCase();
  if (
    method !== "GET" ||
    /\.(js|css|jpg|jpeg|png|webp|gif|svg|woff|woff2|ttf|otf|ico|json|mp4|m3u8|ts|xml)(\?|$)/i.test(url) ||
    /\/(api|cdn-cgi|static|assets)\//i.test(url)
  ) {
    $done({});
    return;
  }

  var orig = req.headers || {};
  var accept = "";
  for (var a in orig) {
    if (a.toLowerCase() === "accept") {
      accept = String(orig[a] || "");
      break;
    }
  }
  if (accept && accept.indexOf("text/html") === -1 && accept.indexOf("*/*") === -1) {
    $done({});
    return;
  }

  var headers = {};
  for (var k in orig) {
    var lk = k.toLowerCase();
    if (lk === "accept-encoding" || lk === "if-none-match" || lk === "if-modified-since") continue;
    headers[k] = orig[k];
  }
  headers["Accept-Encoding"] = "identity";
  $done({ headers: headers });
})();
