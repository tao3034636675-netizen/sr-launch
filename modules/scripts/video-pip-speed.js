/**
 * 网页视频自由倍速 (0.75x~3x) + 一键 iPhone 画中画脚本 (Shadowrocket 纯 JSC 原生版)
 * 仅在检测到页面包含 <video> 时自动显示极简悬浮胶囊，无视频页面 0 视觉打扰。
 */
(function () {
  var rsp = typeof $response !== "undefined" ? $response : {};
  var headers = rsp.headers || {};
  var body = rsp.body;
  if (!body || typeof body !== "string" || body.length < 100) { $done({}); return; }

  var ct = "";
  for (var k in headers) {
    if (k.toLowerCase() === "content-type") { ct = String(headers[k] || ""); break; }
  }
  if (ct.toLowerCase().indexOf("text/html") === -1) { $done({}); return; }

  var css = [
    "#sr-vbar{position:fixed;right:12px;bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:2147483645;display:none;align-items:center;gap:5px;padding:6px 9px;border-radius:999px;background:rgba(15,23,42,0.84);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.18);box-shadow:0 6px 20px rgba(0,0,0,0.35);font-family:-apple-system,BlinkMacSystemFont,sans-serif;}",
    "#sr-vbar.show{display:flex;}",
    "#sr-vbar button{border:0;border-radius:999px;padding:5px 9px;font-size:12px;font-weight:700;color:#f8fafc;background:rgba(255,255,255,0.12);cursor:pointer;line-height:1;}",
    "#sr-vbar button.act{background:#2563eb;color:#fff;}"
  ].join("");

  var js = "(" + (function () {
    if (window.__SR_VIDEO_PIP__) return;
    window.__SR_VIDEO_PIP__ = true;
    var rates = [1, 1.25, 1.5, 2, 2.5, 3, 0.75];
    var rIdx = 0;
    var bar, btnRate, btnPip;

    function findMainVideo() {
      var vids = document.querySelectorAll("video");
      var best = null, bestArea = -1;
      for (var i = 0; i < vids.length; i++) {
        var v = vids[i];
        try {
          v.removeAttribute("disablepictureinpicture");
          v.disablePictureInPicture = false;
          v.setAttribute("playsinline", "true");
          v.setAttribute("webkit-playsinline", "true");
        } catch (e) {}
        var rect = v.getBoundingClientRect();
        var area = rect.width * rect.height;
        if (!v.paused && area > 0) return v;
        if (area > bestArea) { bestArea = area; best = v; }
      }
      return best;
    }

    function ensureBar() {
      if (bar || !document.body) return;
      bar = document.createElement("div");
      bar.id = "sr-vbar";
      btnRate = document.createElement("button");
      btnRate.type = "button";
      btnRate.textContent = "⚡ 1x";
      btnRate.addEventListener("click", function () {
        var v = findMainVideo();
        if (!v) return;
        rIdx = (rIdx + 1) % rates.length;
        var r = rates[rIdx];
        v.playbackRate = r;
        btnRate.textContent = "⚡ " + r + "x";
        btnRate.className = r === 1 ? "" : "act";
      });

      btnPip = document.createElement("button");
      btnPip.type = "button";
      btnPip.textContent = "📺 画中画";
      btnPip.addEventListener("click", function () {
        var v = findMainVideo();
        if (!v) return;
        try {
          v.removeAttribute("disablepictureinpicture");
          v.disablePictureInPicture = false;
          if (typeof v.webkitSetPresentationMode === "function") {
            v.webkitSetPresentationMode(v.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture");
          } else if (document.pictureInPictureElement) {
            document.exitPictureInPicture();
          } else if (typeof v.requestPictureInPicture === "function") {
            v.requestPictureInPicture();
          }
        } catch (e) {}
      });

      bar.appendChild(btnRate);
      bar.appendChild(btnPip);
      document.body.appendChild(bar);
    }

    function check() {
      var v = findMainVideo();
      if (v) {
        ensureBar();
        if (bar) bar.classList.add("show");
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", check);
    } else {
      check();
    }
    setInterval(check, 2000);
  }).toString() + ")();";

  var injected = '<style id="sr-vbar-css">' + css + "</style><script id=\"sr-vbar-js\">" + js + "</script>";
  if (/<\/head>/i.test(body)) {
    body = body.replace(/<\/head>/i, function (m) { return injected + m; });
  } else {
    body = injected + body;
  }

  var newHeaders = {};
  for (var h in headers) {
    var lh = h.toLowerCase();
    if (lh === "content-security-policy" || lh === "content-security-policy-report-only" || lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
    newHeaders[h] = headers[h];
  }
  $done({ headers: newHeaders, body: body });
})();
