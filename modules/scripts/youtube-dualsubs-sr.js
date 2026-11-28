/**
 * YouTube 中英双语字幕响应合成脚本 (Shadowrocket 纯 JSC 原生版 v2)
 *
 * 核心特性：
 * - 100% 纯原生 JavaScriptCore 实现（零 new URL / 零 URLSearchParams / 零 TextDecoder / 零 WebView API），
 *   彻底解决 DualSubs v1.6.0 因缺少 engine=webview 在小火箭崩溃的问题！
 * - 仅监听 (www|m).youtube.com/api/timedtext，与 Maasea youtube.response.js (youtubei.googleapis.com) 零重叠！
 * - 外语视频（英/日/韩/法/德/西/俄等）打开 CC 字幕即自动合成「原文 + 简体中文」双语字幕；
 *   纯中文视频（lang=zh* 且非翻译请求）0ms 原样放行！
 * - 全面兼容 YouTube iOS App & Safari 全部 4 种字幕格式：
 *   1) srv3 XML (<timedtext format="3"><p><s>...</s></p></timedtext>，含自动生成 ASR 逐词字幕合并与 wp rc=1 修正)
 *   2) srv1 XML (<transcript><text start="..." dur="...">...</text></transcript>)
 *   3) json3 ({"events":[{"segs":[{"utf8":...}]}]})
 *   4) WEBVTT
 * - 并发分块批量翻译（\r 行对齐，每批 <= 1800 编码字节、最多 4 并发），
 *   主通道 translate.googleapis.com (gtx)，失败自动无缝回退 clients5.google.com，
 *   任意异常均平滑保留原文字幕绝不白屏/报错。
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var rsp = typeof $response !== "undefined" ? $response : {};
  var url = req.url || "";
  var body = rsp.body;

  if (!url || !body || typeof body !== "string" || body.length < 20) {
    $done({});
    return;
  }

  // 解析 Query 参数（纯 JS，绝不用 new URL）
  function getParam(u, name) {
    var qIdx = u.indexOf("?");
    if (qIdx === -1) return "";
    var parts = u.slice(qIdx + 1).split("&");
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      var eq = seg.indexOf("=");
      var k = eq === -1 ? seg : seg.slice(0, eq);
      if (k === name) {
        var v = eq === -1 ? "" : seg.slice(eq + 1);
        try {
          return decodeURIComponent(v.replace(/\+/g, " "));
        } catch (e) {
          return v;
        }
      }
    }
    return "";
  }

  var lang = getParam(url, "lang");
  var kind = getParam(url, "kind");
  var fmt = (getParam(url, "fmt") || getParam(url, "format") || "").toLowerCase();
  var targetLang = getParam(url, "_srds") || "zh-CN";
  var isAsr = kind === "asr";

  // 若原始字幕已是中文，且并非翻译为其他语言，则 0ms 原样放行
  if (/^zh(?:[-_]|$)/i.test(lang) && /^zh/i.test(targetLang)) {
    $done({});
    return;
  }

  // XML 实体编解码
  function decodeXml(str) {
    return String(str)
      .replace(/&#x([0-9a-fA-F]+);/g, function (_, hex) {
        return String.fromCharCode(parseInt(hex, 16));
      })
      .replace(/&#(\d+);/g, function (_, dec) {
        return String.fromCharCode(parseInt(dec, 10));
      })
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  }

  function encodeXml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cleanCueText(s) {
    return String(s || "")
      .replace(/\r\n/g, " ")
      .replace(/[\r\n]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  // 识别字幕格式
  var trimmed = body.replace(/^\uFEFF/, "").trim();
  var mode = "";
  if (fmt === "json3" || fmt === "json" || trimmed.charAt(0) === "{") {
    mode = "json3";
  } else if (trimmed.indexOf("WEBVTT") === 0 || fmt === "vtt" || fmt === "webvtt") {
    mode = "vtt";
  } else if (trimmed.indexOf("<timedtext") !== -1) {
    mode = "srv3";
  } else if (trimmed.indexOf("<transcript") !== -1 || trimmed.indexOf("<text") !== -1) {
    mode = "srv1";
  } else {
    $done({});
    return;
  }

  // ========== 并发批量 Google Translate 引擎（支持主备双线路） ==========
  function httpGet(targetUrl, headers, cb) {
    if (typeof $httpClient !== "undefined" && $httpClient.get) {
      $httpClient.get({ url: targetUrl, headers: headers, timeout: 8 }, function (err, resp, data) {
        if (err || !data) {
          cb(err || new Error("empty"), "");
          return;
        }
        var st = resp && (resp.status || resp.statusCode || 200);
        if (st >= 400) {
          cb(new Error("HTTP " + st), "");
          return;
        }
        cb(null, String(data));
      });
    } else {
      cb(new Error("no httpClient"), "");
    }
  }

  function parseGtx(raw) {
    var arr = JSON.parse(raw);
    if (!Array.isArray(arr) || !Array.isArray(arr[0])) return null;
    var out = "";
    for (var i = 0; i < arr[0].length; i++) {
      if (arr[0][i] && typeof arr[0][i][0] === "string") {
        out += arr[0][i][0];
      }
    }
    return out;
  }

  function parseClients5(raw) {
    var arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.length > 0) {
      if (Array.isArray(arr[0]) && typeof arr[0][0] === "string") return arr[0][0];
      if (typeof arr[0] === "string") return arr[0];
    }
    return null;
  }

  var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";

  function translateChunk(lines, done) {
    var joined = lines.join("\r");
    var q = encodeURIComponent(joined);
    var sl = lang ? lang.split(/[-_]/)[0].toLowerCase() : "auto";
    if (!/^[a-z]{2,3}$/.test(sl)) sl = "auto";
    var tl = encodeURIComponent(targetLang);

    var url1 = "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=" + sl + "&tl=" + tl + "&q=" + q;
    var url2 = "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=" + sl + "&tl=" + tl + "&q=" + q;

    function finish(text) {
      if (!text) {
        done(null);
        return;
      }
      var res = text.split(/\r/);
      if (res.length === lines.length) {
        done(res);
        return;
      }
      // 容错：部分情况下 Google 会把 \r 转为 \n
      var res2 = text.split(/\r?\n/);
      if (res2.length === lines.length) {
        done(res2);
        return;
      }
      // 长度仍有极小偏差时按位置对齐，不丢字幕
      var aligned = [];
      for (var i = 0; i < lines.length; i++) {
        aligned.push(res[i] !== undefined ? res[i].trim() : "");
      }
      done(aligned);
    }

    httpGet(url1, { Accept: "*/*", "User-Agent": UA, Referer: "https://translate.google.com" }, function (err, raw) {
      if (!err && raw) {
        try {
          var t1 = parseGtx(raw);
          if (t1) {
            finish(t1);
            return;
          }
        } catch (e) {}
      }
      // 主线路失败时自动切备用线路
      httpGet(url2, { Accept: "*/*", "User-Agent": UA }, function (err2, raw2) {
        if (!err2 && raw2) {
          try {
            var t2 = parseClients5(raw2);
            if (t2) {
              finish(t2);
              return;
            }
          } catch (e2) {}
        }
        done(null);
      });
    });
  }

  function translateAll(texts, onComplete) {
    if (!texts.length) {
      onComplete([]);
      return;
    }

    // 仅翻译非空且非纯符号/音乐符号的条目，同时去重减少请求量
    var uniqueMap = {};
    var uniqueList = [];
    for (var i = 0; i < texts.length; i++) {
      var t = texts[i];
      if (!t || /^[\s\[\]()♪♫\-—.,!?0-9]+$/.test(t)) continue;
      if (uniqueMap[t] === undefined) {
        uniqueMap[t] = uniqueList.length;
        uniqueList.push(t);
      }
    }

    if (!uniqueList.length) {
      onComplete(new Array(texts.length));
      return;
    }

    // 按编码后长度 <= 1800 字节 / 每批最多 32 条切块，避免 GET URL 超长
    var chunks = [];
    var cur = [];
    var curLen = 0;
    for (var j = 0; j < uniqueList.length; j++) {
      var item = uniqueList[j];
      var encLen = encodeURIComponent(item).length + 4;
      if (cur.length > 0 && (curLen + encLen > 1800 || cur.length >= 32)) {
        chunks.push(cur);
        cur = [];
        curLen = 0;
      }
      cur.push(item);
      curLen += encLen;
    }
    if (cur.length > 0) chunks.push(cur);

    // 限制超长视频最多并发 4 批，总批数上限 24 批（覆盖约 40 分钟以上视频，防 15s 脚本超时）
    var maxChunks = Math.min(chunks.length, 24);
    var results = new Array(uniqueList.length);
    var chunkOffsets = [];
    var off = 0;
    for (var c = 0; c < maxChunks; c++) {
      chunkOffsets.push(off);
      off += chunks[c].length;
    }

    var nextIdx = 0;
    var finished = 0;
    var concurrency = Math.min(4, maxChunks);

    function runNext() {
      if (nextIdx >= maxChunks) return;
      var myIdx = nextIdx++;
      var myChunk = chunks[myIdx];
      var myOff = chunkOffsets[myIdx];
      translateChunk(myChunk, function (translated) {
        if (translated && translated.length) {
          for (var k = 0; k < myChunk.length; k++) {
            results[myOff + k] = (translated[k] || "").trim();
          }
        }
        finished++;
        if (finished >= maxChunks) {
          var finalArr = new Array(texts.length);
          for (var m = 0; m < texts.length; m++) {
            var idx = uniqueMap[texts[m]];
            finalArr[m] = idx !== undefined && results[idx] ? results[idx] : "";
          }
          onComplete(finalArr);
        } else {
          runNext();
        }
      });
    }

    for (var w = 0; w < concurrency; w++) {
      runNext();
    }
  }

  function mergeBilingual(orig, trans) {
    if (!trans || trans === orig) return orig;
    return orig + "\n" + trans;
  }

  function finishBody(newBody) {
    var headers = {};
    var srcHeaders = rsp.headers || {};
    for (var h in srcHeaders) {
      var lh = h.toLowerCase();
      if (lh === "content-length" || lh === "content-encoding" || lh === "etag") continue;
      headers[h] = srcHeaders[h];
    }
    $done({ headers: headers, body: newBody });
  }

  // ========== 格式 1：json3 ==========
  if (mode === "json3") {
    var jObj;
    try {
      jObj = JSON.parse(trimmed);
    } catch (e) {
      $done({});
      return;
    }
    if (!jObj || !Array.isArray(jObj.events) || !jObj.events.length) {
      $done({});
      return;
    }
    var jIndices = [];
    var jTexts = [];
    for (var ei = 0; ei < jObj.events.length; ei++) {
      var ev = jObj.events[ei];
      if (!ev || !Array.isArray(ev.segs) || !ev.segs.length) continue;
      var combined = "";
      for (var si = 0; si < ev.segs.length; si++) {
        if (ev.segs[si] && typeof ev.segs[si].utf8 === "string") {
          combined += ev.segs[si].utf8;
        }
      }
      var clean = cleanCueText(combined);
      if (!clean) continue;
      jIndices.push(ei);
      jTexts.push(clean);
    }
    if (!jTexts.length) {
      $done({});
      return;
    }
    translateAll(jTexts, function (trans) {
      for (var i = 0; i < jIndices.length; i++) {
        var ev = jObj.events[jIndices[i]];
        var merged = mergeBilingual(jTexts[i], trans[i]);
        ev.segs = [{ utf8: merged }];
        if (isAsr && ev.wWinId !== undefined) {
          delete ev.wWinId;
        }
      }
      finishBody(JSON.stringify(jObj));
    });
    return;
  }

  // ========== 格式 2：srv3 XML (<timedtext format="3">) ==========
  if (mode === "srv3") {
    var pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
    var pMatches = [];
    var pTexts = [];
    var m;
    while ((m = pRe.exec(body)) !== null) {
      var attrs = m[1] || "";
      var inner = m[2] || "";
      var plain = "";
      if (/<s\b/i.test(inner)) {
        var sRe = /<s\b[^>]*>([\s\S]*?)<\/s>/gi;
        var sm;
        while ((sm = sRe.exec(inner)) !== null) {
          plain += decodeXml(sm[1]);
        }
      } else {
        plain = decodeXml(inner.replace(/<[^>]+>/g, ""));
      }
      var cleaned = cleanCueText(plain);
      if (!cleaned) continue;
      pMatches.push({
        start: m.index,
        end: m.index + m[0].length,
        attrs: attrs,
        orig: cleaned
      });
      pTexts.push(cleaned);
    }

    if (!pTexts.length) {
      $done({});
      return;
    }

    translateAll(pTexts, function (trans) {
      var out = "";
      var cursor = 0;
      for (var i = 0; i < pMatches.length; i++) {
        var pm = pMatches[i];
        out += body.slice(cursor, pm.start);
        var merged = mergeBilingual(pm.orig, trans[i]);
        // 对 ASR 字幕移除 a="1" 避免叠加换行错乱，同时输出清晰双行文本
        var attrs = pm.attrs;
        if (isAsr) {
          attrs = attrs.replace(/\s+a="1"/g, "");
        }
        out += "<p" + attrs + ">" + encodeXml(merged).replace(/\n/g, "&#10;") + "</p>";
        cursor = pm.end;
      }
      out += body.slice(cursor);

      // 对 ASR 字幕修正 <wp ... rc="..."/> 防止 iOS 播放器裁切第二行双语字幕
      if (isAsr) {
        out = out.replace(/(<wp\b[^>]*\bid="1"[^>]*?)(\/?>)/i, function (full, pre, end) {
          if (/\brc="/i.test(pre)) {
            return pre.replace(/\brc="[^"]*"/i, 'rc="1"') + end;
          }
          return pre + ' rc="1"' + end;
        });
      }

      finishBody(out);
    });
    return;
  }

  // ========== 格式 3：srv1 XML (<transcript><text>) ==========
  if (mode === "srv1") {
    var tRe = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
    var tMatches = [];
    var tTexts = [];
    var tm;
    while ((tm = tRe.exec(body)) !== null) {
      var tClean = cleanCueText(decodeXml(tm[2]));
      if (!tClean) continue;
      tMatches.push({
        start: tm.index,
        end: tm.index + tm[0].length,
        attrs: tm[1] || "",
        orig: tClean
      });
      tTexts.push(tClean);
    }
    if (!tTexts.length) {
      $done({});
      return;
    }
    translateAll(tTexts, function (trans) {
      var out = "";
      var cursor = 0;
      for (var i = 0; i < tMatches.length; i++) {
        var item = tMatches[i];
        out += body.slice(cursor, item.start);
        var merged = mergeBilingual(item.orig, trans[i]);
        out += "<text" + item.attrs + ">" + encodeXml(merged).replace(/\n/g, "&#10;") + "</text>";
        cursor = item.end;
      }
      out += body.slice(cursor);
      finishBody(out);
    });
    return;
  }

  // ========== 格式 4：WEBVTT ==========
  if (mode === "vtt") {
    var blocks = body.split(/\r?\n\r?\n/);
    var vIndices = [];
    var vTexts = [];
    var vHeaders = [];
    for (var bi = 0; bi < blocks.length; bi++) {
      var bLines = blocks[bi].split(/\r?\n/);
      var timeIdx = -1;
      for (var li = 0; li < bLines.length; li++) {
        if (bLines[li].indexOf("-->") !== -1) {
          timeIdx = li;
          break;
        }
      }
      if (timeIdx === -1 || timeIdx + 1 >= bLines.length) continue;
      var cueRaw = bLines.slice(timeIdx + 1).join(" ").replace(/<[^>]+>/g, "");
      var cueClean = cleanCueText(decodeXml(cueRaw));
      if (!cueClean) continue;
      vIndices.push(bi);
      vHeaders.push(bLines.slice(0, timeIdx + 1).join("\n"));
      vTexts.push(cueClean);
    }
    if (!vTexts.length) {
      $done({});
      return;
    }
    translateAll(vTexts, function (trans) {
      for (var i = 0; i < vIndices.length; i++) {
        var merged = mergeBilingual(vTexts[i], trans[i]);
        blocks[vIndices[i]] = vHeaders[i] + "\n" + merged;
      }
      finishBody(blocks.join("\n\n"));
    });
    return;
  }

  $done({});
})();
