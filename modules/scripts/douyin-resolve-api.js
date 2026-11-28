/**
 * 抖音短链后台静默解析 API (Shadowrocket 纯 JSC 原生版)
 * 拦截：https://tao3034636675-netizen.github.io/sr-launch/api/dy-resolve?url=...
 *
 * 彻底根治 iOS Universal Links 强跳抖音 App：
 * - v.douyin.com (AASA: /*) 和 m.douyin.com/share/video/* 在 iOS 浏览器直接跳转会被系统劫持强开抖音 App；
 * - 本脚本在 Shadowrocket 内部用 $httpClient.get 静默解开短链、拉取 www.iesdouyin.com 分享页并提取：
 *   1. 无水印最高码率 MP4 视频、图集原图、实况 LivePhoto 视频、背景原声；
 *   2. 两个绝不触发 Universal Links 的安全网页地址：
 *      - www.iesdouyin.com/share/{type}/{id}/
 *      - www.douyin.com/{type}/{id}（配合 douyin-web-req.js 自动切桌面 UA 刷完整评论区）
 * - 100% 纯 iOS JavaScriptCore 兼容（禁用 URL / URLSearchParams / TextDecoder / fetch）。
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
      var k = parts[i].slice(0, eq);
      if (k === name) {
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
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function parseAwemePayload(routerData, fallbackId, fallbackType) {
    var result = {
      ok: true,
      awemeId: fallbackId || "",
      kind: fallbackType || "video",
      desc: "",
      author: "",
      cover: "",
      videos: [],
      images: [],
      audios: [],
      shareUrl: "",
      webUrl: ""
    };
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
          if (pu) {
            pushUnique(result.videos, { url: pu, label: "无水印主视频 (Play直链)" });
          }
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
        if (mu) {
          pushUnique(result.audios, { url: mu, label: "背景原声：" + (aweme.music.title || "原声") });
        }
      }
    }

    if (result.awemeId) {
      var safeType = result.kind === "note" ? "note" : "video";
      // 注意：www.iesdouyin.com/share/video/* 与 www.douyin.com/video/* 均不在抖音 AASA Universal Links 中，绝不会跳 App！
      result.shareUrl = "https://www.iesdouyin.com/share/" + safeType + "/" + result.awemeId + "/";
      result.webUrl = "https://www.douyin.com/" + safeType + "/" + result.awemeId;
    }
    return result;
  }

  var targetUrl = getQueryParam(reqUrl, "url");
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    sendJson(400, { ok: false, error: "请先粘贴有效的抖音分享链接" });
    return;
  }

  var directInfo = extractIdAndType(targetUrl);
  function fetchSharePage(id, kind) {
    var safeKind = kind === "note" || kind === "slides" ? kind : "video";
    var shareTarget = "https://www.iesdouyin.com/share/" + safeKind + "/" + id + "/";
    $httpClient.get(
      {
        url: shareTarget,
        headers: {
          "User-Agent": UA,
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "zh-CN,zh;q=0.9"
        }
      },
      function (err, resp, data) {
        if (err || !data) {
          sendJson(200, {
            ok: true,
            awemeId: id,
            kind: safeKind,
            desc: "",
            author: "",
            cover: "",
            videos: [],
            images: [],
            audios: [],
            shareUrl: shareTarget,
            webUrl: "https://www.douyin.com/" + (safeKind === "note" ? "note" : "video") + "/" + id
          });
          return;
        }
        var routerData = extractRouterJson(data);
        var parsed = parseAwemePayload(routerData, id, safeKind);
        sendJson(200, parsed);
      }
    );
  }

  if (directInfo.id) {
    fetchSharePage(directInfo.id, directInfo.type);
    return;
  }

  // 解开 v.douyin.com 短链（在代理层完成，永不触发 iOS Universal Links 跳抖音 App！）
  $httpClient.get(
    {
      url: targetUrl,
      headers: {
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9"
      }
    },
    function (err, resp, data) {
      if (err) {
        sendJson(502, { ok: false, error: "短链解析超时，请重试：" + String(err) });
        return;
      }
      var loc = getHeaderCI(resp && resp.headers, "location");
      var info = extractIdAndType(loc || data || "");
      var routerData = extractRouterJson(data || "");

      if (routerData) {
        var parsed = parseAwemePayload(routerData, info.id, info.type);
        if (parsed.videos.length || parsed.images.length || !parsed.awemeId) {
          sendJson(200, parsed);
          return;
        }
        fetchSharePage(parsed.awemeId, parsed.kind);
        return;
      }

      if (info.id) {
        fetchSharePage(info.id, info.type);
        return;
      }

      sendJson(200, {
        ok: false,
        error: "未能在该链接中识别到抖音视频 ID（可能链接已失效或为主页链接）"
      });
    }
  );
})();
