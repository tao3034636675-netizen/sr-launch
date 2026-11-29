// Shadowrocket pure iOS JSC Force Pinch-to-Zoom & Unlock Copy/Save/Print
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
    if (body.length < 80 || body.indexOf("sr-force-zoom-v1") !== -1) return $done({});
    // Rewrite restrictive viewport meta directly in HTML
    var out = body.replace(/<meta[^>]+name=["']viewport["'][^>]*>/gi, '<meta name="viewport" content="width=device-width,initial-scale=1.0,minimum-scale=0.5,maximum-scale=5.0,user-scalable=yes">');
    var snippet = '<style id="sr-force-zoom-v1">*,body{user-select:text!important;-webkit-user-select:text!important;-webkit-touch-callout:default!important;}@media print{body{display:block!important;visibility:visible!important;}}</style>'
      + '<script>(function(){try{["contextmenu","selectstart","copy","cut","dragstart"].forEach(function(ev){window.addEventListener(ev,function(e){e.stopPropagation();},true);});}catch(e){}})();</script>';
    if (/<\/head>/i.test(out)) out = out.replace(/<\/head>/i, snippet + "</head>");
    else out = out + snippet;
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
