/**
 * 国产三大广告联盟（穿山甲 / 优量汇 / 快手联盟）无填充秒跳脚本
 * 改进自 app2smile/adsense.js：
 * - 修复缺失 return 与未保护 JSON.parse 导致的偶发报错
 * - 彻底移除烦人的系统弹窗通知 ($notification.post)
 * - 返回各广告 SDK 官方「无广告填充」状态码，让宿主 App 0ms 直接跳过开屏不等超时
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var rsp = typeof $response !== "undefined" ? $response : {};
  var url = req.url || "";
  var method = (req.method || "").toUpperCase();
  var raw = rsp.body;

  if (!raw || typeof raw !== "string") {
    $done({});
    return;
  }

  var body;
  try {
    body = JSON.parse(raw);
  } catch (e) {
    $done({});
    return;
  }

  if (!body || typeof body !== "object") {
    $done({});
    return;
  }

  var modified = false;

  // 1. 穿山甲 (Pangolin) - 官方无填充错误码 20001
  if (
    (url.indexOf("api-access.pangolin-sdk-toutiao.com/api/ad/union/sdk") !== -1 ||
      url.indexOf("is.snssdk.com/api/ad/union/sdk") !== -1) &&
    method === "POST"
  ) {
    if (body.message) {
      body = {
        request_id: body.request_id || "00000000-0000-4000-8000-000000000000",
        status_code: 20001,
        reason: 112,
        desc: "no ad fill"
      };
      modified = true;
    }
  }
  // 2. 腾讯优量汇 (GDT) - 官方无广告填充 ret=102006
  else if (url.indexOf("mi.gdt.qq.com/gdt_mview.fcg") !== -1 && method === "GET") {
    if ("ret" in body && body.ret === 0) {
      body.ret = 102006;
      if (body.data) body.data = {};
      modified = true;
    }
  }
  // 3. 快手联盟 - 官方无广告填充 result=40003
  else if (
    (url.indexOf("open.e.kuaishou.com/rest/e/v3/open/univ") !== -1 ||
      url.indexOf("open.e.kuaishou.cn/rest/e/v3/open/univ") !== -1) &&
    method === "POST"
  ) {
    if (body.result === 1) {
      body.result = 40003;
      if (body.impAdInfo) body.impAdInfo = "";
      modified = true;
    }
  }

  if (!modified) {
    $done({});
    return;
  }

  $done({ body: JSON.stringify(body) });
})();
