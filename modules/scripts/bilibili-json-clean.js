/**
 * B站 (哔哩哔哩 iOS) JSON 深度去广告与界面净化脚本 (Shadowrocket 100% 纯 iOS JSC 原生版)
 * 彻底替代上游 Surge 专属的 http-response-jq 规则（小火箭不支持 jq！）：
 * 1. 开屏广告 (/x/v2/splash/*): 置空 show/event_list/preload + 锁死 min_interval/pull_interval = 1 年；
 * 2. 首页推荐流 (/x/v2/feed/index): 精准剔除 ad_info、banner_item、商业广告卡、非正文推广；
 * 3. 竖屏 Story 流 (/x/v2/feed/index/story): 清除竖屏广告、带货购物车、免流弹窗；
 * 4. 搜索广场 (/x/v2/search/square): 清除热搜推广仅保留搜索历史；
 * 5. 顶底栏与我的页 (/x/resource/show/tab, /x/v2/account/mine, /myinfo, /skin): 去会员购/红点/推广入口；
 * 6. 番剧/影视页 (/pgc/page/*, /pgc/view/v2/app/season) & 直播间 (/xlive/app-room/v1/index/getInfoByRoom): 去横幅与带货浮窗。
 */
(function () {
  try {
    var req = typeof $request !== "undefined" ? $request : {};
    var resp = typeof $response !== "undefined" ? $response : {};
    var url = String(req.url || "");
    var body = resp.body;
    if (!body || typeof body !== "string" || body.length < 2) {
      $done({});
      return;
    }
    var obj;
    try {
      obj = JSON.parse(body);
    } catch (e) {
      $done({});
      return;
    }
    if (!obj || typeof obj !== "object") {
      $done({});
      return;
    }

    if (url.indexOf("/x/v2/splash/") !== -1) {
      if (obj.data && typeof obj.data === "object") {
        var delKeys = ["account", "event_list", "preload", "show"];
        for (var d = 0; d < delKeys.length; d++) delete obj.data[delKeys[d]];
        obj.data.max_time = 0;
        obj.data.min_interval = 31536000;
        obj.data.pull_interval = 31536000;
        if (Array.isArray(obj.data.list)) {
          for (var s = 0; s < obj.data.list.length; s++) {
            var it = obj.data.list[s];
            if (it && typeof it === "object") {
              it.duration = 0;
              it.enable_pre_download = false;
              it.begin_time = 3818332800;
              it.end_time = 3818419199;
            }
          }
        }
      }
    } else if (url.indexOf("/x/v2/feed/index/story") !== -1) {
      if (obj.data && Array.isArray(obj.data.items)) {
        var outStory = [];
        for (var si = 0; si < obj.data.items.length; si++) {
          var st = obj.data.items[si];
          if (!st || st.ad_info) continue;
          var cg = String(st.card_goto || "");
          if (cg === "vertical_ad_av" || cg === "vertical_ad_live" || cg === "vertical_ad_picture" || cg === "vertical_live" || cg === "vertical_pgc") continue;
          delete st.creative_entrance;
          delete st.story_cart_icon;
          delete st.free_flow_toast;
          delete st.game_info;
          outStory.push(st);
        }
        obj.data.items = outStory;
      }
    } else if (url.indexOf("/x/v2/feed/index") !== -1) {
      if (obj.data && Array.isArray(obj.data.items)) {
        var outFeed = [];
        for (var fi = 0; fi < obj.data.items.length; fi++) {
          var item = obj.data.items[fi];
          if (!item) continue;
          if (item.ad_info || item.banner_item) continue;
          var gotoVal = String(item.card_goto || "");
          if (gotoVal !== "av" && gotoVal !== "bangumi") continue;
          var ctype = String(item.card_type || "");
          if (ctype && ctype.indexOf("ad_") !== -1) continue;
          outFeed.push(item);
        }
        obj.data.items = outFeed;
      }
      if (obj.data && obj.data.config && obj.data.config.toast) {
        obj.data.config.toast.has_toast = false;
      }
    } else if (url.indexOf("/x/v2/search/square") !== -1) {
      if (obj.data) {
        obj.data = { type: "history", title: "搜索历史", search_hotword_revision: 2 };
      }
    } else if (url.indexOf("/x/resource/show/tab/") !== -1) {
      if (obj.data) {
        if (Array.isArray(obj.data.bottom)) {
          var bKeep = ["首页", "动态", "关注", "我的"];
          obj.data.bottom = obj.data.bottom
            .filter(function (x) { return x && bKeep.indexOf(x.name) !== -1; })
            .sort(function (a, b) { return bKeep.indexOf(a.name) - bKeep.indexOf(b.name); });
        }
        if (Array.isArray(obj.data.tab)) {
          var tKeep = ["直播", "推荐", "热门", "动画", "影视"];
          obj.data.tab = obj.data.tab
            .filter(function (x) { return x && tKeep.indexOf(x.name) !== -1; })
            .sort(function (a, b) { return tKeep.indexOf(a.name) - tKeep.indexOf(b.name); });
        }
        if (Array.isArray(obj.data.top)) {
          obj.data.top = obj.data.top.filter(function (x) { return x && x.name === "消息"; });
          if (obj.data.top[0]) obj.data.top[0].pos = 1;
        }
      }
    } else if (url.indexOf("/x/resource/show/skin") !== -1) {
      if (obj.data) delete obj.data.common_equip;
    } else if (url.indexOf("/x/v2/account/mine/ipad") !== -1) {
      if (obj.data) {
        delete obj.data.ipad_upper_sections;
        if (Array.isArray(obj.data.ipad_recommend_sections)) {
          obj.data.ipad_recommend_sections = obj.data.ipad_recommend_sections.filter(function (x) { return x && (x.id === 789 || x.id === 790); });
        }
        if (Array.isArray(obj.data.ipad_more_sections)) {
          obj.data.ipad_more_sections = obj.data.ipad_more_sections.filter(function (x) { return x && (x.id === 797 || x.id === 798); });
        }
      }
    } else if (url.indexOf("/x/v2/account/mine") !== -1) {
      if (obj.data) {
        var mDel = ["answer", "live_tip", "rework_v1", "vip_section", "vip_section_v2", "modular_vip_section"];
        for (var md = 0; md < mDel.length; md++) delete obj.data[mDel[md]];
        if (Array.isArray(obj.data.sections_v2)) {
          var cleanSec = [];
          for (var ms = 0; ms < obj.data.sections_v2.length; ms++) {
            var sec = obj.data.sections_v2[ms];
            if (!sec) continue;
            delete sec.button;
            if (sec.title === "创作中心" || sec.title === "推荐服务") continue;
            if (sec.style && sec.style !== 1 && sec.style !== 2) continue;
            if (sec.title === "更多服务" && Array.isArray(sec.items)) {
              delete sec.title;
              sec.items = sec.items.filter(function (x) {
                var u = String((x && x.uri) || "");
                return u.indexOf("user_center/feedback") !== -1 || u.indexOf("user_center/setting") !== -1;
              });
            }
            cleanSec.push(sec);
          }
          obj.data.sections_v2 = cleanSec;
        }
      }
    } else if (url.indexOf("/pgc/view/v2/app/season") !== -1) {
      if (obj.data) delete obj.data.payment;
    } else if (url.indexOf("/pgc/page/") !== -1) {
      var mods = (obj.result && obj.result.modules) || (obj.data && obj.data.modules);
      if (Array.isArray(mods)) {
        for (var pi = 0; pi < mods.length; pi++) {
          var pm = mods[pi];
          if (!pm) continue;
          var style = String(pm.style || "");
          if (pm.type === "TIP" || style.indexOf("tip") === 0) {
            if (Array.isArray(pm.items)) pm.items = [];
          } else if (style.indexOf("banner") === 0 && Array.isArray(pm.items)) {
            pm.items = pm.items.filter(function (x) { return x && String(x.link || "").indexOf("play") !== -1; });
          } else if (style.indexOf("function") === 0 && Array.isArray(pm.items)) {
            pm.items = pm.items.filter(function (x) { return x && String(x.blink || "").indexOf("bilibili") === 0; });
          } else if (pm.module_id === 241 || pm.module_id === 1283 || pm.module_id === 1284 || pm.module_id === 1441) {
            if (Array.isArray(pm.items)) pm.items = [];
          }
        }
      }
    } else if (url.indexOf("/index/getInfoByRoom") !== -1) {
      if (obj.data) {
        delete obj.data.activity_banner_info;
        if (obj.data.shopping_info) obj.data.shopping_info = { is_show: 0 };
        if (obj.data.new_tab_info && Array.isArray(obj.data.new_tab_info.outer_list)) {
          obj.data.new_tab_info.outer_list = obj.data.new_tab_info.outer_list.filter(function (x) { return !x || x.biz_id !== 33; });
        }
      }
    }

    $done({ body: JSON.stringify(obj) });
  } catch (err) {
    $done({});
  }
})();
