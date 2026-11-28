/**
 * 微信公众号文章广告精准清空脚本 (mp.weixin.qq.com/mp/getappmsgad)
 * 仅清除广告字段（advertisement_info / advertisement_num / appid），
 * 完整保留文章正文、留言、在看、点赞与阅读数。
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
  var raw = rsp.body;
  if (!raw || typeof raw !== "string") {
    $done({});
    return;
  }

  var obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    $done({});
    return;
  }

  if (!obj || typeof obj !== "object") {
    $done({});
    return;
  }

  obj.advertisement_num = 0;
  obj.advertisement_info = [];
  if (obj.appid) obj.appid = "";
  if (obj.cps_ad_info) obj.cps_ad_info = {};
  if (obj.banner_ad_info) obj.banner_ad_info = {};

  $done({ body: JSON.stringify(obj) });
})();
