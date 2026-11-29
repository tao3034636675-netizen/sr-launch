// Shadowrocket pure iOS JSC ShortLink Expander & Anti-Phishing Preview
(function () {
  try {
    var req = typeof $request !== "undefined" ? $request : null;
    if (!req || !req.url) return $done({});
    var url = String(req.url);
    var method = String(req.method || "GET").toUpperCase();
    if (method !== "GET") return $done({});
    if (url.indexOf("sr_go=1") !== -1) return $done({});

    var hdrs = req.headers || {};
    var accept = "";
    for (var k in hdrs) {
      if (k.toLowerCase() === "accept") { accept = String(hdrs[k] || ""); break; }
    }
    if (accept && accept.indexOf("text/html") === -1 && accept.indexOf("*/*") === -1) {
      return $done({});
    }

    function stripTrack(u) {
      var qIdx = u.indexOf("?");
      if (qIdx === -1) return u;
      var hashIdx = u.indexOf("#");
      var hash = hashIdx !== -1 ? u.slice(hashIdx) : "";
      var base = u.slice(0, qIdx);
      var qs = (hashIdx !== -1 ? u.slice(qIdx + 1, hashIdx) : u.slice(qIdx + 1)).split("&");
      var drop = /^(?:utm_.*|fbclid|gclid|msclkid|spm|scm|from|isappinstalled|share_token|tt_from|vd_source|si|ref_src|ref_url)$/i;
      var kept = [];
      for (var i = 0; i < qs.length; i++) {
        if (!qs[i]) continue;
        var eq = qs[i].indexOf("=");
        var key = eq === -1 ? qs[i] : qs[i].slice(0, eq);
        if (!drop.test(key)) kept.push(qs[i]);
      }
      return base + (kept.length ? "?" + kept.join("&") : "") + hash;
    }

    function esc(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    if (typeof $httpClient === "undefined" || !$httpClient.get) return $done({});
    $httpClient.get({
      url: url,
      "auto-redirect": false,
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15"
      }
    }, function (err, resp) {
      try {
        if (err || !resp || !resp.headers) return $done({});
        var loc = "";
        for (var rk in resp.headers) {
          if (rk.toLowerCase() === "location") { loc = String(resp.headers[rk] || ""); break; }
        }
        if (!loc || !/^https?:\/\//i.test(loc)) return $done({});
        var clean = stripTrack(loc);
        var hostMatch = clean.match(/^https?:\/\/([^\/?#]+)/i);
        var host = hostMatch ? hostMatch[1] : clean;
        var isHttp = /^http:\/\//i.test(clean);
        var html = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
          + '<title>短链防钓鱼安全展开</title>'
          + '<style>body{margin:0;padding:24px 16px;font-family:-apple-system,sans-serif;background:#f2f2f7;color:#111}'
          + '@media(prefers-color-scheme:dark){body{background:#0b0b0f;color:#f5f5f7}.card{background:#1c1c1e!important;border-color:#2c2c2e!important}.urlbox{background:#111!important;color:#ddd!important}}'
          + '.card{max-width:480px;margin:10vh auto 0;background:#fff;border:1px solid #e5e5ea;border-radius:18px;padding:20px;box-shadow:0 8px 30px rgba(0,0,0,.08)}'
          + '.badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:' + (isHttp ? '#fef3c7;color:#b45309' : '#dcfce7;color:#15803d') + '}'
          + 'h2{margin:12px 0 6px;font-size:18px}.host{font-size:16px;font-weight:700;color:#0a84ff;word-break:break-all;margin:6px 0}'
          + '.urlbox{background:#f5f5f7;padding:10px 12px;border-radius:10px;font-size:12px;word-break:break-all;color:#444;margin:12px 0;line-height:1.5}'
          + '.row{display:flex;gap:10px;margin-top:16px}.btn{flex:1;text-align:center;padding:12px;border-radius:12px;font-size:14px;font-weight:600;text-decoration:none;border:none;cursor:pointer}'
          + '.go{background:#0a84ff;color:#fff}.cp{background:#e5e5ea;color:#111}</style></head><body>'
          + '<div class="card"><span class="badge">' + (isHttp ? '⚠️ 非加密 HTTP 目标' : '🛡️ 已剥离追踪参数 · 真实目标') + '</span>'
          + '<h2>短链防钓鱼安全展开</h2><div class="host">' + esc(host) + '</div>'
          + '<div class="urlbox">' + esc(clean) + '</div>'
          + '<div class="row"><a class="btn go" href="' + esc(clean) + '">确认安全前往</a>'
          + '<button class="btn cp" onclick="navigator.clipboard&&navigator.clipboard.writeText(' + JSON.stringify(clean) + ');this.textContent=\'已复制\'">复制真链接</button></div>'
          + '<p style="font-size:11px;color:#888;margin:12px 0 0">原短链：' + esc(url) + '</p></div></body></html>';
        $done({
          response: {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
            body: html
          }
        });
      } catch (e2) {
        $done({});
      }
    });
  } catch (e) {
    $done({});
  }
})();
