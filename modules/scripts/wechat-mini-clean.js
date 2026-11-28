/**
 * 微信公众号 & 微信小程序全场景净化脚本 (Shadowrocket 纯 JSC 原生版 v2)
 * 整合审计自 zirawell/R-Store (2026-11-28)、fmz200/blockAds (2026-11-25) 与 chxm1023 (2026-11-17)
 *
 * 严格遵循安全底线：
 * - 零银行 / 零保险 / 零微信支付 / 零微信聊天 MMTLS / 零 Claude 触碰
 * - 100% 纯原生 JSC 实现（零 DOMParser / 零 new URL / 零 TextDecoder），全部 JSON 操作 try/catch 保护
 *
 * 覆盖能力：
 * 1. 微信公众号文章底部/文中/商品返利广告 (mp.weixin.qq.com/mp/getappmsgad)
 * 2. 腾讯广点通/优量汇小程序广告位标准无填充 0ms 秒跳 (mi.gdt.qq.com/gdt_mview.fcg -> ret:102006)
 * 3. 企迈点单系统开屏与弹窗（霸王茶姬 / 挪瓦咖啡 / 林里柠檬茶 / 陈香贵等）
 * 4. 美团外卖小程序（底栏推广 / 首页一分购与弹窗 / 门店浮窗）
 * 5. 饿了么小程序首页场景推广卡片
 * 6. 盒马小程序首页与我的页净化
 * 7. 瑞幸咖啡开屏与兑换弹窗
 * 8. 快递100 小程序开屏与首页广告字段全清
 * 9. Manner / 茶颜悦色 / CoCo点单+ / M Stand / 全家 / 罗森 / 复游会 / 滴滴青桔 / 滴滴出行 / EMS / 小兔充充 / 掌上公交 / 贝壳 / 转转 / 汇付天下 / 问卷星 / 大润发 / 万达电影
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var rsp = typeof $response !== "undefined" ? $response : {};
  var url = req.url || "";
  var raw = rsp.body;

  if (!url || !raw || typeof raw !== "string") {
    $done({});
    return;
  }

  // 1. 腾讯广点通 / 优量汇（小程序内嵌广告位 0ms 秒跳无填充）
  if (url.indexOf("mi.gdt.qq.com/gdt_mview.fcg") !== -1) {
    $done({ body: JSON.stringify({ ret: 102006, data: {} }) });
    return;
  }

  // 2. 问卷星 HTML 去抽奖与推广（纯正则与样式注入，移除上游会导致小火箭崩溃的 DOMParser！）
  if (url.indexOf("kaoshi.wjx.top/wjx/join/completemobile") !== -1) {
    var html = raw.replace(/isRandShowAward\s*=\s*1\s*;/g, "isRandShowAward=0;");
    var hideCss = '<style id="sr-wjx-clean">#divAward,#divPromoteVas,.award-box{display:none!important;height:0!important;}</style>';
    if (/<\/head>/i.test(html)) {
      html = html.replace(/<\/head>/i, hideCss + "</head>");
    } else {
      html = hideCss + html;
    }
    $done({ body: html });
    return;
  }

  // 3. 掌上公交小程序
  if (url.indexOf("wx.mygolbs.com/WxBusServer/ApiData.do") !== -1) {
    var busBody = raw.replace(/"Ad"\s*:\s*1/g, '"Ad":0').replace(/"Ad_ab"\s*:\s*1/g, '"Ad_ab":0');
    $done({ body: busBody });
    return;
  }

  // 以下均为 JSON 响应处理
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

  var modified = false;

  try {
    // 4. 微信公众号文章广告
    if (url.indexOf("mp.weixin.qq.com/mp/getappmsgad") !== -1) {
      obj.advertisement_num = 0;
      obj.advertisement_info = [];
      if (obj.appid) obj.appid = "";
      if (obj.cps_ad_info) obj.cps_ad_info = {};
      if (obj.banner_ad_info) obj.banner_ad_info = {};
      modified = true;

    // 5. 企迈点单系统（霸王茶姬 / 挪瓦咖啡 / 林里 / 陈香贵等）开屏与弹窗清零
    } else if (url.indexOf("qmai.cn/web/catering") !== -1) {
      if (Array.isArray(obj.data) && obj.data.length > 0) {
        for (var qi = 0; qi < obj.data.length; qi++) {
          var qItem = obj.data[qi];
          if (qItem && qItem.detailInfo) {
            qItem.detailInfo.popDayLimit = 0;
            qItem.detailInfo.adType = 4;
            qItem.detailInfo.closeButtonLocation = 0;
            qItem.detailInfo.skipButtonLocation = 0;
            qItem.detailInfo.adLandingInfoList = [{
              id: "",
              imgSource: null,
              landingPageModel: "",
              landingPageLink: null,
              landingPageType: null,
              landingGroup: null,
              styleType: null,
              orderIndex: 1,
              landingPageText: null,
              landingPageImg: "",
              landingPageName: "",
              messageModel: null
            }];
          }
        }
        modified = true;
      }

    // 6. 美团外卖小程序
    } else if (url.indexOf("web.meituan.com/api/miniprogram/") !== -1) {
      if (obj.data) {
        if (Array.isArray(obj.data)) {
          var keepTabs = { "首页": 1, "神券": 1, "我的": 1 };
          obj.data = obj.data.filter(function (it) {
            return it && it.name && keepTabs[it.name];
          });
          modified = true;
        } else if (obj.data.oneCentBuy) {
          delete obj.data.oneCentBuy;
          modified = true;
        }
      }
    } else if (url.indexOf("rms.meituan.com/api/") !== -1 && url.indexOf("queryPortalInfo") !== -1) {
      if (obj.data && Array.isArray(obj.data.modules)) {
        obj.data.modules = obj.data.modules.filter(function (m) {
          if (!m) return false;
          if (m.name === "float-window") return false;
          if (m.data && m.data.advType === true) return false;
          return true;
        });
        modified = true;
      }

    // 7. 饿了么小程序首页场景广告卡片
    } else if (url.indexOf("waimai-guide.ele.me/h5/mtop.alsc.eleme.miniapp.homepage") !== -1) {
      var eleRaw = raw.replace(/wechat_miniapp_scene_card_template/g, "sr_clean_skip");
      $done({ body: eleRaw });
      return;

    // 8. 盒马小程序首页 & 我的页
    } else if (url.indexOf("acs.m.shyhhema.com/h5/mtop.wdk.render.query") !== -1) {
      if (url.indexOf("queryindexpage") !== -1 && obj.data) {
        if (obj.data.secondFloor) {
          obj.data.secondFloor = {};
          modified = true;
        }
        if (obj.data.model && Array.isArray(obj.data.model.scenes)) {
          obj.data.model.scenes = obj.data.model.scenes.filter(function (sc) {
            return sc && (sc.spmc === "waterfall" || sc.spmc === "category");
          });
          modified = true;
        }
      }

    // 9. 瑞幸咖啡小程序开屏 & 成长弹窗
    } else if (url.indexOf("capi.lkcoffee.com/resource/m/sys/app/adposNew") !== -1 || url.indexOf("m.lkcoffee.com/ecapi/resource/m/member/exchange/page") !== -1) {
      $done({ body: '{"status":"SUCCESS"}' });
      return;
    } else if (url.indexOf("m.lkcoffee.com/capi/resource/m/growUp/main") !== -1) {
      var lkBody = raw.replace(/"popTitle"\s*:\s*"[^"]*"/g, '"popTitle":""');
      $done({ body: lkBody });
      return;

    // 10. 快递100 小程序开屏与信息流广告
    } else if (url.indexOf("p.kuaidi100.com/mobile/mobileapi.do") !== -1) {
      var kdKeys = [
        "adsplash", "adIsConsumable", "adProductId", "nologin_tips",
        "index_banner", "me_banner", "index_banner_shadow", "adshongbao",
        "adsapp_homepage_ticket_pop", "adsoptimizationsend",
        "adsapp_activity_ad_array", "adbanner", "adposition", "adShowAgainTime"
      ];
      for (var ki = 0; ki < kdKeys.length; ki++) {
        if (obj[kdKeys[ki]] !== undefined) {
          delete obj[kdKeys[ki]];
          modified = true;
        }
      }
    } else if (url.indexOf("p.kuaidi100.com/apicenter/xcx.dox") !== -1) {
      if (obj.data && obj.data.secondMenuList !== undefined) {
        delete obj.data.secondMenuList;
        modified = true;
      }

    // 11. Manner 咖啡小程序开屏与弹窗全清
    } else if (url.indexOf("triangle.wearemanner.com/mp-api/") !== -1) {
      if (obj.data && typeof obj.data === "object") {
        var mKeys = [
          "startAds", "homeAds", "homePopups", "orderPopups", "menuPopups",
          "myPopups", "pmPopups", "giftCardAds", "goodsCategoryAds", "shopAds",
          "ooAds", "broadcasts", "homeAnims", "menuAnims", "orderAnims", "myAnims"
        ];
        for (var mi = 0; mi < mKeys.length; mi++) {
          if (Array.isArray(obj.data[mKeys[mi]]) && obj.data[mKeys[mi]].length > 0) {
            obj.data[mKeys[mi]] = [];
            modified = true;
          }
        }
      }

    // 12. EMS 中国邮政小程序
    } else if (url.indexOf("ems.com.cn/") !== -1 && url.indexOf("pageInfoByChannel") !== -1) {
      if (obj.info && typeof obj.info.moduleJson === "string") {
        try {
          var emsArr = JSON.parse(obj.info.moduleJson);
          if (Array.isArray(emsArr)) {
            obj.info.moduleJson = JSON.stringify(emsArr.filter(function (it) {
              return it && (!it.moduleName || it.moduleName.indexOf("广告") === -1 || it.moduleName === "轮播广告");
            }));
            modified = true;
          }
        } catch (e2) {}
      }

    // 13. 小兔充充
    } else if (url.indexOf("mapi.xiaotucc.com/") !== -1) {
      if (url.indexOf("main_page/index/getActivity") !== -1 && obj.data && obj.data.p3 !== undefined) {
        delete obj.data.p3;
        modified = true;
      } else if (url.indexOf("mall/main") !== -1 && obj.data !== undefined) {
        delete obj.data;
        modified = true;
      }

    // 14. 全家微会员
    } else if (url.indexOf("minifm.maxxipoint.com/banner/list") !== -1) {
      if (obj.data && obj.data.topBanner !== undefined) {
        delete obj.data.topBanner;
        modified = true;
      }

    // 15. 罗森点点
    } else if (url.indexOf("lawsonapi.yorentown.com/") !== -1) {
      if (url.indexOf("/home/getReservation") !== -1 || url.indexOf("/home/getRecommendations") !== -1) {
        if (obj.data) { obj.data = {}; modified = true; }
      } else if (url.indexOf("/home/getConfigInfo") !== -1) {
        if (obj.data && obj.data.dysmorphismPictureList) { obj.data.dysmorphismPictureList = []; modified = true; }
      } else if (url.indexOf("/mina/systemSetting") !== -1 && Array.isArray(obj.data)) {
        for (var li = 0; li < obj.data.length; li++) {
          if (obj.data[li] && obj.data[li].type === "HOMETAB") {
            obj.data[li].openFlg = false;
            obj.data[li].typeValue = {};
            modified = true;
          }
        }
      }

    // 16. 茶颜悦色
    } else if (url.indexOf("miniapp.sexytea2013.com/") !== -1 && obj.data) {
      delete obj.data.INDEX_SLOT_01;
      delete obj.data.INDEX_SLOT_02;
      if (obj.data.INDEX_TOP_BANNER && Array.isArray(obj.data.INDEX_TOP_BANNER.contents)) {
        for (var si = 0; si < obj.data.INDEX_TOP_BANNER.contents.length; si++) {
          delete obj.data.INDEX_TOP_BANNER.contents[si].bubble;
          delete obj.data.INDEX_TOP_BANNER.contents[si].figure;
        }
      }
      modified = true;

    // 17. CoCo点单+
    } else if (url.indexOf("coco-com.e.verystar.net/") !== -1 && obj.data) {
      delete obj.data.top_background_url;
      delete obj.data.bottom_banner_list;
      modified = true;

    // 18. 滴滴青桔
    } else if (url.indexOf("htwkop.xiaojukeji.com/") !== -1 && obj.data && obj.data.bannerInfoConfig !== undefined) {
      delete obj.data.bannerInfoConfig;
      modified = true;

    // 19. M Stand
    } else if (url.indexOf("wechat-api-dj.mstand.cn/") !== -1 && obj.data) {
      if (obj.data.homeNewsAdv) delete obj.data.homeNewsAdv.jumpValue;
      var msKeys = [
        "homeDineInAdv", "homePickupAdv", "nearbyShopInfo", "homeEventThemesAdv",
        "eventThemes", "homeRootAdv", "homeTopAdv", "homeDialogAdv",
        "homeBannerAdv", "homeCouponAdv", "homeCompanyAdv", "homeDeliveryAdv"
      ];
      for (var msi = 0; msi < msKeys.length; msi++) {
        delete obj.data[msKeys[msi]];
      }
      modified = true;

    // 20. 汇付天下商户服务
    } else if (url.indexOf("saas-ad.cloudpnr.com/") !== -1) {
      if (Array.isArray(obj.data) && obj.data[0] && Array.isArray(obj.data[0].ad_data)) {
        var ads = obj.data[0].ad_data;
        var clearFields = [
          "landing_page_url", "path", "ad_url_list", "check_ad_clicks",
          "check_ad_end_downloads", "check_ad_end_installs", "check_ad_fail_deep_links",
          "check_ad_landing_page", "check_ad_landing_page_fail", "check_ad_landing_page_success",
          "check_ad_open_deep_links", "check_ad_start_downloads", "check_ad_start_installs",
          "check_ad_success_deep_links", "check_ad_views"
        ];
        for (var ai = 0; ai < ads.length; ai++) {
          if (!ads[ai]) continue;
          for (var fi = 0; fi < clearFields.length; fi++) {
            if (ads[ai][clearFields[fi]] !== undefined) ads[ai][clearFields[fi]] = "";
          }
        }
        modified = true;
      }

    // 21. 复游会小程序
    } else if (url.indexOf("apis.folidaymall.com/") !== -1) {
      if (obj.data && Array.isArray(obj.data.pageComponents)) {
        obj.data.pageComponents = obj.data.pageComponents.filter(function (c) {
          return c && c.componentCode !== "TCMP_home_followingadvertising";
        });
        modified = true;
      }

    // 22. 贝壳找房小程序
    } else if (url.indexOf(".api.ke.com/pt/pt-xcx-php/index/") !== -1) {
      if (obj.data && Array.isArray(obj.data.modules)) {
        obj.data.modules = obj.data.modules.filter(function (m) {
          return m && m.type !== "popup" && m.type !== "icon";
        });
        modified = true;
      }

    // 23. 转转小程序
    } else if (url.indexOf("app.zhuanzhuan.com/zz/") !== -1 && obj.respData) {
      var zzKeys = ["popWin", "pendant", "leftPendant", "rightOpera", "rightOpera2", "pendantInfo"];
      for (var zi = 0; zi < zzKeys.length; zi++) {
        if (obj.respData[zzKeys[zi]] !== undefined) {
          delete obj.respData[zzKeys[zi]];
          modified = true;
        }
      }

    // 24. 电信营业厅 / 万达电影 / 大润发 / 猎聘小程序弹窗
    } else if (url.indexOf("wcmp.189.cn/xcxApiService/") !== -1) {
      if (obj.adItems !== undefined) { obj.adItems = []; modified = true; }
      if (obj.data && obj.data.adItems !== undefined) { obj.data.adItems = []; modified = true; }
    } else if (url.indexOf("api.wandacm.com.cn/") !== -1) {
      if (obj.data && obj.data.popConfig !== undefined) { delete obj.data.popConfig; modified = true; }
    } else if (url.indexOf("membase-yxapp.feiniu.com/misc/memberIndex") !== -1) {
      if (obj.data && obj.data.myADArray !== undefined) { obj.data.myADArray = []; modified = true; }
    }
  } catch (err) {
    $done({});
    return;
  }

  if (modified) {
    $done({ body: JSON.stringify(obj) });
  } else {
    $done({});
  }
})();
