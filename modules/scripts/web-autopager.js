// Shadowrocket pure iOS JSC HTML response enhancer (sr-autopager-v1)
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
    if (body.length < 80 || body.indexOf("sr-autopager-v1") !== -1) return $done({});
    var snippet = '<style id="sr-autopager-v1">.sr-ap-sep{margin:24px 0 14px;padding:8px 14px;border-radius:10px;background:rgba(10,132,255,.1);color:#0a84ff;font-size:13px;font-weight:600;text-align:center;}#sr-ap-pill{position:fixed;right:14px;bottom:22px;z-index:2147483640;background:rgba(15,23,42,.88);color:#fff;border:none;border-radius:999px;padding:7px 12px;font-size:12px;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,.22);}</style><script>(function(){try{document.addEventListener("DOMContentLoaded",function(){var on=true,busy=false,pageNum=1,seen={};seen[location.href]=1;var pill=document.createElement("button");pill.id="sr-ap-pill";pill.textContent="∞ 自动翻页 ON";pill.onclick=function(){on=!on;pill.textContent=on?"∞ 自动翻页 ON":"∞ 自动翻页 OFF";};document.body.appendChild(pill);function findNext(doc){var as=doc.querySelectorAll("a[href]");for(var i=as.length-1;i>=0;i--){var t=(as[i].textContent||"").trim();if(/^(下一章|下一页|下页|Next|Next Page|»)$/i.test(t)){var h=as[i].href;if(h&&/^https?:/i.test(h)&&!seen[h])return h;}}return null;}var nextUrl=findNext(document);function loadMore(){if(!on||busy||!nextUrl)return;busy=true;pill.textContent="∞ 加载中...";fetch(nextUrl,{credentials:"include"}).then(function(r){return r.text();}).then(function(html){var dp=new DOMParser();var nd=dp.parseFromString(html,"text/html");seen[nextUrl]=1;var main=nd.querySelector("#content,.content,#chaptercontent,.read-content,.noveltext,article,main")||nd.body;var cur=document.querySelector("#content,.content,#chaptercontent,.read-content,.noveltext,article,main")||document.body;if(main&&cur){pageNum++;var sep=document.createElement("div");sep.className="sr-ap-sep";sep.textContent="— 第 "+pageNum+" 页 · "+(nd.title||"已自动拼接")+" —";cur.appendChild(sep);var box=document.createElement("div");box.innerHTML=main.innerHTML;cur.appendChild(box);}nextUrl=findNext(nd);busy=false;pill.textContent=nextUrl?"∞ 自动翻页 ON":"∞ 已到末页";}).catch(function(){busy=false;pill.textContent="∞ 自动翻页 ON";});}window.addEventListener("scroll",function(){if(!on||busy||!nextUrl)return;if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-600)loadMore();},{passive:true});});}catch(e){}})();</script>';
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
