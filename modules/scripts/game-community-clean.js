/**
 * 游戏社区信息流去广告脚本（小黑盒 · Shadowrocket 纯 JSC 原生版）
 */
(function () {
  var body = typeof $response !== "undefined" ? $response.body : "";
  if (!body || typeof body !== "string") { $done({}); return; }
  try {
    var obj = JSON.parse(body);
    if (obj && obj.result && Array.isArray(obj.result.links)) {
      obj.result.links = obj.result.links.filter(function (link) {
        return !(link && (link.content_type === 27 || link.ad_pm || link.ad_cm || link.idea_id));
      });
    }
    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
})();
