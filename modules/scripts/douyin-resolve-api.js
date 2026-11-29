/**
 * 全网无水印后台静默解析 API (抖音 / 小红书 / B站 / 推特X · Shadowrocket 纯 JSC 原生版)
 * 拦截：https://tao3034636675-netizen.github.io/sr-launch/api/dy-resolve?url=...
 *
 * 1. 彻底规避 iOS Universal Links 强跳 App（v.douyin.com / xhslink.com / b23.tv 均在代理内静默解开）；
 * 2. 支持四大平台原画无水印提取：
 *    - 抖音：1080P/4K 无水印视频、图集原图、实况 LivePhoto、背景原声 + 防跳 App 评论区网页直达
 *    - 小红书：无水印高清图集、实况视频、无水印主视频
 *    - B站：高清封面原图 + 无水印 HTML5 MP4 直链
 *    - 推特 / X：官方开源 FxTwitter JSON 接口提取 4K 无水印原图与最高码率 MP4/GIF
 * 3. 100% 纯 iOS JavaScriptCore 兼容（禁用 URL / URLSearchParams / TextDecoder / fetch）。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var reqUrl = String(req.url || "");
  var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1";

  function sendJson(status, obj) {
    $done({
      response: {
        status: status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*"
        },
        body: JSON.stringify(obj)
      }
    });
  }

  function getQueryParam(u, name) {
    var qIdx = u.indexOf("?");
    if (qIdx === -1) return "";
    var qs = u.slice(qIdx + 1).split("#")[0];
    var parts = qs.split("&");
    for (var i = 0; i < parts.length; i++) {
      var eq = parts[i].indexOf("=");
      if (eq === -1) continue;
      if (parts[i].slice(0, eq) === name) {
        try { return decodeURIComponent(parts[i].slice(eq + 1).replace(/\+/g, " ")); } catch (e) { return parts[i].slice(eq + 1); }
      }
    }
    return "";
  }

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

  function getHeaderCI(headers, name) {
    if (!headers || typeof headers !== "object") return "";
    var target = name.toLowerCase();
    for (var k in headers) {
      if (k.toLowerCase() === target) return String(headers[k] || "");
    }
    return "";
  }

  function makeEmpty(platform) {
    return {
      ok: true,
      platform: platform,
      awemeId: "",
      kind: "video",
      desc: "",
      author: "",
      cover: "",
      videos: [],
      images: [],
      audios: [],
      shareUrl: "",
      webUrl: ""
    };
  }

  // ==================== 1. 推特 / X 解析 (FxTwitter 公开 API) ====================
  function handleTwitter(url) {
    var m = url.match(/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)/i);
    if (!m) {
      sendJson(200, { ok: false, error: "未识别到推文 ID，请复制完整 X / Twitter 推文链接" });
      return;
    }
    var user = m[1];
    var tid = m[2];
    $httpClient.get(
      { url: "https://api.fxtwitter.com/" + user + "/status/" + tid, headers: { "User-Agent": UA } },
      function (err, resp, data) {
        if (err || !data) {
          sendJson(502, { ok: false, error: "X 推文解析失败，请确认海外节点已连通" });
          return;
        }
        try {
          var j = JSON.parse(data);
          var tw = j && j.tweet;
          if (!tw) {
            sendJson(200, { ok: false, error: "该推文不存在或受隐私保护无法公开访问" });
            return;
          }
          var out = makeEmpty("twitter");
          out.awemeId = tid;
          out.author = (tw.author && (tw.author.name || tw.author.screen_name)) || user;
          out.desc = tw.text || "";
          out.webUrl = "https://x.com/" + user + "/status/" + tid;
          var media = tw.media || {};
          if (Array.isArray(media.videos)) {
            for (var vi = 0; vi < media.videos.length; vi++) {
              var v = media.videos[vi];
              if (v && v.url) {
                if (!out.cover && v.thumbnail_url) out.cover = toHttps(v.thumbnail_url);
                out.videos.push({ url: toHttps(v.url), label: "X 原画视频 #" + (vi + 1) });
              }
            }
          }
          if (Array.isArray(media.photos)) {
            for (var pi = 0; pi < media.photos.length; pi++) {
              var p = media.photos[pi];
              if (p && p.url) {
                var orig = toHttps(p.url);
                if (orig.indexOf("pbs.twimg.com/media/") !== -1 && orig.indexOf("name=") === -1) {
                  orig += (orig.indexOf("?") === -1 ? "?" : "&") + "name=orig";
                }
                out.images.push({ index: pi + 1, url: orig, liveUrl: "", label: "X 4K 原图 #" + (pi + 1) });
              }
            }
          }
          sendJson(200, out);
        } catch (e) {
          sendJson(500, { ok: false, error: "X 推文数据解析异常" });
        }
      }
    );
  }

  // ==================== 2. B站 解析 (b23.tv + 官方公开 Web 接口) ====================
  function resolveBiliById(bvid, aid) {
    var q = bvid ? ("bvid=" + encodeURIComponent(bvid)) : ("aid=" + encodeURIComponent(aid));
    $httpClient.get(
      { url: "https://api.bilibili.com/x/web-interface/view?" + q, headers: { "User-Agent": UA, "Referer": "https://www.bilibili.com/" } },
      function (err, resp, data) {
        if (err || !data) {
          sendJson(502, { ok: false, error: "B站视频信息获取失败" });
          return;
        }
        try {
          var j = JSON.parse(data);
          var d = j && j.data;
          if (!d || !d.cid) {
            sendJson(200, { ok: false, error: "未找到该 B站视频（可能已下架或仅限大会员）" });
            return;
          }
          var out = makeEmpty("bilibili");
          out.awemeId = d.bvid || String(d.aid || "");
          out.author = (d.owner && d.owner.name) || "UP主";
          out.desc = d.title || "";
          out.cover = toHttps(d.pic || "");
          out.webUrl = "https://www.bilibili.com/video/" + out.awemeId;
          if (out.cover) {
            out.images.push({ index: 1, url: out.cover, liveUrl: "", label: "B站高清原图封面" });
          }
          var playApi = "https://api.bilibili.com/x/player/playurl?bvid=" + encodeURIComponent(d.bvid) + "&cid=" + d.cid + "&qn=64&fnval=1&platform=html5&high_quality=1";
          $httpClient.get(
            { url: playApi, headers: { "User-Agent": UA, "Referer": "https://www.bilibili.com/" } },
            function (e2, r2, d2) {
              try {
                var pj = JSON.parse(d2 || "{}");
                var durl = pj && pj.data && pj.data.durl;
                if (Array.isArray(durl) && durl.length && durl[0].url) {
                  out.videos.push({ url: toHttps(durl[0].url), label: "B站无水印高清 MP4", referer: "https://www.bilibili.com/" });
                }
              } catch (ex) {}
              sendJson(200, out);
            }
          );
        } catch (e) {
          sendJson(500, { ok: false, error: "B站数据解析异常" });
        }
      }
    );
  }

  function handleBilibili(url) {
    var bvM = url.match(/(BV[0-9A-Za-z]{10})/);
    if (bvM) { resolveBiliById(bvM[1], ""); return; }
    var avM = url.match(/\/av(\d+)/i);
    if (avM) { resolveBiliById("", avM[1]); return; }
    $httpClient.get({ url: url, headers: { "User-Agent": UA } }, function (err, resp, data) {
      var loc = getHeaderCI(resp && resp.headers, "location") || String(data || "");
      var bm = loc.match(/(BV[0-9A-Za-z]{10})/);
      if (bm) { resolveBiliById(bm[1], ""); return; }
      var am = loc.match(/\/av(\d+)/i);
      if (am) { resolveBiliById("", am[1]); return; }
      sendJson(200, { ok: false, error: "未能从 B站短链中提取到 BV 号" });
    });
  }

  // ==================== 3. 小红书 解析 (xhslink.com / xiaohongshu.com) ====================
  function parseXhsHtml(html, finalUrl) {
    var out = makeEmpty("xiaohongshu");
    var mId = String(finalUrl || "").match(/\/(?:explore|discovery\/item)\/([0-9a-f]{18,32})/i);
    if (mId) out.awemeId = mId[1];
    out.webUrl = finalUrl || "";

    var marker = "window.__INITIAL_STATE__=";
    var idx = html.indexOf(marker);
    if (idx !== -1) {
      var start = html.indexOf("{", idx);
      var end = html.indexOf("</script>", start);
      if (start !== -1 && end !== -1) {
        var raw = html.slice(start, end).trim().replace(/;$/, "").replace(/\bundefined\b/g, "null");
        try {
          var st = JSON.parse(raw);
          var noteMap = (st.note && st.note.noteDetailMap) || {};
          var note = null;
          for (var k in noteMap) {
            if (noteMap[k] && noteMap[k].note) { note = noteMap[k].note; break; }
          }
          if (!note && st.noteData && st.noteData.data && st.noteData.data.noteData) {
            note = st.noteData.data.noteData;
          }
          if (note) {
            out.awemeId = note.noteId || note.id || out.awemeId;
            out.author = (note.user && note.user.nickname) || "小红书作者";
            out.desc = ((note.title || "") + " " + (note.desc || "")).trim();
            if (note.video && note.video.media && note.video.media.stream) {
              var strm = note.video.media.stream;
              var list = (strm.h264 && strm.h264.length ? strm.h264 : (strm.h265 || []));
              if (list.length && list[0].masterUrl) {
                out.videos.push({ url: toHttps(list[0].masterUrl), label: "小红书无水印原画视频" });
              }
            }
            if (Array.isArray(note.imageList)) {
              for (var i = 0; i < note.imageList.length; i++) {
                var im = note.imageList[i];
                if (!im) continue;
                var iu = toHttps(im.urlDefault || im.url || (im.infoList && im.infoList[im.infoList.length - 1] && im.infoList[im.infoList.length - 1].url) || "");
                var lu = "";
                if (im.livePhoto && im.stream && im.stream.h264 && im.stream.h264[0] && im.stream.h264[0].masterUrl) {
                  lu = toHttps(im.stream.h264[0].masterUrl);
                }
                if (iu) {
                  if (!out.cover) out.cover = iu;
                  out.images.push({ index: i + 1, url: iu, liveUrl: lu, label: "小红书原图 #" + (i + 1) + (lu ? " (含实况)" : "") });
                }
              }
            }
          }
        } catch (e) {}
      }
    }
    return out;
  }

  function handleXhs(url) {
    $httpClient.get(
      { url: url, headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml" } },
      function (err, resp, data) {
        if (err) {
          sendJson(502, { ok: false, error: "小红书链接解析超时，请重试" });
          return;
        }
        var loc = getHeaderCI(resp && resp.headers, "location");
        if (loc && /^https?:\/\//i.test(loc) && (!data || data.length < 500)) {
          $httpClient.get({ url: loc, headers: { "User-Agent": UA, "Accept": "text/html" } }, function (e2, r2, d2) {
            sendJson(200, parseXhsHtml(String(d2 || ""), loc));
          });
          return;
        }
        sendJson(200, parseXhsHtml(String(data || ""), loc || url));
      }
    );
  }

  // ==================== 4. 抖音 解析 (v.douyin.com / iesdouyin.com / douyin.com) ====================
  function extractIdAndType(str) {
    var s = String(str || "");
    var m = s.match(/\/(?:share\/)?(video|note|slides)\/(\d{15,22})/i);
    if (m) return { type: m[1].toLowerCase(), id: m[2] };
    var q = s.match(/[?&]modal_id=(\d{15,22})/i);
    if (q) return { type: "video", id: q[1] };
    var itemM = s.match(/"(?:itemId|aweme_id|lastPath)"\s*:\s*"(\d{15,22})"/);
    if (itemM) return { type: "video", id: itemM[1] };
    return { type: "video", id: "" };
  }

  function extractRouterJson(html) {
    if (!html || typeof html !== "string") return null;
    var marker = "window._ROUTER_DATA";
    var idx = html.indexOf(marker);
    if (idx === -1) return null;
    var braceStart = html.indexOf("{", idx);
    if (braceStart === -1) return null;
    var scriptEnd = html.indexOf("</script>", braceStart);
    if (scriptEnd === -1) scriptEnd = html.length;
    var raw = html.slice(braceStart, scriptEnd).trim();
    if (raw.charAt(raw.length - 1) === ";") raw = raw.slice(0, -1).trim();
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function parseDouyinPayload(routerData, fallbackId, fallbackType) {
    var result = makeEmpty("douyin");
    result.awemeId = fallbackId || "";
    result.kind = fallbackType || "video";
    var seen = {};
    function pushUnique(arr, item) {
      if (!item || !item.url) return;
      var k = item.url.split("?")[0];
      if (seen[k]) return;
      seen[k] = 1;
      arr.push(item);
    }

    var aweme = null;
    if (routerData && routerData.loaderData) {
      for (var key in routerData.loaderData) {
        var val = routerData.loaderData[key];
        if (!val || typeof val !== "object") continue;
        if (!result.awemeId && val.itemId && /^\d{15,22}$/.test(String(val.itemId))) {
          result.awemeId = String(val.itemId);
        }
        var resObj = val.videoInfoRes || val.noteInfoRes;
        if (resObj && Array.isArray(resObj.item_list) && resObj.item_list.length) {
          aweme = resObj.item_list[0];
          if (val.noteInfoRes || key.indexOf("note") !== -1) result.kind = "note";
          break;
        }
        if (val.awemeDetail && typeof val.awemeDetail === "object") {
          aweme = val.awemeDetail;
          break;
        }
      }
    }

    if (aweme) {
      if (aweme.aweme_id) result.awemeId = String(aweme.aweme_id);
      if (aweme.desc) result.desc = String(aweme.desc);
      if (aweme.author && aweme.author.nickname) result.author = String(aweme.author.nickname);
      if (aweme.video && aweme.video.cover && aweme.video.cover.url_list) {
        result.cover = pickBestUrl(aweme.video.cover.url_list, false);
      }

      if (Array.isArray(aweme.images) && aweme.images.length) {
        result.kind = "note";
        for (var i = 0; i < aweme.images.length; i++) {
          var img = aweme.images[i];
          if (!img) continue;
          var imgUrl = pickBestUrl(img.url_list || img.download_url_list || [], true);
          var liveUrl = "";
          if (img.video && img.video.play_addr && img.video.play_addr.url_list) {
            liveUrl = stripWatermark(pickBestUrl(img.video.play_addr.url_list, false));
          }
          if (imgUrl) {
            pushUnique(result.images, {
              index: i + 1,
              url: imgUrl,
              liveUrl: liveUrl,
              label: "图集第 " + (i + 1) + " 张" + (liveUrl ? " (含实况视频)" : "")
            });
          }
        }
      }

      if (aweme.video) {
        var v = aweme.video;
        if (Array.isArray(v.bit_rate) && v.bit_rate.length) {
          var sorted = v.bit_rate.slice().sort(function (a, b) {
            return ((b && b.bit_rate) || 0) - ((a && a.bit_rate) || 0);
          });
          for (var bi = 0; bi < Math.min(sorted.length, 2); bi++) {
            var br = sorted[bi];
            if (br && br.play_addr && br.play_addr.url_list) {
              var bu = stripWatermark(pickBestUrl(br.play_addr.url_list, false));
              if (bu) {
                pushUnique(result.videos, {
                  url: bu,
                  label: "无水印原画视频 (" + (br.gear_name || "高清") + ")"
                });
              }
            }
          }
        }
        if (v.play_addr && v.play_addr.url_list) {
          var pu = stripWatermark(pickBestUrl(v.play_addr.url_list, false));
          if (pu) pushUnique(result.videos, { url: pu, label: "无水印主视频 (Play直链)" });
        }
        var vid = (v.play_addr && v.play_addr.uri) || (v.play_addr_h264 && v.play_addr_h264.uri) || "";
        if (vid && /^[a-zA-Z0-9_-]{12,}$/.test(vid)) {
          pushUnique(result.videos, {
            url: "https://aweme.snssdk.com/aweme/v1/play/?video_id=" + encodeURIComponent(vid) + "&ratio=1080p&line=0",
            label: "无水印 1080P 备用直链"
          });
        }
      }

      if (aweme.music && aweme.music.play_url && aweme.music.play_url.url_list) {
        var mu = pickBestUrl(aweme.music.play_url.url_list, false);
        if (mu) pushUnique(result.audios, { url: mu, label: "背景原声：" + (aweme.music.title || "原声") });
      }
    }

    if (result.awemeId) {
      var safeType = result.kind === "note" ? "note" : "video";
      result.shareUrl = "https://www.iesdouyin.com/share/" + safeType + "/" + result.awemeId + "/";
      result.webUrl = "https://www.douyin.com/" + safeType + "/" + result.awemeId;
    }
    return result;
  }

  function handleDouyin(targetUrl) {
    var directInfo = extractIdAndType(targetUrl);
    function fetchSharePage(id, kind) {
      var safeKind = kind === "note" || kind === "slides" ? kind : "video";
      var shareTarget = "https://www.iesdouyin.com/share/" + safeKind + "/" + id + "/";
      $httpClient.get(
        { url: shareTarget, headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml", "Accept-Language": "zh-CN,zh;q=0.9" } },
        function (err, resp, data) {
          if (err || !data) {
            var fallback = makeEmpty("douyin");
            fallback.awemeId = id;
            fallback.kind = safeKind;
            fallback.shareUrl = shareTarget;
            fallback.webUrl = "https://www.douyin.com/" + (safeKind === "note" ? "note" : "video") + "/" + id;
            sendJson(200, fallback);
            return;
          }
          sendJson(200, parseDouyinPayload(extractRouterJson(data), id, safeKind));
        }
      );
    }

    if (directInfo.id) { fetchSharePage(directInfo.id, directInfo.type); return; }

    $httpClient.get(
      { url: targetUrl, headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml", "Accept-Language": "zh-CN,zh;q=0.9" } },
      function (err, resp, data) {
        if (err) {
          sendJson(502, { ok: false, error: "短链解析超时，请重试：" + String(err) });
          return;
        }
        var loc = getHeaderCI(resp && resp.headers, "location");
        var info = extractIdAndType(loc || data || "");
        var routerData = extractRouterJson(data || "");
        if (routerData) {
          var parsed = parseDouyinPayload(routerData, info.id, info.type);
          if (parsed.videos.length || parsed.images.length || !parsed.awemeId) {
            sendJson(200, parsed);
            return;
          }
          fetchSharePage(parsed.awemeId, parsed.kind);
          return;
        }
        if (info.id) { fetchSharePage(info.id, info.type); return; }
        sendJson(200, { ok: false, error: "未能识别到抖音视频 ID（请确认复制的是单个视频或图集链接）" });
      }
    );
  }

  // ==================== 路由分发 ====================
  var targetUrl = getQueryParam(reqUrl, "url");
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    sendJson(400, { ok: false, error: "请先粘贴有效的分享链接（支持抖音 / 小红书 / B站 / 推特X）" });
    return;
  }

  if (/(?:x\.com|twitter\.com)\//i.test(targetUrl)) {
    handleTwitter(targetUrl);
  } else if (/(?:b23\.tv|bilibili\.com)/i.test(targetUrl)) {
    handleBilibili(targetUrl);
  } else if (/(?:xhslink\.com|xiaohongshu\.com)/i.test(targetUrl)) {
    handleXhs(targetUrl);
  } else {
    handleDouyin(targetUrl);
  }
})();
