/**
 * URL 追踪参数清洗脚本 (http-request -> 302)
 * 基于 ClearURLs + 国内主流平台分享追踪参数审计：
 * - 严格仅处理 GET 网页浏览，跳过所有 /api/ /oauth /login /auth /pay /checkout 与静态文件
 * - 关键防误杀：完整保留小红书 xsec_token（否则笔记打不开）、保留 YouTube 视频时间戳 t
 * - 仅当确实清除了至少 1 个追踪参数时才返回 302，绝不发生死循环
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var url = req.url || "";
  var method = (req.method || "GET").toUpperCase();

  if (method !== "GET") {
    $done({});
    return;
  }

  var qIdx = url.indexOf("?");
  if (qIdx === -1) {
    $done({});
    return;
  }

  var base = url.slice(0, qIdx);
  if (
    /\/(api|oauth2?|login|signin|authorize|auth|callback|pay|checkout|sso|account|passport|captcha)(\/|$)/i.test(base) ||
    /\.(js|css|jpg|jpeg|png|webp|gif|svg|woff|woff2|ico|json|mp4|m3u8|ts)(\?|$)/i.test(base)
  ) {
    $done({});
    return;
  }

  var hostMatch = base.match(/^https?:\/\/([^\/]+)/i);
  var host = hostMatch ? hostMatch[1].toLowerCase() : "";

  var hashIdx = url.indexOf("#", qIdx);
  var query = hashIdx === -1 ? url.slice(qIdx + 1) : url.slice(qIdx + 1, hashIdx);
  var hash = hashIdx === -1 ? "" : url.slice(hashIdx);

  // 全站通用追踪参数
  var globalDrop = {
    utm_source: 1, utm_medium: 1, utm_campaign: 1, utm_term: 1, utm_content: 1, utm_id: 1, utm_name: 1,
    fbclid: 1, gclid: 1, dclid: 1, yclid: 1, msclkid: 1, mc_cid: 1, mc_eid: 1, igshid: 1, _hsenc: 1, _hsmi: 1,
    ref_src: 1, ref_url: 1
  };

  // 按站点精准剥离（绝不误杀其他站点同名业务参数！）
  var siteDrop = {};
  if (host.indexOf("bilibili.com") !== -1) {
    siteDrop = {
      spm_id_from: 1, vd_source: 1, buvid: 1, unique_k: 1, share_from: 1, share_medium: 1,
      share_plat: 1, share_session_id: 1, share_source: 1, share_tag: 1, from_spmid: 1,
      bbid: 1, is_story_h5: 1, mid: 1, up_id: 1, share_times: 1, plat_id: 1
    };
  } else if (host.indexOf("xiaohongshu.com") !== -1) {
    // 刻意保留 xsec_token，否则小红书网页版会报错无法查看笔记！
    siteDrop = {
      xsec_source: 1, xhsshare: 1, share_from_user_hidden: 1, author_share: 1,
      apptime: 1, share_id: 1, app_platform: 1, app_version: 1, share_channel: 1,
      type: 0
    };
  } else if (host.indexOf("taobao.com") !== -1 || host.indexOf("tmall.com") !== -1) {
    siteDrop = {
      spm: 1, scm: 1, ut_sk: 1, sourcetype: 1, suid: 1, shareuniqueid: 1,
      share_crt_v: 1, bxsign: 1, un: 1, sp_tk: 1, cpp: 1, shareurl: 1,
      short_name: 1, app: 1, tk: 1
    };
  } else if (host.indexOf("jd.com") !== -1) {
    siteDrop = { ad_od: 1, gx: 1, gxd: 1, cu: 1, wxa_abtest: 1, babelchannel: 1 };
  } else if (host === "x.com" || host === "twitter.com") {
    siteDrop = { s: 1, t: 1 };
  } else if (host.indexOf("youtube.com") !== -1 || host === "youtu.be") {
    // 刻意保留 t（视频起始秒数）、v、list、index
    siteDrop = { si: 1, pp: 1, feature: 1 };
  } else if (host.indexOf("reddit.com") !== -1) {
    siteDrop = { share_id: 1, rd_t: 1, correlation_id: 1 };
  }

  var pairs = query.split("&");
  var kept = [];
  var changed = false;

  for (var i = 0; i < pairs.length; i++) {
    var part = pairs[i];
    if (!part) continue;
    var eq = part.indexOf("=");
    var key = (eq === -1 ? part : part.slice(0, eq)).toLowerCase();
    if (globalDrop[key] || siteDrop[key] || key.indexOf("utm_") === 0) {
      changed = true;
      continue;
    }
    kept.push(part);
  }

  if (!changed) {
    $done({});
    return;
  }

  var cleanUrl = base + (kept.length > 0 ? "?" + kept.join("&") : "") + hash;
  if (cleanUrl === url) {
    $done({});
    return;
  }

  $done({
    response: {
      status: 302,
      headers: {
        Location: cleanUrl,
        "Cache-Control": "no-store"
      }
    }
  });
})();
