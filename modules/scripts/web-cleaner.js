/**
 * 通用看番/看剧/漫画站去悬浮广告 + 防点击劫持弹窗脚本 (禁漫 v6 同款极速无损架构)
 * - 仅处理 text/html 主文档，自动跳过 Cloudflare 验证页
 * - 拦截第三方 window.open 赌博弹窗劫持
 * - 移除透明全屏点击劫持层、顶部/底部/侧边悬浮外链 GIF 广告与广告 iframe
 * - 严格保留站内导航与各类视频播放器 iframe (dplayer/artplayer/ckplayer/xgplayer/m3u8)
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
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

  var css = [
    "ins.adsbygoogle,ins.adsbyexoclick,.adsbyexoclick,[id^='HM_'],[id^='ads_'],[class*='ad-float'],[class*='float-ad'],[class*='floating-ad'],[class*='couplet-ad'],.ad-banner,.ads-box,.ad-wrap{display:none!important;visibility:hidden!important;height:0!important;pointer-events:none!important;}"
  ].join("");

  var injected =
    '<style id="sr-web-cleaner-css">' + css + "</style>" +
    '<script id="sr-web-cleaner-js">(function(){' +
    "var rootDom=location.hostname.split('.').slice(-2).join('.');" +
    "function isSameSite(u){" +
    '  if(!u||u.indexOf("/")===0||u.indexOf("#")===0||u.indexOf("javascript:")===0)return true;' +
    "  var m=String(u).match(/^(?:https?:)?\/\/([^\/?#:]+)/i);if(!m)return true;var h=m[1].toLowerCase();return h===location.hostname||h.slice(-(rootDom.length+1))==='.'+rootDom;" +
    "}" +
    // 1. 拦截点播放键弹新标签页的第三方劫持弹窗
    "var origOpen=window.open;" +
    "window.open=function(u){" +
    '  if(typeof u==="string"&&/^https?:\\/\\//i.test(u)&&!isSameSite(u)){return null;}' +
    "  return origOpen?origOpen.apply(window,arguments):null;" +
    "};" +
    "var adHostRe=/(exoclick|exosrv|magsrv|realsrv|tsyndicate|juicyads|trafficjunky|trafficstars|popads|popcash|propellerads|adsterra|clickadu|hilltopads|ad-maven|bidgear|adtng|pemsrv|exdynsrv|betteradsystem|adspyglass|onclkds|adsco\\.re|doubleclick|googlesyndication|chnsrv|bkcdn)/i;" +
    "var playerRe=/(player|play|m3u8|dplayer|artplayer|ckplayer|xgplayer|video|vod|embed|aliplayer|hls)/i;" +
    "function clean(){" +
    "  if(!document||!document.querySelectorAll)return;" +
    // 清理第三方广告 iframe（严保视频播放器 iframe！）
    '  var ifrs=document.querySelectorAll("iframe");' +
    "  for(var i=0;i<ifrs.length;i++){" +
    '    var f=ifrs[i],src=f.getAttribute("src")||"";' +
    "    if(adHostRe.test(src)){f.remove();continue;}" +
    "    if(/^https?:\\/\\//i.test(src)&&!isSameSite(src)&&!playerRe.test(src)&&!playerRe.test(f.className||'')&&!playerRe.test(f.id||'')){" +
    "      var r=f.getBoundingClientRect();" +
    "      if(r.height>0&&r.height<=180&&r.width<=480)f.remove();" +
    "    }" +
    "  }" +
    // 清理固定定位的悬浮外链 GIF / 赌博横幅与透明全屏劫持遮罩
    '  var els=document.querySelectorAll("div,aside,section,a");' +
    "  for(var j=0;j<els.length;j++){" +
    "    var el=els[j];" +
    '    if(el.querySelector("video,canvas,input,form"))continue;' +
    "    var st=window.getComputedStyle(el);" +
    '    if(st.position!=="fixed"&&st.position!=="sticky")continue;' +
    "    var rect=el.getBoundingClientRect();" +
    "    var zi=parseInt(st.zIndex,10)||0;" +
    // 透明全屏点击劫持罩
    "    if(zi>=999&&rect.width>=window.innerWidth*0.85&&rect.height>=window.innerHeight*0.7&&(parseFloat(st.opacity)<0.05||st.backgroundColor==='rgba(0, 0, 0, 0)')){" +
    "      if((el.innerText||'').trim().length<6){el.remove();continue;}" +
    "    }" +
    // 顶部/底部/侧边悬浮外链横幅图
    '    var a=el.tagName==="A"?el:el.querySelector("a[href]");' +
    '    var img=el.querySelector("img");' +
    "    if(a&&img){" +
    '      var href=a.getAttribute("href")||"";' +
    '      var isrc=(img.getAttribute("src")||"")+" "+(img.getAttribute("data-src")||"");' +
    "      if((!isSameSite(href)&&(adHostRe.test(href)||/\\.gif(\\?|\\s|$)/i.test(isrc)||rect.height<=160))&&el.querySelectorAll('a').length<=3){" +
    '        el.style.setProperty("display","none","important");' +
    "      }" +
    "    }" +
    "  }" +
    "}" +
    "var timer=0;function sched(){if(timer)return;timer=setTimeout(function(){timer=0;clean();},150);}" +
    'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",clean);}else{clean();}' +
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
