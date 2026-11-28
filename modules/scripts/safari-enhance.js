/**
 * Safari 手机网页增强脚本 (http-response)
 * - CSDN：自动展开全文、免登录选中与一键复制代码、去「打开 App」浮条与登录弹窗
 * - 百度/百家号/贴吧：去「打开 App 查看全部」遮罩与底部诱导条、自动展开折叠内容
 * - 小红书手机网页 / B站手机网页：隐藏顶部/底部强制跳转 App 遮罩（保留正常图文与 H5 播放）
 * - 微信外链安全提示页 (weixin110/security.wechat)：自动解析原链接并一键直达
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var rsp = typeof $response !== "undefined" ? $response : {};
  var url = req.url || "";
  var headers = rsp.headers || {};
  var body = rsp.body;

  if (!body || typeof body !== "string") {
    $done({});
    return;
  }

  var ct = "";
  for (var h in headers) {
    if (h.toLowerCase() === "content-type") {
      ct = String(headers[h] || "");
      break;
    }
  }
  if (ct.toLowerCase().indexOf("text/html") === -1) {
    $done({});
    return;
  }
  if (body.indexOf("_cf_chl_opt") !== -1 || body.indexOf("cdn-cgi/challenge-platform") !== -1) {
    $done({});
    return;
  }

  // 微信外链提示页特殊处理：解析 cgiData.url 并提供自动跳转 + 兜底按钮
  if (/^https?:\/\/(weixin110\.qq\.com|security\.wechat\.com)\//i.test(url)) {
    var m = body.match(/var\s+cgiData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
    if (m && m[1]) {
      try {
        var cgi = JSON.parse(m[1].replace(/\\x([0-9a-fA-F]{2})/g, function (_, hex) {
          return String.fromCharCode(parseInt(hex, 16));
        }));
        var dest = cgi && cgi.url ? String(cgi.url).replace(/&amp;/g, "&").replace(/&#x2f;/gi, "/") : "";
        if (/^https?:\/\//i.test(dest)) {
          $done({
            status: 302,
            headers: {
              Location: dest,
              "Cache-Control": "no-store"
            },
            body: ""
          });
          return;
        }
      } catch (e) {}
    }
    $done({});
    return;
  }

  var css = [
    // CSDN：展开全文 + 解锁代码选中复制 + 隐藏 App/登录遮罩
    "#article_content,.article_content{height:auto!important;max-height:none!important;overflow:visible!important;}",
    "#content_views,#content_views pre,#content_views code,pre,code{user-select:text!important;-webkit-user-select:text!important;}",
    ".hide-article-box,.readall_box,.weixin-shadowbox,.wap-shadowbox,.passport-login-container,.passport-login-mark,.open-app-btn,.btn_open_app_prompt_box,.feed-Sign-weixin,.recommend-jump-app,.openapp,.guide-rr-dialog,.csdn-side-toolbar{display:none!important;}",
    // 百度 / 百家号 / 贴吧：展开正文 + 隐藏「打开 App」条
    ".packupButton,.open-app-banner,.call-app-btn,.invoke-app,.launch-app-btn,.wise-invoke-app,.mainContent{height:auto!important;max-height:none!important;}",
    ".packupButton,.open-app-banner,.call-app-btn,.invoke-app,.launch-app-btn,.wise-invoke-app,.tb-open-app,.open-app-guide,.bottom-guide-box,.j_open_app,.app-guide-wrap{display:none!important;}",
    // 小红书手机网页 / B站手机网页：去悬浮导流 App 条
    ".open-app-bar,.launch-app-container,.m-nav-openapp,.m-float-openapp,.openapp-dialog,.launch-app-btn-wrap,.call-app-dialog,.bottom-open-app{display:none!important;}"
  ].join("");

  var injected =
    '<style id="sr-safari-enhance-css">' + css + "</style>" +
    '<script id="sr-safari-enhance-js">(function(){' +
    "function copyStr(s){" +
    '  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(s).catch(function(){fbCopy(s);});}else{fbCopy(s);}' +
    "}" +
    "function fbCopy(s){" +
    '  try{var ta=document.createElement("textarea");ta.value=s;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();}catch(e){}' +
    "}" +
    'window.addEventListener("copy",function(e){e.stopImmediatePropagation();},true);' +
    "function enhance(){" +
    '  try{if(document.body){document.body.style.overflow="";document.documentElement.style.overflow="";}}catch(e){}' +
    // CSDN 一键免登录复制按钮改造
    '  if(/csdn\\.net$/i.test(location.hostname)){' +
    '    var btns=document.querySelectorAll(".hljs-button,.signin");' +
    "    for(var i=0;i<btns.length;i++){" +
    '      var b=btns[i];if(b.getAttribute("data-sr-fixed"))continue;' +
    '      b.setAttribute("data-sr-fixed","1");' +
    '      b.classList.remove("signin");' +
    '      b.setAttribute("data-title","免登录复制");' +
    '      b.onclick=function(ev){' +
    "        ev.preventDefault();ev.stopPropagation();" +
    '        var pre=this.closest("pre");var code=pre?(pre.querySelector("code")||pre):null;' +
    '        if(code){copyStr(code.innerText||code.textContent||"");this.setAttribute("data-title","已复制 ✓");}' +
    "      };" +
    "    }" +
    "  }" +
    // 拦截常见强制唤起 App 的自定义 Scheme 链接点击
    '  var links=document.querySelectorAll("a[href]");' +
    "  for(var j=0;j<links.length;j++){" +
    '    var h=links[j].getAttribute("href")||"";' +
    '    if(/^(baiduboxapp|com\\.baidu\\.tieba|xhsdiscover|bilibili|csdnapp):\\/\\//i.test(h)){' +
    '      links[j].setAttribute("href","javascript:void(0)");' +
    "    }" +
    "  }" +
    "}" +
    "var t=0;function sched(){if(t)return;t=setTimeout(function(){t=0;enhance();},180);}" +
    'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",enhance);}else{enhance();}' +
    "try{new MutationObserver(sched).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}" +
    "})();</script>";

  if (/<\/head>/i.test(body)) {
    body = body.replace(/<\/head>/i, function (m) { return injected + m; });
  } else if (/<\/body>/i.test(body)) {
    body = body.replace(/<\/body>/i, function (m) { return injected + m; });
  } else {
    body = injected + body;
  }

  var newHeaders = {};
  for (var k in headers) {
    var lk = k.toLowerCase();
    if (
      lk === "content-security-policy" ||
      lk === "content-security-policy-report-only" ||
      lk === "content-length" ||
      lk === "etag" ||
      lk === "content-encoding"
    ) {
      continue;
    }
    newHeaders[k] = headers[k];
  }
  $done({ headers: newHeaders, body: body });
})();
