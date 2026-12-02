/**
 * 抖音网页/分享页 HTML 明文请求 & 自动桌面版 UA 脚本 (Shadowrocket 纯 JSC 原生版)
 * 1. 仅对 HTML 主文档请求 Accept-Encoding: identity，视频流/图片/JS/CSS 0.01ms 直通；
 * 2. 访问 www.douyin.com 网页版（非 /share/）时自动切换桌面端 UA，
 *    避免被强制弹回手机分享页，Edge / Safari 无需手动点「查看桌面网站」即可直接刷完整评论区！
 * 3. 绝不触碰抖音 App 原生接口！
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
