// Shadowrocket pure iOS JSC HTML response enhancer (sr-fandom-clean-v1)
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
    if (body.length < 80 || body.indexOf("sr-fandom-clean-v1") !== -1) return $done({});
    var snippet = '<style id="sr-fandom-clean-v1">.top-ads-container,.bottom-ads-container,.gpt-ad,.ad-slot,.ad-slot-placeholder,.fandom-sticky-header__ad,.global-navigation__ad,.notifications-placeholder,.featured-video__wrapper,.featured-video,.video-player-wrapper,.cnx-main-container,.WikiaRail,.right-rail-wrapper,.page__right-rail,.global-footer__ad,[id^="top_leaderboard"],[id^="incontent_"],[id^="floor_adhesion"],[data-ad-slot],.mobile-top-leaderboard,.mobile-bottom-ad,.recirculation-prefooter{display:none!important;visibility:hidden!important;height:0!important;overflow:hidden!important;}.page__main,.main-container,.resizable-container{width:100%!important;max-width:100%!important;margin:0 auto!important;}</style><script>(function(){try{function kill(){document.querySelectorAll("video").forEach(function(v){if(v.closest(".featured-video,.cnx-main-container,.ad-slot")){try{v.pause();v.remove();}catch(e){}}});}kill();setTimeout(kill,1200);}catch(e){}})();</script>';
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
