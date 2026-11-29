// Shadowrocket pure iOS JSC HTML response enhancer (sr-globalnews-clean-v1)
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
    if (body.length < 80 || body.indexOf("sr-globalnews-clean-v1") !== -1) return $done({});
    var snippet = '<style id="sr-globalnews-clean-v1">.ad-slot,.ad-container,.ad-wrapper,.advert,.advertisement,[data-component="ad-slot"],[id^="google_ads"],[id^="div-gpt-ad"],.dotcom-ad,.bbccom_advert,.bbccom_slot,.gu-ad,.ad-slot-container,.contributions__epic,.support-the-guardian,.site-message--banner,.cn-ad,.ad-feedback-link-container,.sticky-ad,.newsletter-signup,.video-ad-overlay,.outbrain-widget,.OUTBRAIN,.taboola-widget,[id*="taboola"],[id*="outbrain"]{display:none!important;}html,body{overflow:auto!important;}</style>';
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
