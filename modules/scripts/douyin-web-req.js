/**
 * 抖音网页/分享页 HTML 明文请求脚本 (Shadowrocket 纯 JSC 原生版)
 * 仅对 HTML 主文档请求 Accept-Encoding: identity，
 * 视频流、图片、JS、CSS 100% 跳过脚本引擎零延迟直通，绝不碰抖音 App 原生接口！
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var method = String(req.method || "GET").toUpperCase();
  if (method !== "GET") {
    $done({});
    return;
  }

  var srcHeaders = req.headers || {};
  var accept = "";
  for (var k in srcHeaders) {
    if (k.toLowerCase() === "accept") {
      accept = String(srcHeaders[k] || "");
      break;
    }
  }
  if (accept && accept.toLowerCase().indexOf("text/html") === -1 && accept.indexOf("*/*") === -1) {
    $done({});
    return;
  }

  var headers = {};
  for (var h in srcHeaders) {
    if (h.toLowerCase() === "accept-encoding") continue;
    headers[h] = srcHeaders[h];
  }
  headers["Accept-Encoding"] = "identity";
  $done({ headers: headers });
})();
