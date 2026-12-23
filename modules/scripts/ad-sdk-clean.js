/**
 * 国产三大广告联盟（穿山甲全集群 / 优量汇 / 快手联盟）无填充秒跳脚本 v2.1
 * - 支持 api-access(-hl/-lq/-lf).pangolin-sdk-toutiao.com 与 is(-hl/-lq/-lf).snssdk.com 全集群
 * - 兼容穿山甲 cypher 加密响应 (body.message) 与 v6 明文响应 (body.creatives / status_code=20000)
 * - 返回各广告 SDK 官方「无广告填充」状态码，让宿主 App 0ms 直接跳过开屏与集间插播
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

  // 1. 穿山甲 (Pangolin 全集群) - 官方无填充错误码 20001
  if (
    /\/api\/ad\/union\/sdk\/get_ads/i.test(url) &&
    (method === "POST" || method === "GET")
  ) {
    if (body.message || body.creatives || body.status_code === 20000) {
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
    /open\.e\.kuaishou\.(?:com|cn)\/rest\/e\/v3\/open\/univ/i.test(url) &&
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
