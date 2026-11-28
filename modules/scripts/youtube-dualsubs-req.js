/**
 * YouTube 双语字幕请求预处理脚本 (Shadowrocket 纯 JSC 原生版)
 * 职责：
 * 1. 仅作用于 (www|m).youtube.com/api/timedtext，绝不触碰 youtubei.googleapis.com，
 *    与 Maasea YouTube 去广告/画中画/后台播放 100% 零冲突！
 * 2. 强制 Accept-Encoding: identity，彻底避免 YouTube 返回 Brotli/Zstd 压缩体导致响应脚本解码失败。
 * 3. 当用户点选 YouTube 原生「自动翻译 -> 中文」产生 tlang=* 参数时，
 *    剥离 tlang 并打上 _srds 标记，彻底规避 YouTube 官方 tlang 接口 429/529 限流报错。
 * 4. 纯原生 ES5/JSC 实现（零 new URL / 零 TextDecoder / 零 WebView 依赖）。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = req.url || "";
  if (!url || url.indexOf("/api/timedtext") === -1) {
    $done({});
    return;
  }

  var srcHeaders = req.headers || {};
  var headers = {};
  for (var h in srcHeaders) {
    if (h.toLowerCase() === "accept-encoding") continue;
    headers[h] = srcHeaders[h];
  }
  headers["Accept-Encoding"] = "identity";

  var qIdx = url.indexOf("?");
  if (qIdx === -1) {
    $done({ headers: headers });
    return;
  }

  var base = url.slice(0, qIdx);
  var query = url.slice(qIdx + 1);
  var parts = query.split("&");
  var kept = [];
  var tlang = "";
  var hasTag = false;

  for (var i = 0; i < parts.length; i++) {
    var seg = parts[i];
    if (!seg) continue;
    var eq = seg.indexOf("=");
    var k = eq === -1 ? seg : seg.slice(0, eq);
    var v = eq === -1 ? "" : seg.slice(eq + 1);
    if (k === "tlang") {
      try {
        tlang = decodeURIComponent(v.replace(/\+/g, " "));
      } catch (e) {
        tlang = v;
      }
      continue;
    }
    if (k === "_srds") {
      hasTag = true;
    }
    kept.push(seg);
  }

  if (tlang) {
    var target = /^zh/i.test(tlang) ? "zh-CN" : tlang;
    if (!hasTag) {
      kept.push("_srds=" + encodeURIComponent(target));
    }
    $done({ url: base + "?" + kept.join("&"), headers: headers });
    return;
  }

  $done({ headers: headers });
})();
