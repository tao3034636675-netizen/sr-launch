/**
 * 禁漫天堂 (18comic.vip / JMComic / jmapp3.cc) 极速无损去广告脚本 v6
 * - 仅对单个 HTML 主文档执行，配合正则彻底跳过全部封面/漫画图/JS/CSS（0 图片缓冲开销！）
 * - MutationObserver 合并防抖（120ms 批处理），滚动大量封面丝滑不掉帧
 * - 移除调试徽章，纯净无打扰；绝不碰 Cloudflare 验证页、漫画图床、登录态或收藏！
 */
(function () {
  var headers = $response.headers || {};
  var ct = '';
  for (var h in headers) {
    if (h.toLowerCase() === 'content-type') {
      ct = String(headers[h] || '');
      break;
    }
  }
  if (ct.toLowerCase().indexOf('text/html') === -1 || !$response.body) {
    $done({});
    return;
  }
  if ($response.body.indexOf('_cf_chl_opt') !== -1 || $response.body.indexOf('cdn-cgi/challenge-platform') !== -1) {
    $done({});
    return;
  }

  var css = [
    '.div_sticky2',
    'div.div2_sticky2',
    '.center.scramble-page.thewayhome',
    '.photo_center_div',
    '.ae65e2-f_1',
    '.adblock-gif-slot',
    '.web-right-float-button',
    'div.float-right-image',
    '#adsbox',
    '#guide-modal',
    '.modal-backdrop',
    '.modal-body > ul.pop-list',
    '.modal-body > a[target="_blank"]',
    'p > a[target="_blank"]',
    'li[class*="pop"] > a[target="_blank"]',
    'li[class*="top"] > a[target="_blank"]',
    '.bot-per',
    '.top-a2db',
    '.simg-pop-btn',
    '.container > .well-filters ~ .row:has(> .list-col > div[data-show])',
    '.container > div[style^="margin-bottom:"]:has(> div.col-lg-3 > div[data-exo])',
    '.container > div[style^="padding:"]:has(> [data-group="content_page"])',
    '.tab-content + .row:has(> div[class] > div[class] > .group-notice)',
    '.container > div.row:has(ins[data-width="300"])',
    'div[class="row"][style="display: flex;flex-wrap: wrap;"]',
    '.row[style="display: flex;flex-wrap: wrap;"]',
    'div[data-group^="photo_center_games_"]',
    'div[data-group^="skyscraper_"]',
    'div[data-group][data-width="300"]',
    'div[data-group]:has(> .group-notice)',
    'div[data-exo]',
    'div[data-show]',
    'div[data-height="90"][data-width="728"]',
    'div[data-height="250"][data-width="300"]',
    'div[data-height="264"][data-width="956"]',
    '[data-height*="90"]',
    'div[style^="max-height: 600px"]',
    'style + div[style="cursor: pointer; position: relative;"]',
    'ins[data-width]',
    'ins.adsbyexoclick',
    '.adsbyexoclick',
    'iframe[width="300"][height="250"]',
    'a[href*="//"]:not([href*="18c"]):not([href*="jmcomic"]):not([href*="jm-comic"]):not([href*="jm18c"]):not([href*="comic18j"]):not([href*="jmapp"]) > img',
    'a[href*="//"]:not([href*="18c"]):not([href*="jmcomic"]):not([href*="jm-comic"]):not([href*="jm18c"]):not([href*="comic18j"]):not([href*="jmapp"]) > div[style]',
    'a[href*="//"]:not([href*="18c"]):not([href*="jmcomic"]):not([href*="jm-comic"]):not([href*="jm18c"]):not([href*="comic18j"]):not([href*="jmapp"]) > [style*="back"]',
    'a[href*="//"]:not([href*="18c"]):not([href*="jmcomic"]):not([href*="jm-comic"]):not([href*="jm18c"]):not([href*="comic18j"]):not([href*="jmapp"]) > img + [style]',
    'a[href*=".taobao.com"]',
    'a[target="_blank"][rel*="nofollow"] > img[src*=".gif"]',
    'div[style^="position: fixed; top:"]'
  ].join(',') + '{display:none!important;visibility:hidden!important;height:0!important;min-height:0!important;margin:0!important;padding:0!important;pointer-events:none!important;}';

  var script =
    '<style id="jm-noads-style">' + css + '</style>' +
    '<script id="jm-noads-script">(function(){' +
    'try{' +
    '  document.cookie="cover=1; path=/";document.cookie="shunt=1; path=/";document.cookie="guide=1; path=/";' +
    '  if(window.localStorage){' +
    '    localStorage.setItem("adsList","{\\"img\\":{},\\"link\\":{},\\"text\\":{},\\"stype\\":{}}");' +
    '    localStorage.setItem("adsContent","{\\"_ok\\":1}");' +
    '    localStorage.setItem("oldAdsCache","0");' +
    '  }' +
    '}catch(e){}' +
    'var origWinOpen=window.open;' +
    'window.open=function(u){' +
    '  if(typeof u==="string"&&u.indexOf("http")===0&&u.indexOf(location.hostname)===-1&&u.indexOf("18c")===-1&&u.indexOf("jmcomic")===-1&&u.indexOf("jmapp")===-1){return null;}' +
    '  return origWinOpen?origWinOpen.apply(window,arguments):null;' +
    '};' +
    'var apiAdRe=/\\/(v[0-9]+\\/)?(ad_content_all|advertise_all|advertise|ad_content)(\\?|$)/i;' +
    'function fakeBody(u){' +
    '  if(/\\/ad_content_all(\\?|$)/i.test(u))return "{\\"code\\":200,\\"data\\":\\"NN7HJ5MOlceTaEWgAB+EOA==\\"}";' +
    '  if(/\\/advertise_all(\\?|$)/i.test(u))return "{\\"code\\":200,\\"data\\":\\"baaqHw/Tc6v1RgPzAOAu6odqZKrAivjdP/crZ2wwvT01UUjGcbKKV0eTKmTqJ2lK\\"}";' +
    '  return "{\\"code\\":200,\\"data\\":\\"\\"}";' +
    '}' +
    'try{' +
    '  if(window.fetch){' +
    '    var origFetch=window.fetch;' +
    '    window.fetch=function(input,init){' +
    '      var u=typeof input==="string"?input:(input&&input.url?input.url:"");' +
    '      if(apiAdRe.test(u))return Promise.resolve(new Response(fakeBody(u),{status:200,headers:{"Content-Type":"application/json"}}));' +
    '      return origFetch.apply(this,arguments);' +
    '    };' +
    '  }' +
    '  var origOpen=XMLHttpRequest.prototype.open,origSend=XMLHttpRequest.prototype.send;' +
    '  XMLHttpRequest.prototype.open=function(m,u){this.__jmAdUrl=(typeof u==="string"&&apiAdRe.test(u))?u:"";return origOpen.apply(this,arguments);};' +
    '  XMLHttpRequest.prototype.send=function(){' +
    '    if(this.__jmAdUrl){' +
    '      var self=this,fb=fakeBody(this.__jmAdUrl);' +
    '      setTimeout(function(){' +
    '        try{' +
    '          Object.defineProperty(self,"readyState",{configurable:true,value:4});' +
    '          Object.defineProperty(self,"status",{configurable:true,value:200});' +
    '          Object.defineProperty(self,"responseText",{configurable:true,value:fb});' +
    '          Object.defineProperty(self,"response",{configurable:true,value:fb});' +
    '          if(typeof self.onreadystatechange==="function")self.onreadystatechange();' +
    '          if(typeof self.onload==="function")self.onload();' +
    '        }catch(e){}' +
    '      },0);' +
    '      return;' +
    '    }' +
    '    return origSend.apply(this,arguments);' +
    '  };' +
    '}catch(e){}' +
    'var adHostRe=/(chnsrv|bkcdn|exoclick|exosrv|magsrv|realsrv|tsyndicate|juicyads|trafficjunky|trafficstars|popads|popcash|propellerads|adsterra|clickadu|hilltopads|ad-maven|bidgear|adtng|pemsrv|exdynsrv|trwl1|trackwilltrk|betteradsystem|adspyglass|onclkds|adsco\\.re|doubleclick|googlesyndication)/i;' +
    'function clean(){' +
    '  if(!document||!document.querySelectorAll)return;' +
    '  var insList=document.querySelectorAll("ins");' +
    '  for(var x=0;x<insList.length;x++){var ip=insList[x].parentElement;if(ip&&ip.tagName!=="BODY"&&ip.children.length<=3)ip.style.display="none";else insList[x].remove();}' +
    '  var floats=document.querySelectorAll(".float_right");' +
    '  for(var i=0;i<floats.length;i++){var fb=floats[i].querySelector(".m-b-5");if(fb&&fb.querySelector("p > a > img"))fb.remove();}' +
    '  var ifr=document.querySelectorAll("iframe");' +
    '  for(var j=0;j<ifr.length;j++){var src=ifr[j].getAttribute("src")||"";if(adHostRe.test(src)||((ifr[j].width==="300"||ifr[j].height==="250")&&src.indexOf(location.hostname)===-1))ifr[j].remove();}' +
    '  var links=document.querySelectorAll("a[target=_blank]");' +
    '  for(var k=0;k<links.length;k++){var href=links[k].getAttribute("href")||"";if(adHostRe.test(href)){links[k].remove();continue;}var img=links[k].querySelector("img");if(img){var isrc=(img.getAttribute("src")||"")+" "+(img.getAttribute("data-original")||"")+" "+(img.getAttribute("data-src")||"");if((/\\.gif(\\?|\\s|$)/i.test(isrc)||/\\/static\\/resources\\//i.test(isrc))&&href.indexOf(location.hostname)===-1&&href.indexOf("18c")===-1&&href.indexOf("jmcomic")===-1&&href.indexOf("jmapp")===-1){var p=links[k].parentElement;if(p&&p.children.length<=2&&p.tagName==="DIV")p.style.display="none";else links[k].remove();}}}' +
    '  if(document.body&&document.getElementById("guide-modal")){document.body.classList.remove("modal-open");document.body.style.overflow="";}' +
    '  var chk=document.getElementById("chk_cover");if(chk){try{chk.click();}catch(e){}}' +
    '}' +
    'var timer=0;function sched(){if(timer)return;timer=setTimeout(function(){timer=0;clean();},120);}' +
    'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",clean);}else{clean();}' +
    'try{new MutationObserver(sched).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}' +
    '})();</script>';

  var body = $response.body;
  if (/<\/head>/i.test(body)) {
    body = body.replace(/<\/head>/i, function (m) { return script + m; });
  } else if (/<head\b[^>]*>/i.test(body)) {
    body = body.replace(/<head\b[^>]*>/i, function (m) { return m + script; });
  } else if (/<\/body>/i.test(body)) {
    body = body.replace(/<\/body>/i, function (m) { return script + m; });
  } else {
    body = script + body;
  }

  var newHeaders = {};
  for (var k in headers) {
    var lk = k.toLowerCase();
    if (lk === 'content-security-policy' || lk === 'content-security-policy-report-only' || lk === 'content-length' || lk === 'etag' || lk === 'content-encoding') continue;
    newHeaders[k] = headers[k];
  }
  newHeaders['Cache-Control'] = 'private, max-age=0, must-revalidate';
  $done({ headers: newHeaders, body: body });
})();
