// Shadowrocket pure iOS JSC HTML response enhancer (sr-bg-play-v1)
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
    if (body.length < 80 || body.indexOf("sr-bg-play-v1") !== -1) return $done({});
    var snippet = '<script id="sr-bg-play-v1">(function(){try{Object.defineProperty(document,"hidden",{get:function(){return false;},configurable:true});Object.defineProperty(document,"webkitHidden",{get:function(){return false;},configurable:true});Object.defineProperty(document,"visibilityState",{get:function(){return "visible";},configurable:true});Object.defineProperty(document,"webkitVisibilityState",{get:function(){return "visible";},configurable:true});var blk={visibilitychange:1,webkitvisibilitychange:1,pagehide:1,blur:1,freeze:1};var origAdd=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,fn,opt){if(blk[String(t).toLowerCase()])return;return origAdd.call(this,t,fn,opt);};}catch(e){}})();</script>';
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
