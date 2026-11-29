/**
 * 酷安 App 去开屏、信息流赞助卡与评论区商品广告脚本 (Shadowrocket 纯 JSC 原生版)
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = String(req.url || "");
  var body = typeof $response !== "undefined" ? $response.body : "";
  if (!body || typeof body !== "string") { $done({}); return; }

  try {
    var obj = JSON.parse(body);
    if (!obj || typeof obj !== "object") { $done({}); return; }

    if (url.indexOf("/feed/detail") !== -1 && obj.data && typeof obj.data === "object") {
      if (Array.isArray(obj.data.hotReplyRows)) {
        obj.data.hotReplyRows = obj.data.hotReplyRows.filter(function (it) { return it && it.id; });
      }
      if (Array.isArray(obj.data.topReplyRows)) {
        obj.data.topReplyRows = obj.data.topReplyRows.filter(function (it) { return it && it.id; });
      }
      var clearKeys = ["detailSponsorCard", "include_goods", "include_goods_ids"];
      for (var i = 0; i < clearKeys.length; i++) {
        if (obj.data[clearKeys[i]]) obj.data[clearKeys[i]] = [];
      }
    } else if (url.indexOf("/feed/replyList") !== -1 && Array.isArray(obj.data)) {
      obj.data = obj.data.filter(function (it) { return it && it.id; });
    } else if (url.indexOf("/main/dataList") !== -1 && Array.isArray(obj.data)) {
      obj.data = obj.data.filter(function (it) {
        return !(it && (it.entityTemplate === "sponsorCard" || it.title === "精选配件"));
      });
    } else if (url.indexOf("/main/indexV8") !== -1 && Array.isArray(obj.data)) {
      var dropIds = { 8639: 1, 29349: 1, 33006: 1, 32557: 1 };
      obj.data = obj.data.filter(function (it) {
        if (!it) return false;
        if (it.entityTemplate === "sponsorCard" || dropIds[it.entityId]) return false;
        var t = String(it.title || "");
        if (t.indexOf("值得买") !== -1 || t.indexOf("红包") !== -1) return false;
        return true;
      });
    } else if (url.indexOf("/main/init") !== -1 && Array.isArray(obj.data)) {
      var initDrops = { 944: 1, 945: 1, 6390: 1 };
      var out = [];
      for (var j = 0; j < obj.data.length; j++) {
        var item = obj.data[j];
        if (!item || initDrops[item.entityId]) continue;
        if (item.entityId === 20131 && Array.isArray(item.entities)) {
          item.entities = item.entities.filter(function (e) { return !(e && e.title === "酷品"); });
        }
        out.push(item);
      }
      obj.data = out;
    } else if (url.indexOf("/page/dataList") !== -1 && Array.isArray(obj.data)) {
      obj.data = obj.data.filter(function (it) {
        return !(it && (it.title === "酷安热搜" || it.entityTemplate === "imageScaleCard" || it.entityTemplate === "sponsorCard"));
      });
    }

    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
})();
