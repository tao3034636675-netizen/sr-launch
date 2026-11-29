// Shadowrocket pure iOS JSC Built-in Network Diagnostics Panel (http://net.check/)
(function () {
  try {
    var req = typeof $request !== "undefined" ? $request : null;
    if (!req || !req.url) return $done({});
    var url = String(req.url);

    // JSON API endpoint: http://net.check/api/probe
    if (/\/api\/probe(?:\?|$)/i.test(url)) {
      if (typeof $httpClient === "undefined" || !$httpClient.get) {
        return $done({
          response: { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ ok: false, error: "no $httpClient" }) }
        });
      }
      var targets = [
        { id: "proxy_ip", name: "海外代理出口", url: "https://ipwho.is/" },
        { id: "cn_ip", name: "国内直连 IP", url: "https://myip.ipip.net/json" },
        { id: "google", name: "Google 204", url: "https://www.google.com/generate_204" },
        { id: "cloudflare", name: "Cloudflare Trace", url: "https://1.1.1.1/cdn-cgi/trace" },
        { id: "github", name: "GitHub API", url: "https://api.github.com/zen" },
        { id: "bilibili", name: "B站国内直连", url: "https://api.bilibili.com/x/web-interface/nav" }
      ];
      var out = {};
      var doneCnt = 0;
      function finishOne(id, info) {
        out[id] = info;
        doneCnt++;
        if (doneCnt >= targets.length) {
          $done({
            response: {
              status: 200,
              headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
              body: JSON.stringify({ ok: true, ts: Date.now(), results: out })
            }
          });
        }
      }
      for (var i = 0; i < targets.length; i++) {
        (function (t) {
          var t0 = Date.now();
          $httpClient.get({ url: t.url, headers: { "User-Agent": "Shadowrocket-Diag/1.0" } }, function (err, resp, data) {
            var ms = Date.now() - t0;
            if (err) return finishOne(t.id, { ok: false, ms: ms, detail: String(err) });
            var detail = "HTTP " + (resp ? resp.status : 0);
            try {
              if (t.id === "proxy_ip" && data) {
                var j = JSON.parse(data);
                detail = (j.ip || "?") + " · " + (j.country_code || "") + " " + (j.city || "") + " (" + (j.connection && j.connection.isp ? j.connection.isp : "") + ")";
              } else if (t.id === "cn_ip" && data) {
                var c = JSON.parse(data);
                var loc = c.data && c.data.location ? c.data.location.join(" ").trim() : "";
                detail = (c.data && c.data.ip ? c.data.ip : "?") + " · " + loc;
              } else if (t.id === "cloudflare" && data) {
                var mIp = data.match(/ip=([^\n]+)/);
                var mLoc = data.match(/loc=([^\n]+)/);
                var mColo = data.match(/colo=([^\n]+)/);
                detail = (mIp ? mIp[1] : "?") + " · " + (mLoc ? mLoc[1] : "") + " (" + (mColo ? mColo[1] : "") + ")";
              }
            } catch (pe) {}
            finishOne(t.id, { ok: true, status: resp ? resp.status : 200, ms: ms, detail: detail });
          });
        })(targets[i]);
      }
      return;
    }

    // Virtual Dashboard HTML at http://net.check/
    var html = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<title>小火箭实时网络诊断面板</title>'
      + '<style>:root{--bg:#f2f2f7;--card:#fff;--txt:#111;--dim:#6e6e73;--sep:rgba(0,0,0,.08);--blue:#007aff;--ok:#34c759;--err:#ff3b30}'
      + '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--txt:#f5f5f7;--dim:#98989d;--sep:rgba(255,255,255,.1)}}'
      + 'body{margin:0;padding:18px 14px 40px;font-family:-apple-system,sans-serif;background:var(--bg);color:var(--txt)}'
      + '.wrap{max-width:560px;margin:0 auto}.hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}'
      + 'h1{margin:0;font-size:22px}.btn{background:var(--blue);color:#fff;border:none;border-radius:999px;padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer}'
      + '.card{background:var(--card);border-radius:16px;overflow:hidden;border:1px solid var(--sep)}'
      + '.row{display:flex;justify-content:space-between;align-items:center;padding:13px 16px;border-bottom:1px solid var(--sep);gap:10px}'
      + '.row:last-child{border-bottom:none}.k{font-weight:600;font-size:14px}.v{font-size:12.5px;color:var(--dim);margin-top:2px;word-break:break-all}'
      + '.ms{font-size:12px;font-weight:700;padding:4px 9px;border-radius:999px;white-space:nowrap}.ok{background:rgba(52,199,89,.14);color:var(--ok)}.bad{background:rgba(255,59,48,.14);color:var(--err)}.wait{background:rgba(120,120,128,.16);color:var(--dim)}'
      + '.tip{font-size:12px;color:var(--dim);margin-top:12px;text-align:center}</style></head><body>'
      + '<div class="wrap"><div class="hdr"><h1>🩺 小火箭网络诊断</h1><button class="btn" id="rebtn">重新测速</button></div>'
      + '<div class="card" id="list"><div class="row"><div><div class="k">正在并发探测直连 / 代理出口与延迟...</div></div><span class="ms wait">测速中</span></div></div>'
      + '<p class="tip">纯小火箭本地 JSC 零后端运行 · 网址 http://net.check/</p></div>'
      + '<script>var NAMES={proxy_ip:"🌍 海外代理出口 IP",cn_ip:"🏠 国内直连出口 IP",cloudflare:"☁️ Cloudflare 节点追踪",google:"🔍 Google 连通性",github:"🐙 GitHub API",bilibili:"📺 B站国内直连"};'
      + 'function run(){var box=document.getElementById("list");box.innerHTML=\'<div class="row"><div><div class="k">正在并发检测中...</div></div><span class="ms wait">...</span></div>\';'
      + 'fetch("/api/probe").then(function(r){return r.json();}).then(function(d){var html="";var keys=["proxy_ip","cn_ip","cloudflare","google","github","bilibili"];'
      + 'keys.forEach(function(k){var x=(d.results&&d.results[k])||{ok:false,ms:0,detail:"未返回"};html+=\'<div class="row"><div style="min-width:0;flex:1"><div class="k">\'+NAMES[k]+\'</div><div class="v">\'+x.detail+\'</div></div><span class="ms \'+(x.ok?"ok":"bad")+\'">\'+(x.ok?(x.ms+" ms"):"失败")+\'</span></div>\';});'
      + 'box.innerHTML=html;}).catch(function(e){box.innerHTML=\'<div class="row"><div class="k">探测异常: \'+e+\'</div></div>\';});}'
      + 'document.getElementById("rebtn").onclick=run;run();</script></body></html>';
    $done({
      response: {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        body: html
      }
    });
  } catch (e) {
    $done({});
  }
})();
