/**
 * 网页一键中英双语对照翻译脚本 (Shadowrocket 纯 JSC 原生版)
 * 跳过 <pre>/<code> 保护代码排版，通过免费 Google Translate gtx 接口批量翻译并就地追加柔和中文对照行。
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
  var headers = rsp.headers || {};
  var body = rsp.body;
  if (!body || typeof body !== "string" || body.length < 100) { $done({}); return; }
  var ct = "";
  for (var k in headers) { if (k.toLowerCase() === "content-type") { ct = String(headers[k] || ""); break; } }
  if (ct.toLowerCase().indexOf("text/html") === -1) { $done({}); return; }

  var css = [
    "#sr-bi-btn{position:fixed;right:12px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:2147483645;border:1px solid rgba(255,255,255,0.2);border-radius:999px;padding:8px 13px;background:rgba(15,23,42,0.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font:700 12.5px/1 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.35);cursor:pointer;}",
    "#sr-bi-btn.on{background:#2563eb;}",
    ".sr-bi-zh{display:block;margin-top:4px;padding:4px 8px;border-left:2.5px solid #3b82f6;background:rgba(59,130,246,0.08);border-radius:0 6px 6px 0;font-size:0.92em;line-height:1.55;opacity:0.92;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_BILINGUAL__) return;
    window.__SR_BILINGUAL__ = true;
    var active = false;
    var running = false;

    function translateBatch(texts) {
      var joined = texts.join("\n@@@\n");
      var u = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=" + encodeURIComponent(joined);
      return fetch(u).then(function (r) { return r.json(); }).then(function (data) {
        var full = "";
        if (Array.isArray(data) && Array.isArray(data[0])) {
          for (var i = 0; i < data[0].length; i++) full += (data[0][i] && data[0][i][0]) || "";
        }
        return full.split(/\s*@@@\s*/);
      });
    }

    function runTranslate(btn) {
      if (running) return;
      if (active) {
        var olds = document.querySelectorAll(".sr-bi-zh");
        for (var k = 0; k < olds.length; k++) olds[k].remove();
        active = false;
        btn.className = "";
        btn.textContent = "🌐 双语对照";
        return;
      }
      running = true;
      btn.textContent = "⏳ 翻译中…";
      var nodes = [];
      var els = document.querySelectorAll("h1,h2,h3,p,li,blockquote,td.title .titleline > a");
      for (var i = 0; i < els.length && nodes.length < 48; i++) {
        var el = els[i];
        if (el.closest("pre,code,nav,header,footer,.sr-bi-zh")) continue;
        if (el.querySelector(".sr-bi-zh")) continue;
        var txt = (el.innerText || "").trim();
        if (txt.length < 18 || txt.length > 600) continue;
        if (/[\u4e00-\u9fff]{6,}/.test(txt)) continue;
        nodes.push({ el: el, txt: txt });
      }
      var idx = 0;
      function nextChunk() {
        if (idx >= nodes.length) {
          running = false;
          active = true;
          btn.className = "on";
          btn.textContent = "🌐 隐藏中文";
          return;
        }
        var slice = nodes.slice(idx, idx + 8);
        idx += 8;
        translateBatch(slice.map(function (x) { return x.txt; })).then(function (res) {
          for (var j = 0; j < slice.length; j++) {
            var zh = (res[j] || "").trim();
            if (!zh) continue;
            var span = document.createElement("span");
            span.className = "sr-bi-zh";
            span.textContent = zh;
            slice[j].el.appendChild(span);
          }
          nextChunk();
        }).catch(function () { nextChunk(); });
      }
      nextChunk();
    }

    function boot() {
      if (!document.body || document.getElementById("sr-bi-btn")) return;
      var btn = document.createElement("button");
      btn.id = "sr-bi-btn";
      btn.type = "button";
      btn.textContent = "🌐 双语对照";
      btn.addEventListener("click", function () { runTranslate(btn); });
      document.body.appendChild(btn);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }).toString() + ")();";

  var inj = '<style id="sr-bi-css">' + css + '</style><script id="sr-bi-js">' + js + "</script>";
  body = /<\/head>/i.test(body) ? body.replace(/<\/head>/i, function (m) { return inj + m; }) : (inj + body);
  var nh = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    nh[h] = headers[h];
  }
  $done({ headers: nh, body: body });
})();
