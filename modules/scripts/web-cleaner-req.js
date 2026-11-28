/**
 * 通用看番/看剧/漫画站请求头净化脚本
 * 仅对 HTML 页面请求明文 identity，所有视频切片 (.m3u8/.ts/.mp4) 与漫画图片 0.01ms 零延迟直通。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = req.url || "";
  var method = (req.method || "GET").toUpperCase();
  if (
    method !== "GET" ||
    /\.(js|css|jpg|jpeg|png|webp|gif|svg|woff|woff2|ttf|otf|ico|json|mp4|m3u8|ts|flv|webm)(\?|$)/i.test(url) ||
    /\/cdn-cgi\//i.test(url)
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
