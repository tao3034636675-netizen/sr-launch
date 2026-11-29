// Shadowrocket pure iOS JSC HTML response enhancer (sr-devdocs-clean-v1)
(function () {
  try {
    var resp = typeof $response !== "undefined" ? $response : null;
    if (!resp || !resp.body || typeof resp.body !== "string") return $done({});
    var hdrs = resp.headers || {};
    var ct = "";
    for (var k in hdrs) {
      if (k.toLowerCase() === "content-type") { ct = String(hdrs[k] || ""); break; }
    }
    if (ct && ct.toLowerCase().indexOf("text/html") === -1) return $done({});
    var body = resp.body;
    if (body.length < 80 || body.indexOf("sr-devdocs-clean-v1") !== -1) return $done({});
    var snippet = '<style id="sr-devdocs-clean-v1">.adsbygoogle,[id^="google_ads_"],[id^="div-gpt-ad"],.ad-container,.ad-wrapper,.login-modal-div,.signin-popup,.gfg-modal,.modal-backdrop,.sticky-bottom-ad,#right,#rightSideBar,.right-sidebar,.ad-banner,.w3-sidebar-ad,.snigel-cmp-framework,#adngin-top_leaderboard-0,#adngin-sidebar_top-0,#adngin-mid_content-0,.tp-banner,.cookie-banner,.promo-banner{display:none!important;}html,body{overflow:auto!important;position:static!important;}.article-page_flex,.main-content,#main{max-width:100%!important;width:100%!important;margin:0 auto!important;}</style><script>(function(){try{function clr(){document.documentElement.style.overflow="auto";document.body.style.overflow="auto";document.querySelectorAll(".login-modal-div,.modal-backdrop,[class*=login-modal]").forEach(function(el){el.remove();});}clr();setTimeout(clr,1000);}catch(e){}})();</script>';
    var out = body;
    if (/<\/body>/i.test(out)) {
      out = out.replace(/<\/body>/i, snippet + "</body>");
    } else if (/<\/head>/i.test(out)) {
      out = out.replace(/<\/head>/i, snippet + "</head>");
    } else {
      out = out + snippet;
    }
    var newHdrs = {};
    for (var hk in hdrs) {
      var lk = hk.toLowerCase();
      if (lk === "content-security-policy" || lk === "content-security-policy-report-only" || lk === "content-length") continue;
      newHdrs[hk] = hdrs[hk];
    }
    $done({ headers: newHdrs, body: out });
  } catch (e) {
    $done({});
  }
})();
