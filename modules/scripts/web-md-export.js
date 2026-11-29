// Shadowrocket pure iOS JSC HTML response enhancer (sr-md-export-v1)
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
    if (body.length < 80 || body.indexOf("sr-md-export-v1") !== -1) return $done({});
    var snippet = '<style id="sr-md-export-v1">#sr-md-btn{position:fixed;right:14px;bottom:24px;z-index:2147483640;background:#111827;color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:8px 13px;font-size:12px;font-weight:600;box-shadow:0 6px 18px rgba(0,0,0,.25);}</style><script>(function(){try{document.addEventListener("DOMContentLoaded",function(){var btn=document.createElement("button");btn.id="sr-md-btn";btn.textContent="📋 复制 MD";function tblToMd(tbl){var rows=tbl.querySelectorAll("tr");var out=[];rows.forEach(function(tr,idx){var cells=Array.prototype.map.call(tr.querySelectorAll("th,td"),function(c){return (c.innerText||"").replace(/\\s+/g," ").replace(/\\|/g,"\\\\|").trim();});if(!cells.length)return;out.push("| "+cells.join(" | ")+" |");if(idx===0)out.push("| "+cells.map(function(){return "---";}).join(" | ")+" |");});return out.join("\\n");}function toMd(){var root=document.querySelector("article,main,.RichText,.Post-RichTextContainer,.article-content,.markdown-body,#mw-content-text")||document.body;var parts=["# "+(document.title||""),"\\n> 来源："+location.href+"\\n"];root.querySelectorAll("h1,h2,h3,p,pre,li,table").forEach(function(el){var tag=el.tagName;if(tag==="TABLE"){parts.push("\\n"+tblToMd(el)+"\\n");return;}if(el.closest("table"))return;var t=(el.innerText||"").trim();if(!t)return;if(tag==="H1")parts.push("\\n# "+t);else if(tag==="H2")parts.push("\\n## "+t);else if(tag==="H3")parts.push("\\n### "+t);else if(tag==="PRE")parts.push("\\n```\\n"+t+"\\n```");else if(tag==="LI")parts.push("- "+t);else parts.push(t);});return parts.join("\\n\\n");}btn.onclick=function(){var md=toMd();if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(md).then(function(){btn.textContent="✓ 已复制 MD ("+md.length+"字)";setTimeout(function(){btn.textContent="📋 复制 MD";},2200);});}else{var ta=document.createElement("textarea");ta.value=md;document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();btn.textContent="✓ 已复制 MD";setTimeout(function(){btn.textContent="📋 复制 MD";},2200);}};document.body.appendChild(btn);});}catch(e){}})();</script>';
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
