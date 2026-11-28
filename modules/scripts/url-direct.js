/**
 * 外链中转页 0ms 302 秒跳脚本 (http-request)
 * 支持：掘金 / CSDN / 知乎外链 / 简书 / 开源中国 / 少数派 / QQ 邮箱安全提示页
 * 安全校验：仅允许跳转至合法 http(s):// 且非自身中转域名的目标，杜绝 XSS 与死循环。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = req.url || "";
  var qIdx = url.indexOf("?");
  if (qIdx === -1) {
    $done({});
    return;
  }

  var hostMatch = url.match(/^https?:\/\/([^\/?#]+)/i);
  var curHost = hostMatch ? hostMatch[1].toLowerCase() : "";
  var query = url.slice(qIdx + 1).split("#")[0];
  var pairs = query.split("&");
  var params = {};
  for (var i = 0; i < pairs.length; i++) {
    var kv = pairs[i].split("=");
    if (kv[0]) {
      params[kv[0].toLowerCase()] = kv.slice(1).join("=");
    }
  }

  var rawTarget = params.target || params.url || params.pfurl || "";
  if (!rawTarget) {
    $done({});
    return;
  }

  var decoded = rawTarget;
  try {
    decoded = decodeURIComponent(rawTarget);
    // 处理少数双重编码链接
    if (/^https?%3A%2F%2F/i.test(decoded)) {
      decoded = decodeURIComponent(decoded);
    }
  } catch (e) {
    $done({});
    return;
  }

  decoded = decoded.trim();
  if (!/^https?:\/\/[^\/\s]+/i.test(decoded)) {
    $done({});
    return;
  }

  var targetHostMatch = decoded.match(/^https?:\/\/([^\/?#]+)/i);
  var targetHost = targetHostMatch ? targetHostMatch[1].toLowerCase() : "";
  if (!targetHost || targetHost === curHost) {
    $done({});
    return;
  }

  $done({
    response: {
      status: 302,
      headers: {
        Location: decoded,
        "Cache-Control": "no-store"
      }
    }
  });
})();
