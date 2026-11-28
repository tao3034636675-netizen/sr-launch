/**
 * 禁漫天堂网页版请求头净化脚本 v5
 * 在纯 JS 层将 HTML 页面请求的 Accept-Encoding 改为 identity（明文传输），
 * 彻底绕开 Cloudflare zstd / br 压缩导致 Shadowrocket 读不到 HTML 正文的问题，
 * 同时清除 If-None-Match / If-Modified-Since 防止返回 304 跳过注入。
 * 静态资源 (.js/.css/图片/字体/视频) 0.01ms 直接放行，绝不拖慢加载速度！
 */
(function () {
  var req = $request || {};
  var url = req.url || '';
  if (/\.(js|css|jpg|jpeg|png|webp|gif|svg|woff|woff2|ttf|otf|ico|json|mp4|m3u8|ts)(\?|$)/i.test(url) ||
      /\/(cdn-cgi|media\/photos|media\/albums)\//i.test(url)) {
    $done({});
    return;
  }
  var headers = {};
  var orig = req.headers || {};
  for (var k in orig) {
    var lk = k.toLowerCase();
    if (lk === 'accept-encoding' || lk === 'if-none-match' || lk === 'if-modified-since') continue;
    headers[k] = orig[k];
  }
  headers['Accept-Encoding'] = 'identity';
  console.log('[JM-NoAds v5 REQ] identity -> ' + url);
  $done({ headers: headers });
})();
