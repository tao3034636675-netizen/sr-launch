/**
 * 菜鸟裹裹 App 深度去广告净化脚本 (Shadowrocket 纯 JSC 原生版)
 * 仅处理 cn-acs.m.cainiao.com/gw/ 广告与展示接口，绝不触碰查件、取件码、寄件下单与支付。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = String(req.url || "");
  var body = typeof $response !== "undefined" ? $response.body : "";
  if (!body || typeof body !== "string") { $done({}); return; }

  try {
    var obj = JSON.parse(body);
    if (!obj || typeof obj !== "object") { $done({}); return; }

    if (url.indexOf("/mtop.cainiao.guoguo.nbnetflow.ads.mshow") !== -1) {
      if (obj.data && typeof obj.data === "object") {
        var dropSlots = [
          "10", "498", "328", "366", "369", "615", "616", "727", "793", "954",
          "1275", "1308", "1316", "1332", "1340", "1391", "1410", "1428",
          "1524", "1525", "1638", "1910"
        ];
        for (var i = 0; i < dropSlots.length; i++) {
          if (dropSlots[i] in obj.data) delete obj.data[dropSlots[i]];
        }
      }
    } else if (url.indexOf("/mtop.cainiao.guoguo.nbnetflow.ads.show") !== -1) {
      if (obj.data && Array.isArray(obj.data.result)) {
        var dropGroups = { common_header_banner: 1, entertainment: 1, interests: 1, kuaishou_banner: 1 };
        var dropIds = { "29338": 1, "29339": 1, "32103": 1, "33927": 1, "36649": 1 };
        obj.data.result = obj.data.result.filter(function (it) {
          if (!it) return false;
          var mc = it.materialContentMapper || {};
          if (mc.adItemDetail) return false;
          if (mc.bgImg && mc.advRecGmtModifiedTime) return false;
          if (mc.group_id && dropGroups[mc.group_id]) return false;
          if (it.id && dropIds[String(it.id)]) return false;
          if (mc.show_tips_content) mc.show_tips_content = "";
          return true;
        });
      }
    } else if (url.indexOf("/mtop.cainiao.nbpresentation.pickup.empty.page.get") !== -1) {
      var middle = obj.data && obj.data.result && obj.data.result.content && obj.data.result.content.middle;
      if (Array.isArray(middle)) {
        var dropTpls = {
          guoguo_pickup_empty_page_relation_add: 1,
          guoguo_pickup_helper_feedback: 1,
          guoguo_pickup_helper_tip_view: 1
        };
        obj.data.result.content.middle = middle.filter(function (it) {
          return !(it && it.template && dropTpls[it.template.name]);
        });
      }
    } else if (url.indexOf("/mtop.cainiao.nbpresentation.protocol.homepage.get") !== -1) {
      var list = obj.data && obj.data.result && obj.data.result.dataList;
      if (Array.isArray(list)) {
        var dropIcons = {
          "618cjhb": 1, bgxq: 1, cncy: 1, cngy: 1, cngreen: 1, cnhs: 1,
          dtxb: 1, gjjf: 1, jkymd: 1, ljjq: 1, ttlhb: 1, xybg: 1
        };
        var out = [];
        for (var j = 0; j < list.length; j++) {
          var item = list[j];
          if (!item) continue;
          var tp = String(item.type || "");
          if (tp.indexOf("banner_area") !== -1 || tp.indexOf("promotion") !== -1) continue;
          if (tp.indexOf("kingkong") !== -1 && item.bizData && Array.isArray(item.bizData.items)) {
            for (var k = 0; k < item.bizData.items.length; k++) {
              item.bizData.items[k].rightIcon = null;
              item.bizData.items[k].bubbleText = null;
            }
          } else if (tp.indexOf("icons_scroll") !== -1 && item.bizData && Array.isArray(item.bizData.items)) {
            item.bizData.items = item.bizData.items.filter(function (ic) {
              if (!ic || (ic.key && dropIcons[ic.key])) return false;
              ic.rightIcon = null;
              ic.bubbleText = null;
              return true;
            });
          }
          out.push(item);
        }
        obj.data.result.dataList = out;
      }
    } else if (url.indexOf("/mtop.nbfriend.message.conversation.list") !== -1) {
      if (obj.data && Array.isArray(obj.data.data)) {
        obj.data.data = obj.data.data.filter(function (it) {
          return it && it.conversationId && String(it.conversationId).indexOf("logistic_message") !== -1;
        });
      }
    } else if (url.indexOf("/mtop.cainiao.app.mine.main") !== -1) {
      if (obj.data && typeof obj.data === "object") {
        var mineDrops = ["activity", "asset", "banner", "content"];
        for (var m = 0; m < mineDrops.length; m++) {
          if (mineDrops[m] in obj.data) delete obj.data[mineDrops[m]];
        }
      }
    }

    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
})();
