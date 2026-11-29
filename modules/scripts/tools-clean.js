/**
 * 夸克 CMS 广告横幅净化 + 铁路 12306 广告接口净化脚本 (Shadowrocket 纯 JSC 原生版)
 * 严格限定仅作用于夸克 open-cms 与 mobile.12306.cn，绝不触碰任何银行与支付域名！
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = String(req.url || "");
  var reqHeaders = req.headers || {};

  // 1. 铁路 12306：仅拦截资讯与商品流，100% 放行查票/订票/候补/支付
  if (url.indexOf("mobile.12306.cn/otsmobile/app/mgs/mgw.htm") !== -1) {
    var op = "";
    for (var k in reqHeaders) {
      if (k.toLowerCase() === "operation-type") {
        op = String(reqHeaders[k] || "");
        break;
      }
    }
    var block12306 = {
      "com.cars.otsmobile.memberInfo.getMemberQa": 1,
      "com.cars.otsmobile.newHomePage.initData": 1,
      "com.cars.otsmobile.newHomePageBussData": 1
    };
    if (block12306[op]) {
      $done({ status: 204, headers: {}, body: "" });
      return;
    }
    $done({});
    return;
  }

  // 2. 夸克 open-cms：清理用户中心、云盘、书架、书签与搜索推广横幅
  var body = typeof $response !== "undefined" ? $response.body : "";
  if (!body || typeof body !== "string") { $done({}); return; }
  try {
    var obj = JSON.parse(body);
    if (obj && obj.result && typeof obj.result === "object") {
      var dropKeys = [
        "cms_user_center_bussiness_banner_config",
        "cms_user_center_welfare_farm_entry_config",
        "cms_cloud_drive_transport_header_banner",
        "qk_novel_noah_sdk_slot_bottom_banner",
        "cms_novel_bookshelf_banner",
        "cms_bookmarkAndHistory_banner_ad",
        "paisou_benefit_banner",
        "novel_ad_flbanner_close",
        "noah_content_embed_ad_hc_vertical_scale_style",
        "minipg_ads_switch_quark",
        "noah_search_mid_page_ad_list",
        "noah_search_mid_ad_enable",
        "cms_web_ad_local_block_js",
        "novel_paid_book_ad_density_newuser",
        "novel_ad_flbanner_cdtime",
        "cms_sm_ad_request_handle_enable",
        "novel_ad_space_count",
        "cms_sc_ad_request_handle_enable",
        "noah_content_embed_ad_vertical_scale_style"
      ];
      for (var i = 0; i < dropKeys.length; i++) {
        if (dropKeys[i] in obj.result) delete obj.result[dropKeys[i]];
      }
    }
    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
})();
