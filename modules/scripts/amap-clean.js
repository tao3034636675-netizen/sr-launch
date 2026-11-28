/**
 * 高德地图极简导航净化脚本（100% 透明可读，零混淆加密）
 * 仅清理开屏、营销浮窗、广告卡片、搜索热词与红点角标，完整保留地图/搜索/导航/路况/打车/收藏。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var rsp = typeof $response !== "undefined" ? $response : {};
  var url = req.url || "";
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

  // 1. 开屏广告响应：强制设为已过期/清空创意
  if (url.indexOf("/valueadded/alimama/splash_screen") !== -1) {
    if (obj.data && Array.isArray(obj.data.ad)) {
      for (var i = 0; i < obj.data.ad.length; i++) {
        var item = obj.data.ad[i];
        if (item && item.set) item.set.setting = { display_time: 0 };
        if (item && Array.isArray(item.creative)) {
          for (var c = 0; c < item.creative.length; c++) {
            item.creative[c].start_time = 3818332800;
            item.creative[c].end_time = 3818419199;
          }
        }
      }
    }
  }

  // 2. 首页卡片净化（仅保留导航/搜索/常去地点核心卡片，移除推广/金融/活动卡）
  else if (url.indexOf("/faas/amap-navigation/main-page") !== -1) {
    if (obj.data && Array.isArray(obj.data.cardList)) {
      obj.data.cardList = obj.data.cardList.filter(function (card) {
        if (!card) return false;
        var dt = String(card.dataType || "");
        var ck = String(card.dataKey || "");
        if (/LoginCard|FrequentLocation|RecentSearch|Commute|HomeCompany/i.test(dt + " " + ck)) {
          return true;
        }
        return false;
      });
    }
  }

  // 3. 首页右中/悬浮推广与红点配置 (aocs/updatable)
  else if (url.indexOf("/shield/frogserver/aocs/updatable") !== -1) {
    if (obj.data) {
      var dropKeys = [
        "operation_layer",
        "home_business_position_config",
        "his_input_tip",
        "bottom_navigation_bar_bubble",
        "car_login_flag",
        "map_weather_switch",
        "splash_ad",
        "new_operation_activity"
      ];
      for (var k = 0; k < dropKeys.length; k++) {
        if (obj.data[dropKeys[k]]) {
          obj.data[dropKeys[k]] = { status: 1, version: "", value: "" };
        }
      }
    }
  }

  // 4. 搜索框热词 & 附近推广
  else if (url.indexOf("/shield/search/new_hotword") !== -1) {
    if (obj.data) {
      if (obj.data.header_hotword) obj.data.header_hotword = [];
      if (obj.data.hotwordWithIcon) obj.data.hotwordWithIcon = [];
    }
  } else if (url.indexOf("/shield/search/nearbyrec_smart") !== -1) {
    if (obj.data && Array.isArray(obj.data.modules)) {
      var keepMods = ["head", "search_hot_words", "feed_rec"];
      obj.data.modules = obj.data.modules.filter(function (m) {
        return m && keepMods.indexOf(m) !== -1;
      });
    }
  }

  // 5. 首页顶部拉取通知推广 & 底部 Tab 角标红点
  else if (url.indexOf("/msgbox/pull") !== -1) {
    if (obj.msgs) obj.msgs = [];
    if (obj.pull3 && obj.pull3.msgs) obj.pull3.msgs = [];
  } else if (url.indexOf("/message/notice/list") !== -1) {
    if (obj.data && Array.isArray(obj.data.noticeList)) {
      obj.data.noticeList = [];
    }
  }

  // 6. 打车页面营销横幅与推广资源（保留打车核心下单）
  else if (url.indexOf("/promotion-web/resource") !== -1) {
    if (obj.data) {
      var promoFields = ["alpha", "banner", "bravo", "bubble", "charlie", "icon", "other", "popup", "push", "tips"];
      for (var p = 0; p < promoFields.length; p++) {
        if (obj.data[promoFields[p]]) obj.data[promoFields[p]] = [];
      }
    }
  }

  // 7. 「我的」页面去除金融/活动/推广卡片，保留个人账户与常用工具
  else if (url.indexOf("/shield/dsp/profile/index/nodefaas") !== -1) {
    if (obj.data && Array.isArray(obj.data.cardList)) {
      obj.data.cardList = obj.data.cardList.filter(function (card) {
        if (!card) return false;
        var dt = String(card.dataType || "");
        return !/Activity|Banner|Ad|Finance|Loan|Credit|Insurance|Shop|Coupon|Marketing|Pop/i.test(dt);
      });
    }
    if (obj.data && obj.data.tipData) delete obj.data.tipData;
  }

  $done({ body: JSON.stringify(obj) });
})();
