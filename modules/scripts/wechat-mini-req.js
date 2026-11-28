/**
 * 微信小程序请求层广告拦截脚本 (Shadowrocket 纯 JSC 原生版)
 * 负责拦截请求体中包含特定广告 action 的网关接口（如韵达快递小程序），
 * 使用 Shadowrocket 标准 $done({ response: { status, headers, body } }) 语法。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = req.url || "";
  var raw = req.body;

  if (!raw || typeof raw !== "string") {
    $done({});
    return;
  }

  // 韵达快递小程序网关广告拦截
  if (url.indexOf("mbpxapi.yundasys.com") !== -1) {
    try {
      var obj = JSON.parse(raw);
      var action = obj && obj.action;
      if (
        action === "ydmbintegral.ydintegral.integral.event.sign" ||
        action === "ydmbaccount.ydaccount.queryAdinfosByGateway" ||
        action === "ydmbcommon.ydcommon.ad.guide.config" ||
        action === "ydmbcard.ydcard.activity.queryPopularize"
      ) {
        $done({
          response: {
            status: 200,
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: "{}"
          }
        });
        return;
      }
    } catch (e) {}
  }

  $done({});
})();
