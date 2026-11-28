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

  var url = String(req.url || "");
  var isPcDouyin = /^https?:\/\/www\.douyin\.com\/(?!share\/)/i.test(url);

  var headers = {};
  for (var h in srcHeaders) {
    var lh = h.toLowerCase();
    if (lh === "accept-encoding") continue;
    if (isPcDouyin && (lh === "user-agent" || lh === "sec-ch-ua-mobile" || lh === "sec-ch-ua-platform")) {
      continue;
    }
    headers[h] = srcHeaders[h];
  }
  headers["Accept-Encoding"] = "identity";
  if (isPcDouyin) {
    headers["User-Agent"] = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15";
  }
  $done({ headers: headers });
})();
