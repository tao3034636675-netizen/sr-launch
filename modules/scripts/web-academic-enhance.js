// Shadowrocket pure iOS JSC HTML response enhancer (sr-academic-enh-v1)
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
    if (body.length < 80 || body.indexOf("sr-academic-enh-v1") !== -1) return $done({});
    var snippet = '<style id="sr-academic-enh-v1">.nova-legacy-o-modal,.rg-login-wall,.sign-up-wall,.promo-banner,.ad-slot,[data-testid="signup-wall"],[class*="SignupWall"],[class*="LoginModal"]{display:none!important;}html,body{overflow:auto!important;filter:none!important;}.sr-pdf-bar{position:fixed;right:14px;bottom:22px;z-index:2147483640;display:flex;gap:8px;font-family:-apple-system,sans-serif;}.sr-pdf-btn{background:#1d4ed8;color:#fff;border:none;border-radius:999px;padding:8px 13px;font-size:12px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;text-decoration:none;}</style><script>(function(){try{document.addEventListener("DOMContentLoaded",function(){var pdf=document.querySelector("a[href*=\'.pdf\'],a[data-heap-id*=pdf],a[title*=PDF]");var bar=document.createElement("div");bar.className="sr-pdf-bar";if(pdf&&pdf.href){var a=document.createElement("a");a.className="sr-pdf-btn";a.href=pdf.href;a.target="_blank";a.textContent="📄 直达 PDF";bar.appendChild(a);}var cp=document.createElement("button");cp.className="sr-pdf-btn";cp.style.background="#0f766e";cp.textContent="📋 复制标题+链接";cp.onclick=function(){var t=(document.title||"")+"\\n"+location.href;if(navigator.clipboard)navigator.clipboard.writeText(t);cp.textContent="✓ 已复制";setTimeout(function(){cp.textContent="📋 复制标题+链接";},1500);};bar.appendChild(cp);document.body.appendChild(bar);});}catch(e){}})();</script>';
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
