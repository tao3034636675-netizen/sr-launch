/**
 * Edge / Safari 搜索引擎去推广广告脚本（百度 / 必应 / Google · Shadowrocket 纯 JSC 原生版）
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
  var headers = rsp.headers || {};
  var body = rsp.body;
  if (!body || typeof body !== "string" || body.length < 100) { $done({}); return; }

  var ct = "";
  for (var k in headers) {
    if (k.toLowerCase() === "content-type") { ct = String(headers[k] || ""); break; }
  }
  if (ct.toLowerCase().indexOf("text/html") === -1) { $done({}); return; }

  var css = [
    /* 百度手机/桌面推广广告 & 强跳 App 遮罩 */
    ".ec_ad_results,.ec_wise_ad,.ec-tuiguang,.ec-ad,[data-is-ad='1'],[cmatchid],[data-cmatchid],.c-result[data-log*='\"is_ad\":1'],.callicon-wrap,.se-ft-promlink,.open-app-guide,.popup-lead-app,#page-copyright .open-app,.c-recommend-app{display:none!important;}",
    /* 必应 cn/www.bing.com 赞助商与推广广告 */
    ".b_ad,.b_adTop,.b_adBottom,.b_adSlug,.sb_add,.b_adLastChild,.b_algoSlug_ad,[data-ad='1'],.ad_sc,.ads_top{display:none!important;}",
    /* Google 搜索广告与购物推广 */
    "#tads,#tadsb,#bottomads,#tvcap,[data-text-ad='1'],.uEierd,.commercial-unit-desktop-top,.commercial-unit-mobile-top{display:none!important;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_SEARCH_CLEAN__) return;
    window.__SR_SEARCH_CLEAN__ = true;
    function sweep() {
      try {
        var h = location.hostname;
        if (/baidu\.com$/i.test(h)) {
          var cards = document.querySelectorAll(".c-result, .result, .result-op, div[data-click]");
          for (var i = 0; i < cards.length; i++) {
            var el = cards[i];
            if (el.getAttribute("data-cmatchid") || el.getAttribute("cmatchid") || el.querySelector(".ec-tuiguang,.ec_tuiguang_ppimlink,[data-tuiguang]")) {
              el.style.display = "none";
              continue;
            }
            var spans = el.querySelectorAll("span, a");
            for (var j = 0; j < spans.length; j++) {
              var t = (spans[j].textContent || "").trim();
              if (t === "广告" || t === "品牌广告" || t === "商业推广") {
                el.style.display = "none";
                break;
              }
            }
          }
        } else if (/bing\.com$/i.test(h)) {
          var ads = document.querySelectorAll("li.b_ad, .b_adTop, .b_adBottom, .sb_add");
          for (var k = 0; k < ads.length; k++) ads[k].style.display = "none";
        } else if (/google\./i.test(h)) {
          var gads = document.querySelectorAll("#tads, #tadsb, #bottomads, [data-text-ad], .uEierd");
          for (var g = 0; g < gads.length; g++) gads[g].style.display = "none";
        }
      } catch (e) {}
    }
    sweep();
    if (window.MutationObserver && document.documentElement) {
      new MutationObserver(sweep).observe(document.documentElement, { childList: true, subtree: true });
    }
    setTimeout(sweep, 600);
    setTimeout(sweep, 1800);
  }).toString() + ")();";

  var injected = '<style id="sr-search-clean-css">' + css + "</style><script id=\"sr-search-clean-js\">" + js + "</script>";
  if (/<\/head>/i.test(body)) {
    body = body.replace(/<\/head>/i, function (m) { return injected + m; });
  } else {
    body = injected + body;
  }

  var newHeaders = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    newHeaders[h] = headers[h];
  }
  $done({ headers: newHeaders, body: body });
})();
