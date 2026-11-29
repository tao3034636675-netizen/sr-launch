/**
 * 抖音无水印原画 + 图集/实况 + 评论区图片/视频/动图保存增强脚本 (Shadowrocket 纯 JSC 原生版)
 *
 * 为什么走 Safari 分享页 & 网页版而不是强行 MITM 抖音 App？
 * - 2025/2026 高版本抖音 iOS App 全面启用 Cronet QUIC + 底层 SSL Pinning，强行 MITM 会直接导致 App 断网/转圈。
 * - 本脚本零触碰抖音 App 原生通道（App 依然 100% 满血秒开），在 Safari 打开任意抖音分享链接（v.douyin.com / iesdouyin.com / m.douyin.com / www.douyin.com）时：
 *   1. 自动去除「打开抖音 App」遮罩与强跳弹窗；
 *   2. 自动解析页面内嵌 window._ROUTER_DATA 及被动拦截页面自带签名的 detail/feed/comment 接口响应；
 *   3. 自动提取：无水印最高码率 MP4 视频（playwm -> play + 1080p 直链兜底）、无水印高清图集、实况 LivePhoto 动图视频、背景原声 MP3；
 *   4. 自动捕获评论区图片原图、评论区实况/视频、评论区动态表情包 GIF（并支持一键跳转网页版完整评论区继续抓全量评论素材）。
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
  var headers = rsp.headers || {};
  var body = rsp.body;

  if (!body || typeof body !== "string" || body.length < 100) {
    $done({});
    return;
  }

  var ct = "";
  for (var k in headers) {
    if (k.toLowerCase() === "content-type") {
      ct = String(headers[k] || "");
      break;
    }
  }
  if (ct.toLowerCase().indexOf("text/html") === -1) {
    $done({});
    return;
  }

  var clientCss = [
    /* 抑制移动端分享页强制引导打开 App 的遮罩与底部悬浮条 */
    ".open-app-banner,.download-banner,.launch-app-btn,[class*='OpenApp'],[class*='openApp'],[class*='guide-modal'],[class*='GuideModal'],[class*='download-guide']{display:none!important;}",
    "#sr-dy-fab{position:fixed;right:14px;bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:2147483646;display:flex;align-items:center;gap:6px;padding:10px 15px;border-radius:999px;background:rgba(15,23,42,0.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font:600 13px/1 -apple-system,BlinkMacSystemFont,sans-serif;border:1px solid rgba(255,255,255,0.22);box-shadow:0 8px 24px rgba(0,0,0,0.38);cursor:pointer;user-select:none;-webkit-user-select:none;}",
    "#sr-dy-fab .sr-badge{background:#fe2c55;color:#fff;font-size:11px;font-weight:700;padding:2px 6px;border-radius:999px;min-width:18px;text-align:center;}",
    "#sr-dy-mask{position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,0.52);display:none;align-items:flex-end;justify-content:center;}",
    "#sr-dy-mask.open{display:flex;}",
    "#sr-dy-sheet{width:100%;max-width:520px;max-height:82vh;background:#0f172a;color:#f1f5f9;border-radius:20px 20px 0 0;border-top:1px solid rgba(255,255,255,0.14);display:flex;flex-direction:column;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,sans-serif;padding-bottom:env(safe-area-inset-bottom,12px);}",
    ".sr-hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid rgba(255,255,255,0.08);}",
    ".sr-hd h3{margin:0;font-size:15px;font-weight:700;color:#fff;}",
    ".sr-close{background:rgba(255,255,255,0.12);color:#e2e8f0;border:0;border-radius:999px;width:28px;height:28px;font-size:16px;line-height:28px;text-align:center;cursor:pointer;}",
    ".sr-tabs{display:flex;gap:8px;padding:10px 16px;border-bottom:1px solid rgba(255,255,255,0.08);}",
    ".sr-tab{flex:1;padding:8px 10px;border-radius:10px;border:0;background:rgba(255,255,255,0.07);color:#cbd5e1;font-size:13px;font-weight:600;cursor:pointer;}",
    ".sr-tab.on{background:#fe2c55;color:#fff;}",
    ".sr-body{padding:12px 16px 18px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1;}",
    ".sr-card{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:12px;margin-bottom:10px;}",
    ".sr-meta{font-size:12px;color:#94a3b8;margin-bottom:8px;line-height:1.45;word-break:break-all;}",
    ".sr-title{font-size:13.5px;font-weight:600;color:#fff;margin-bottom:6px;line-height:1.4;}",
    ".sr-preview{width:100%;max-height:220px;object-fit:contain;border-radius:10px;background:#020617;margin-bottom:9px;display:block;}",
    ".sr-row{display:flex;flex-wrap:wrap;gap:8px;}",
    ".sr-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:8px 12px;border-radius:10px;font-size:12.5px;font-weight:600;text-decoration:none;border:0;cursor:pointer;color:#fff;background:#2563eb;}",
    ".sr-btn.pink{background:#fe2c55;}",
    ".sr-btn.green{background:#10b981;}",
    ".sr-btn.gray{background:rgba(255,255,255,0.14);color:#e2e8f0;}",
    ".sr-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;}",
    ".sr-tip{background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);color:#bae6fd;border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.55;margin-bottom:10px;}",
    ".sr-empty{text-align:center;color:#94a3b8;font-size:13px;padding:24px 10px;line-height:1.6;}"
  ].join("");

  // 客户端脚本（运行在 Safari 浏览器环境，全面支持 ES6/DOM/fetch/XHR）
  var clientJs = "(" + (function () {
    if (window.__SR_DY_NOWM_INIT__) return;
    window.__SR_DY_NOWM_INIT__ = true;

    // 拦截页面尝试通过 snssdk1128:// / aweme:// / bytedance:// 强行拉起抖音 App
    try {
      var origCreateEl = document.createElement;
      document.createElement = function (tag) {
        var el = origCreateEl.apply(document, arguments);
        if (String(tag || "").toLowerCase() === "iframe") {
          try {
            var desc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "src");
            if (desc && desc.set) {
              Object.defineProperty(el, "src", {
                set: function (v) {
                  if (/^(?:snssdk\d+|aweme|bytedance|douyin):/i.test(String(v || ""))) return;
                  desc.set.call(this, v);
                },
                get: function () { return desc.get ? desc.get.call(this) : ""; }
              });
            }
          } catch (e) {}
        }
        return el;
      };
      document.addEventListener("click", function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
        if (a && /^(?:snssdk\d+|aweme|bytedance|douyin):/i.test(a.getAttribute("href") || "")) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      }, true);
    } catch (e) {}

    var state = {
      awemeId: "",
      desc: "",
      author: "",
      videos: [],
      images: [],
      audios: [],
      comments: [],
      seenUrls: {},
      seenCids: {},
      activeTab: "main"
    };

    function toHttps(u) {
      if (!u || typeof u !== "string") return "";
      u = u.trim();
      if (u.indexOf("//") === 0) return "https:" + u;
      if (u.indexOf("http://") === 0) return "https://" + u.slice(7);
      return u;
    }

    function stripWatermark(u) {
      u = toHttps(u);
      if (!u) return "";
      return u.replace(/\/playwm\//g, "/play/").replace(/watermark=1/g, "watermark=0");
    }

    function pickBestUrl(urlList, preferNoWebp) {
      if (!Array.isArray(urlList) || !urlList.length) return "";
      var best = "";
      for (var i = 0; i < urlList.length; i++) {
        var u = toHttps(urlList[i]);
        if (!u) continue;
        if (preferNoWebp && !/\.webp(\?|$)/i.test(u) && !/tplv-dy-water/i.test(u)) return u;
        if (!best) best = u;
      }
      return best;
    }

    function addUnique(arr, item) {
      if (!item || !item.url) return;
      var key = item.kind + "|" + item.url.split("?")[0];
      if (state.seenUrls[key]) return;
      state.seenUrls[key] = 1;
      arr.push(item);
      scheduleRender();
    }

    function extractAweme(aweme) {
      if (!aweme || typeof aweme !== "object") return;
      if (aweme.aweme_id && !state.awemeId) state.awemeId = String(aweme.aweme_id);
      if (aweme.desc && !state.desc) state.desc = String(aweme.desc);
      if (aweme.author && aweme.author.nickname && !state.author) state.author = String(aweme.author.nickname);

      var cover = "";
      if (aweme.video && aweme.video.cover && aweme.video.cover.url_list) {
        cover = pickBestUrl(aweme.video.cover.url_list, false);
      }

      // 1. 图集 / 实况图 (images)
      if (Array.isArray(aweme.images) && aweme.images.length) {
        for (var ii = 0; ii < aweme.images.length; ii++) {
          var img = aweme.images[ii];
          if (!img) continue;
          var imgUrl = pickBestUrl(img.url_list || (img.download_url_list || []), true);
          var liveUrl = "";
          if (img.video && img.video.play_addr && img.video.play_addr.url_list) {
            liveUrl = stripWatermark(pickBestUrl(img.video.play_addr.url_list, false));
          }
          if (imgUrl) {
            addUnique(state.images, {
              kind: "img",
              index: ii + 1,
              url: imgUrl,
              liveUrl: liveUrl,
              label: "图集第 " + (ii + 1) + " 张" + (liveUrl ? " (含实况视频)" : "")
            });
          }
        }
      }

      // 2. 主视频（优先 bit_rate 最高码率无水印源 + play_addr 去 playwm + 1080p 直链兜底）
      if (aweme.video) {
        var v = aweme.video;
        if (Array.isArray(v.bit_rate) && v.bit_rate.length) {
          var sorted = v.bit_rate.slice().sort(function (a, b) {
            return (b && b.bit_rate || 0) - (a && a.bit_rate || 0);
          });
          for (var bi = 0; bi < Math.min(sorted.length, 2); bi++) {
            var br = sorted[bi];
            if (br && br.play_addr && br.play_addr.url_list) {
              var u = stripWatermark(pickBestUrl(br.play_addr.url_list, false));
              if (u) {
                var gear = br.gear_name || (br.play_addr.height ? br.play_addr.height + "P" : "高清");
                addUnique(state.videos, {
                  kind: "video",
                  url: u,
                  cover: cover,
                  label: "无水印原画视频 (" + gear + ")"
                });
              }
            }
          }
        }
        if (v.play_addr && v.play_addr.url_list) {
          var pUrl = stripWatermark(pickBestUrl(v.play_addr.url_list, false));
          if (pUrl) {
            addUnique(state.videos, {
              kind: "video",
              url: pUrl,
              cover: cover,
              label: "无水印主视频 (Play直链)"
            });
          }
        }
        var vid = (v.play_addr && v.play_addr.uri) || (v.play_addr_h264 && v.play_addr_h264.uri) || "";
        if (vid && /^[a-zA-Z0-9_-]{12,}$/.test(vid)) {
          addUnique(state.videos, {
            kind: "video_fallback",
            url: "https://aweme.snssdk.com/aweme/v1/play/?video_id=" + encodeURIComponent(vid) + "&ratio=1080p&line=0",
            cover: cover,
            label: "无水印 1080P 备用直链"
          });
        }
      }

      // 3. 背景原声
      if (aweme.music && aweme.music.play_url && aweme.music.play_url.url_list) {
        var mUrl = pickBestUrl(aweme.music.play_url.url_list, false);
        if (mUrl) {
          addUnique(state.audios, {
            kind: "audio",
            url: mUrl,
            label: "背景原声：" + (aweme.music.title || "提取音频")
          });
        }
      }
    }

    function extractComments(list) {
      if (!Array.isArray(list)) return;
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (!c || typeof c !== "object") continue;
        var user = (c.user && c.user.nickname) ? String(c.user.nickname) : "评论用户";
        var text = String(c.text || "").slice(0, 60);

        // 评论区图片 & 评论区实况/视频
        if (Array.isArray(c.image_list)) {
          for (var j = 0; j < c.image_list.length; j++) {
            var ci = c.image_list[j];
            if (!ci) continue;
            var origin = pickBestUrl(
              (ci.download_url && ci.download_url.url_list) ||
              (ci.origin_url && ci.origin_url.url_list) ||
              (ci.medium_url && ci.medium_url.url_list) ||
              (ci.crop_url && ci.crop_url.url_list) || [],
              true
            );
            var cLive = "";
            if (ci.live_photo_url && ci.live_photo_url.url_list) {
              cLive = stripWatermark(pickBestUrl(ci.live_photo_url.url_list, false));
            } else if (ci.video && ci.video.play_addr && ci.video.play_addr.url_list) {
              cLive = stripWatermark(pickBestUrl(ci.video.play_addr.url_list, false));
            }
            if (origin || cLive) {
              addUnique(state.comments, {
                kind: cLive ? (origin ? "c_live" : "c_video") : "c_img",
                url: origin || cLive,
                videoUrl: cLive,
                user: user,
                text: text,
                label: cLive ? "评论区实况图/视频" : "评论区原图"
              });
            }
          }
        }

        // 评论区独立视频 / 转发作品视频
        var cVidObj = c.video || (c.aweme_info && c.aweme_info.video) || c.reply_comment_video;
        if (cVidObj) {
          var cvUrl = "";
          if (Array.isArray(cVidObj.bit_rate) && cVidObj.bit_rate.length) {
            var cBr = cVidObj.bit_rate[0];
            if (cBr && cBr.play_addr && cBr.play_addr.url_list) {
              cvUrl = stripWatermark(pickBestUrl(cBr.play_addr.url_list, false));
            }
          }
          if (!cvUrl && cVidObj.play_addr && cVidObj.play_addr.url_list) {
            cvUrl = stripWatermark(pickBestUrl(cVidObj.play_addr.url_list, false));
          }
          var cvCover = (cVidObj.cover && cVidObj.cover.url_list) ? pickBestUrl(cVidObj.cover.url_list, false) : "";
          if (cvUrl) {
            addUnique(state.comments, {
              kind: "c_video",
              url: cvUrl,
              videoUrl: cvUrl,
              cover: cvCover,
              user: user,
              text: text,
              label: "评论区视频"
            });
          }
        }

        // 评论区表情包 / 动态图
        if (c.sticker) {
          var stUrl = pickBestUrl((c.sticker.animate_url && c.sticker.animate_url.url_list) || (c.sticker.static_url && c.sticker.static_url.url_list) || [], false);
          if (stUrl) {
            addUnique(state.comments, {
              kind: "c_sticker",
              url: stUrl,
              user: user,
              text: text,
              label: "评论区表情包"
            });
          }
        }

        if (Array.isArray(c.reply_comment)) {
          extractComments(c.reply_comment);
        }
      }
    }

    function deepInspect(data) {
      if (!data || typeof data !== "object") return;
      try {
        if (data.aweme_detail) extractAweme(data.aweme_detail);
        if (Array.isArray(data.item_list)) {
          for (var i = 0; i < data.item_list.length; i++) extractAweme(data.item_list[i]);
        }
        if (Array.isArray(data.aweme_list)) {
          var matched = 0;
          for (var j = 0; j < data.aweme_list.length; j++) {
            var it = data.aweme_list[j];
            if (state.awemeId && it && String(it.aweme_id || "") !== state.awemeId) continue;
            extractAweme(it);
            matched++;
            if (!state.awemeId && matched >= 3) break;
          }
        }
        if (Array.isArray(data.comments)) extractComments(data.comments);
        if (data.loaderData && typeof data.loaderData === "object") {
          for (var key in data.loaderData) {
            var val = data.loaderData[key];
            if (!val || typeof val !== "object") continue;
            if (val.videoInfoRes) deepInspect(val.videoInfoRes);
            if (val.noteInfoRes) deepInspect(val.noteInfoRes);
            if (val.awemeDetail) extractAweme(val.awemeDetail);
            if (val.commentList) extractComments(val.commentList);
          }
        }
      } catch (e) {}
    }

    // 1. 解析 URL 中的 awemeId（含 /video/、/note/、/slides/ 与 ?modal_id=）
    try {
      var mId = location.pathname.match(/\/(?:video|note|slides)\/(\d{15,22})/);
      if (mId) state.awemeId = mId[1];
      if (!state.awemeId && location.search) {
        var qId = location.search.match(/[?&]modal_id=(\d{15,22})/);
        if (qId) state.awemeId = qId[1];
      }
    } catch (e) {}

    // 2. 立即扫描页面内嵌的 _ROUTER_DATA / RENDER_DATA
    function scanWindowGlobals() {
      try { if (window._ROUTER_DATA) deepInspect(window._ROUTER_DATA); } catch (e) {}
      try {
        var el = document.getElementById("RENDER_DATA");
        if (el && el.textContent) {
          deepInspect(JSON.parse(decodeURIComponent(el.textContent)));
        }
      } catch (e) {}
    }

    // 3. 被动监听浏览器自身带签名的 fetch / XHR 响应（零反爬风险，自动捕获视频详情与全部评论区图片/视频！）
    var WATCH_RE = /\/(aweme\/v\d+\/(?:web\/)?(?:aweme\/detail|comment\/list|feed|tab\/feed)|web\/api\/v\d+\/(?:aweme\/iteminfo|comment\/list))/i;

    if (window.fetch) {
      var origFetch = window.fetch;
      window.fetch = function () {
        var reqArg = arguments[0];
        var reqUrl = typeof reqArg === "string" ? reqArg : (reqArg && reqArg.url ? reqArg.url : "");
        return origFetch.apply(this, arguments).then(function (resp) {
          try {
            if (WATCH_RE.test(reqUrl)) {
              resp.clone().json().then(deepInspect).catch(function () {});
            }
          } catch (e) {}
          return resp;
        });
      };
    }

    if (window.XMLHttpRequest) {
      var origOpen = XMLHttpRequest.prototype.open;
      var origSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (method, url) {
        this.__srUrl = String(url || "");
        return origOpen.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function () {
        if (this.__srUrl && WATCH_RE.test(this.__srUrl)) {
          this.addEventListener("load", function () {
            try {
              if (this.responseText) deepInspect(JSON.parse(this.responseText));
            } catch (e) {}
          });
        }
        return origSend.apply(this, arguments);
      };
    }

    // 4. DOM 兜底扫描（抓取当前页面已渲染的 <video> 与评论区图片/视频元素）
    function scanDomMedia() {
      try {
        var vids = document.querySelectorAll("video");
        for (var i = 0; i < vids.length; i++) {
          var v = vids[i];
          var src = v.currentSrc || v.src || "";
          if (!src || src.indexOf("blob:") === 0) {
            var sEl = v.querySelector("source[src]");
            if (sEl) src = sEl.getAttribute("src") || "";
          }
          if (src && /^https?:\/\//i.test(src)) {
            var clean = stripWatermark(src);
            var inComment = !!(v.closest && v.closest("[class*='comment'],[class*='Comment'],[data-e2e*='comment']"));
            if (inComment) {
              addUnique(state.comments, { kind: "c_video", url: clean, videoUrl: clean, user: "评论区视频", text: "页面实时捕获", label: "评论区视频" });
            } else if (!state.videos.length) {
              addUnique(state.videos, { kind: "video_dom", url: clean, cover: v.poster || "", label: "页面无水印视频流" });
            }
          }
        }
        var cImgs = document.querySelectorAll("[class*='comment'] img,[class*='Comment'] img,[data-e2e*='comment'] img");
        for (var j = 0; j < cImgs.length; j++) {
          var im = cImgs[j];
          var isrc = im.currentSrc || im.src || "";
          if (!isrc || !/^https?:\/\//i.test(isrc)) continue;
          if (/avatar|aweme-avatar|head|icon|emoji/i.test(isrc)) continue;
          var rect = im.getBoundingClientRect();
          if (rect.width >= 56 && rect.height >= 56) {
            addUnique(state.comments, { kind: "c_img", url: toHttps(isrc), user: "评论区图片", text: "页面实时捕获", label: "评论区图片" });
          }
        }
      } catch (e) {}
    }

    function escapeHtml(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function copyText(txt, btn) {
      var ok = function () {
        if (!btn) return;
        var old = btn.textContent;
        btn.textContent = "已复制";
        setTimeout(function () { btn.textContent = old; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(ok).catch(function () { fallbackCopy(txt, ok); });
      } else {
        fallbackCopy(txt, ok);
      }
    }

    function fallbackCopy(txt, cb) {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      cb();
    }

    function downloadFile(url, filename, btn) {
      if (btn) {
        btn.disabled = true;
        btn.textContent = "拉取中...";
      }
      var isImg = /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(filename || url);
      var mime = isImg ? "image/jpeg" : "video/mp4";
      fetch(url, { mode: "cors" })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.blob();
        })
        .then(function (blob) {
          // 1. iOS Edge / Safari 优先唤起原生分享面板 -> 点「存储视频 / 存储图像」直接进相册！
          try {
            var file = new File([blob], filename || (isImg ? "douyin.jpg" : "douyin.mp4"), { type: blob.type || mime });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              if (btn) { btn.disabled = false; btn.textContent = "📲 呼出存相册"; }
              return navigator.share({ files: [file], title: filename || "无水印保存" }).catch(function () {});
            }
          } catch (e) {}
          // 2. 兜底触发 blob 下载
          var bUrl = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = bUrl;
          a.download = filename || "douyin_media.mp4";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(bUrl); }, 8000);
          if (btn) { btn.disabled = false; btn.textContent = "已触发下载"; }
        })
        .catch(function () {
          // 跨域 CDN 拒绝直接拉流时，自动复制直链并提示（Edge 内若跳播放页请点右下角 ≡ -> 分享 -> 存储到文件，或回「工具箱 dy.html」点直接下载！）
          copyText(url, null);
          if (btn) { btn.disabled = false; btn.textContent = "已复制直链(点工具箱直下)"; }
          window.open(url, "_blank");
        });
    }

    var fab, mask, bodyEl, tabMain, tabComment;
    var renderTimer = 0;

    function scheduleRender() {
      if (renderTimer) return;
      renderTimer = setTimeout(function () {
        renderTimer = 0;
        renderUi();
      }, 180);
    }

    function ensureUi() {
      if (fab || !document.body) return;
      fab = document.createElement("div");
      fab.id = "sr-dy-fab";
      fab.innerHTML = '<span>⬇️ 无水印保存</span><span class="sr-badge">0</span>';
      fab.addEventListener("click", function () {
        scanWindowGlobals();
        scanDomMedia();
        renderUi();
        mask.classList.add("open");
      });

      mask = document.createElement("div");
      mask.id = "sr-dy-mask";
      mask.innerHTML =
        '<div id="sr-dy-sheet">' +
          '<div class="sr-hd"><h3>🎬 抖音无水印原画 & 评论区保存</h3><button class="sr-close" type="button">×</button></div>' +
          '<div class="sr-tabs">' +
            '<button class="sr-tab on" data-tab="main" type="button">主视频 / 图集</button>' +
            '<button class="sr-tab" data-tab="comment" type="button">💬 评论区图/视频</button>' +
          '</div>' +
          '<div class="sr-body"></div>' +
        '</div>';

      mask.addEventListener("click", function (e) {
        if (e.target === mask || e.target.classList.contains("sr-close")) {
          mask.classList.remove("open");
        }
      });
      tabMain = mask.querySelector('[data-tab="main"]');
      tabComment = mask.querySelector('[data-tab="comment"]');
      bodyEl = mask.querySelector(".sr-body");

      tabMain.addEventListener("click", function () { state.activeTab = "main"; renderUi(); });
      tabComment.addEventListener("click", function () { state.activeTab = "comment"; scanDomMedia(); renderUi(); });

      document.body.appendChild(fab);
      document.body.appendChild(mask);
    }

    function bindActions(container) {
      var dls = container.querySelectorAll("[data-dl]");
      for (var i = 0; i < dls.length; i++) {
        dls[i].addEventListener("click", function () {
          downloadFile(this.getAttribute("data-dl"), this.getAttribute("data-fn") || "douyin_media", this);
        });
      }
      var cps = container.querySelectorAll("[data-cp]");
      for (var j = 0; j < cps.length; j++) {
        cps[j].addEventListener("click", function () {
          copyText(this.getAttribute("data-cp"), this);
        });
      }
    }

    function renderUi() {
      ensureUi();
      if (!fab || !bodyEl) return;

      var mainCount = state.videos.length + state.images.length + state.audios.length;
      var comCount = state.comments.length;
      fab.querySelector(".sr-badge").textContent = String(mainCount + comCount);
      tabMain.textContent = "主视频/图集 (" + mainCount + ")";
      tabComment.textContent = "💬 评论区 (" + comCount + ")";
      tabMain.className = "sr-tab" + (state.activeTab === "main" ? " on" : "");
      tabComment.className = "sr-tab" + (state.activeTab === "comment" ? " on" : "");

      var html = "";
      if (state.activeTab === "main") {
        if (state.desc || state.author) {
          html += '<div class="sr-card"><div class="sr-title">' + escapeHtml(state.author ? "@" + state.author : "抖音作品") + '</div><div class="sr-meta">' + escapeHtml(state.desc) + '</div></div>';
        }
        html += '<div class="sr-tip">💡 <b>iPhone 存相册最快姿势（Edge / Safari 通用）：</b>点「直接打开原片」会在新页播放无水印视频/原图，点底部共享图标 → <b>存储视频</b>（或长按图片 → <b>存储到照片</b>），100% 原画无水印！</div>';

        for (var vi = 0; vi < state.videos.length; vi++) {
          var v = state.videos[vi];
          html += '<div class="sr-card">' +
            '<div class="sr-title">🎬 ' + escapeHtml(v.label) + '</div>' +
            (v.cover ? '<img class="sr-preview" src="' + escapeHtml(v.cover) + '" alt="封面"/>' : '') +
            '<div class="sr-row">' +
              '<a class="sr-btn pink" href="' + escapeHtml(v.url) + '" target="_blank" rel="noopener">直接打开原片</a>' +
              '<button class="sr-btn" type="button" data-dl="' + escapeHtml(v.url) + '" data-fn="douyin_' + (state.awemeId || "video") + '.mp4">下载文件</button>' +
              '<button class="sr-btn gray" type="button" data-cp="' + escapeHtml(v.url) + '">复制直链</button>' +
            '</div></div>';
        }

        if (state.images.length) {
          html += '<div class="sr-grid">';
          for (var ii = 0; ii < state.images.length; ii++) {
            var im = state.images[ii];
            html += '<div class="sr-card">' +
              '<img class="sr-preview" style="max-height:150px;" src="' + escapeHtml(im.url) + '" alt="原图"/>' +
              '<div class="sr-meta">' + escapeHtml(im.label) + '</div>' +
              '<div class="sr-row">' +
                '<a class="sr-btn pink" href="' + escapeHtml(im.url) + '" target="_blank" rel="noopener">存原图</a>' +
                (im.liveUrl ? '<a class="sr-btn green" href="' + escapeHtml(im.liveUrl) + '" target="_blank" rel="noopener">存实况视频</a>' : '') +
              '</div></div>';
          }
          html += '</div>';
        }

        for (var ai = 0; ai < state.audios.length; ai++) {
          var au = state.audios[ai];
          html += '<div class="sr-card">' +
            '<div class="sr-title">🎵 ' + escapeHtml(au.label) + '</div>' +
            '<div class="sr-row">' +
              '<a class="sr-btn green" href="' + escapeHtml(au.url) + '" target="_blank" rel="noopener">打开原声</a>' +
              '<button class="sr-btn gray" type="button" data-cp="' + escapeHtml(au.url) + '">复制链接</button>' +
            '</div></div>';
        }

        if (!mainCount) {
          html += '<div class="sr-empty">正在等待页面加载作品数据…<br/>若刚进入页面，请稍等 1 秒或先点一下播放再打开本面板。</div>';
        }
      } else {
        var isSharePage = /iesdouyin\.com|m\.douyin\.com/i.test(location.hostname);
        if (isSharePage && state.awemeId) {
          var webUrl = "https://www.douyin.com/video/" + encodeURIComponent(state.awemeId);
          html += '<div class="sr-tip">💬 <b>如何抓完整评论区图片 & 评论区视频：</b><br/>抖音手机分享页默认折叠了评论区。点下方按钮会自动以桌面网页版打开（Edge / Safari 均无需手动切换桌面版），往下滑刷一下评论，所有评论原图、实况图、评论视频和动图都会自动收进这里！<div style="margin-top:8px;"><a class="sr-btn pink" href="' + webUrl + '">前往网页版抓评论区素材 →</a></div></div>';
        } else {
          html += '<div class="sr-tip">💬 往下滑动页面评论区，只要刷到带图、带实况或带视频的评论，都会自动抓取到这里，点一下就能原画保存！</div>';
        }

        for (var ci = 0; ci < state.comments.length; ci++) {
          var cm = state.comments[ci];
          html += '<div class="sr-card">' +
            '<div class="sr-title">' + escapeHtml(cm.label) + ' · ' + escapeHtml(cm.user) + '</div>' +
            (cm.text ? '<div class="sr-meta">' + escapeHtml(cm.text) + '</div>' : '') +
            (cm.kind === "c_video"
              ? (cm.cover ? '<img class="sr-preview" src="' + escapeHtml(cm.cover) + '" alt="评论视频"/>' : '')
              : '<img class="sr-preview" style="max-height:170px;" src="' + escapeHtml(cm.url) + '" alt="评论图片"/>') +
            '<div class="sr-row">' +
              (cm.videoUrl
                ? '<a class="sr-btn pink" href="' + escapeHtml(cm.videoUrl) + '" target="_blank" rel="noopener">保存评论视频</a>'
                : '<a class="sr-btn pink" href="' + escapeHtml(cm.url) + '" target="_blank" rel="noopener">打开存原图</a>') +
              (cm.kind === "c_live"
                ? '<a class="sr-btn green" href="' + escapeHtml(cm.url) + '" target="_blank" rel="noopener">另存静态原图</a>'
                : '') +
              '<button class="sr-btn gray" type="button" data-cp="' + escapeHtml(cm.videoUrl || cm.url) + '">复制直链</button>' +
            '</div></div>';
        }

        if (!comCount) {
          html += '<div class="sr-empty">暂未捕获到评论区图片或视频。<br/>在网页版往下滑开评论区，遇到带图/带视频的评论会自动出现在这里。</div>';
        }
      }

      bodyEl.innerHTML = html;
      bindActions(bodyEl);
    }

    function boot() {
      scanWindowGlobals();
      scanDomMedia();
      ensureUi();
      renderUi();
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
    setTimeout(function () { scanWindowGlobals(); scanDomMedia(); renderUi(); }, 1200);
    setTimeout(function () { scanDomMedia(); renderUi(); }, 3000);
  }).toString() + ")();";

  // 直接在 HTML 阶段关闭抖音分享页自动拉起 App 开关
  body = body
    .replace(/"isAutoOpenApp"\s*:\s*true/g, '"isAutoOpenApp":false')
    .replace(/"is_use_ulink"\s*:\s*true/g, '"is_use_ulink":false');

  var injected =
    '<style id="sr-dy-nowm-css">' + clientCss + "</style>" +
    '<script id="sr-dy-nowm-js">' + clientJs + "</script>";

  if (/<\/head>/i.test(body)) {
    body = body.replace(/<\/head>/i, function (m) { return injected + m; });
  } else if (/<\/body>/i.test(body)) {
    body = body.replace(/<\/body>/i, function (m) { return injected + m; });
  } else {
    body = injected + body;
  }

  var newHeaders = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (
      lh === "content-security-policy" ||
      lh === "content-security-policy-report-only" ||
      lh === "content-length" ||
      lh === "content-encoding" ||
      lh === "etag"
    ) {
      continue;
    }
    newHeaders[h] = headers[h];
  }

  $done({ headers: newHeaders, body: body });
})();
