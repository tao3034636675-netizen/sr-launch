// Shadowrocket pure iOS JSC HTML response enhancer (sr-typo-v1)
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
    if (body.length < 80 || body.indexOf("sr-typo-v1") !== -1) return $done({});
    var snippet = '<style id="sr-typo-v1">html,body{font-family:-apple-system,"PingFang SC","SF Pro Text","Helvetica Neue",sans-serif!important;-webkit-text-size-adjust:100%!important;overflow-x:hidden!important;}p,td,div.t_f,div.postcontent,article{line-height:1.72!important;letter-spacing:0.01em!important;}img{max-width:100%!important;height:auto!important;}html.sr-sz-lg body,html.sr-sz-lg p,html.sr-sz-lg td{font-size:17px!important;}html.sr-sz-xl body,html.sr-sz-xl p,html.sr-sz-xl td{font-size:19px!important;}#sr-typo-btn{position:fixed;right:14px;bottom:24px;z-index:2147483640;background:rgba(28,28,30,.86);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:7px 12px;font-size:12px;font-weight:600;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);}</style><script>(function(){try{document.addEventListener("DOMContentLoaded",function(){var b=document.createElement("button");b.id="sr-typo-btn";var st=0;var cls=["","sr-sz-lg","sr-sz-xl"];var lbs=["Aa 标准","Aa 舒适","Aa 大字"];b.textContent=lbs[0];b.onclick=function(){document.documentElement.classList.remove("sr-sz-lg","sr-sz-xl");st=(st+1)%3;if(cls[st])document.documentElement.classList.add(cls[st]);b.textContent=lbs[st];};document.body.appendChild(b);});}catch(e){}})();</script>';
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
