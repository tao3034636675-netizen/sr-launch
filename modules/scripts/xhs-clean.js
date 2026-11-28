/**
 * 小红书去广告 + 去水印原图/视频/实况 LivePhoto + 解锁保存与复制 (精简修复版)
 * 基于 fmz200 2026-06 方案深度重构与修复：
 * 1. 修复多处缺失 return 及空缓存 JSON.parse 崩溃
 * 2. 修复评论区同时存在 LivePhoto 与视频时，视频无水印分支被 else if 吞掉的 Bug
 * 3. 修复 !pictures?.length > 0 优先级 Bug，全部解析逻辑加 try/catch 兜底
 * 4. 清除海量全量 JSON console.log 与冗余 Env 框架，大幅降低 iOS 50MB 内存占用
 */
(function () {
  var req = typeof $request !== "undefined" ? $request : {};
  var rsp = typeof $response !== "undefined" ? $response : {};
  var url = req.url || "";
  var raw = rsp.body;

  if (!raw || typeof raw !== "string") {
    $done({});
    return;
  }

  var obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    $done({});
    return;
  }

  if (!obj || typeof obj !== "object") {
    $done({});
    return;
  }

  function storeGet(key) {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore.read) {
        return $persistentStore.read(key);
      }
      if (typeof $prefs !== "undefined" && $prefs.valueForKey) {
        return $prefs.valueForKey(key);
      }
    } catch (e) {}
    return null;
  }

  function storeSet(key, val) {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore.write) {
        $persistentStore.write(String(val), key);
      } else if (typeof $prefs !== "undefined" && $prefs.setValueForKey) {
        $prefs.setValueForKey(String(val), key);
      }
    } catch (e) {}
  }

  function safeParse(str, fallback) {
    if (!str) return fallback;
    try {
      return JSON.parse(str);
    } catch (e) {
      return fallback;
    }
  }

  function selectBestStream(h265List, h264List) {
    var sortStream = function (a, b) {
      var resA = (a.width || 0) * (a.height || 0);
      var resB = (b.width || 0) * (b.height || 0);
      if (resB !== resA) return resB - resA;
      return (b.avg_bitrate || 0) - (a.avg_bitrate || 0);
    };
    var pick = function (list) {
      if (!Array.isArray(list) || list.length === 0) return null;
      var valid = list.filter(function (v) { return v && v.master_url; }).sort(sortStream);
      return valid.length > 0 ? valid[0] : null;
    };
    return pick(h265List) || pick(h264List);
  }

  function imageEnhance(list) {
    if (!Array.isArray(list)) return list;
    try {
      var str = JSON.stringify(list);
      str = str.replace(/imageView2\/2\/w\/\d+\/format/g, "imageView2/2/w/2160/format");
      str = str.replace(/imageView2\/2\/h\/\d+\/format/g, "imageView2/2/h/2160/format");
      return JSON.parse(str);
    } catch (e) {
      return list;
    }
  }

  function stripRedId(node) {
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) stripRedId(node[i]);
    } else if (node && typeof node === "object") {
      if ("red_id" in node) {
        delete node.red_id;
      }
      var keys = Object.keys(node);
      for (var k = 0; k < keys.length; k++) {
        stripRedId(node[keys[k]]);
      }
    }
  }

  function fixCommentType(c) {
    if (!c || typeof c !== "object") return;
    if (c.comment_type === 3) c.comment_type = 2;
    if (c.media_source_type === 1) c.media_source_type = 0;
  }

  function extractLivePhotos(pictures, out) {
    if (!Array.isArray(pictures) || pictures.length === 0) return;
    for (var i = 0; i < pictures.length; i++) {
      var pic = pictures[i];
      if (pic && pic.video_id && pic.video_info) {
        var picObj = safeParse(pic.video_info, null);
        var best = picObj && picObj.stream ? selectBestStream(picObj.stream.h265, picObj.stream.h264) : null;
        if (best && best.master_url) {
          out.push({ videoId: pic.video_id, videoUrl: best.master_url });
        }
      }
    }
  }

  function dedupeByVideoId(arr) {
    var seen = {};
    var res = [];
    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (it && it.videoId && !seen[it.videoId]) {
        seen[it.videoId] = true;
        res.push(it);
      }
    }
    return res.slice(-120);
  }

  function unlockMediaSave(item) {
    if (!item || typeof item !== "object") return;
    if (item.media_save_config) {
      item.media_save_config.disable_save = false;
      item.media_save_config.disable_watermark = true;
      item.media_save_config.disable_weibo_cover = true;
    }
    if (Array.isArray(item.function_switch)) {
      for (var i = 0; i < item.function_switch.length; i++) {
        var sw = item.function_switch[i];
        if (sw && (sw.type === "image_download" || sw.type === "video_download")) {
          sw.enable = true;
          if (sw.reason) delete sw.reason;
        }
      }
    }
    if (item.share_info && Array.isArray(item.share_info.function_entries)) {
      var entries = item.share_info.function_entries;
      var hasDl = entries.some(function (e) { return e && e.type === "video_download"; });
      if (!hasDl) {
        entries.unshift({ type: "video_download" });
      }
    }
    if (Array.isArray(item.note_text_press_options)) {
      var hasCopy = item.note_text_press_options.some(function (o) { return o && o.key === "copy"; });
      if (!hasCopy) {
        item.note_text_press_options.push({ key: "copy", extra: "" });
      }
    }
    if (Array.isArray(item.hash_tag)) {
      item.hash_tag = item.hash_tag.filter(function (t) { return t && t.type !== "interact_vote"; });
    }
  }

  // 1. 搜索页净化
  if (url.indexOf("/search/banner_list") !== -1) {
    obj.data = {};
  } else if (url.indexOf("/search/hot_list") !== -1) {
    if (obj.data) obj.data.items = [];
  } else if (url.indexOf("/search/hint") !== -1) {
    if (obj.data) obj.data.hint_words = [];
  } else if (url.indexOf("/search/trending?") !== -1) {
    if (obj.data) {
      obj.data.queries = [];
      obj.data.hint_word = {};
    }
  } else if (url.indexOf("/search/notes?") !== -1) {
    if (obj.data && Array.isArray(obj.data.items)) {
      obj.data.items = obj.data.items.filter(function (i) {
        return i && i.model_type === "note" && !i.ads;
      });
    }
  }

  // 2. 开屏配置
  else if (url.indexOf("/system_service/config?") !== -1) {
    if (obj.data) {
      delete obj.data.app_theme;
      delete obj.data.loading_img;
      delete obj.data.splash;
      delete obj.data.store;
    }
  } else if (url.indexOf("/system_service/splash_config") !== -1) {
    if (obj.data && Array.isArray(obj.data.ads_groups)) {
      for (var g = 0; g < obj.data.ads_groups.length; g++) {
        var grp = obj.data.ads_groups[g];
        grp.start_time = 3818332800;
        grp.end_time = 3818419199;
        if (Array.isArray(grp.ads)) {
          for (var a = 0; a < grp.ads.length; a++) {
            grp.ads[a].start_time = 3818332800;
            grp.ads[a].end_time = 3818419199;
          }
        }
      }
    }
  }

  // 3. 详情页小部件
  else if (url.indexOf("/note/widgets") !== -1) {
    if (obj.data) {
      delete obj.data.cooperate_binds;
      delete obj.data.generic;
      delete obj.data.note_next_step;
      delete obj.data.widget_list;
    }
  }

  // 4. 图文笔记详情：去水印 + 2K 增强 + 缓存实况图
  else if (url.indexOf("/note/imagefeed") !== -1 || url.indexOf("/v2/note/feed?") !== -1) {
    if (Array.isArray(obj.data) && obj.data[0] && Array.isArray(obj.data[0].note_list)) {
      var nlist = obj.data[0].note_list;
      for (var n = 0; n < nlist.length; n++) {
        unlockMediaSave(nlist[n]);
      }
      if (nlist[0] && Array.isArray(nlist[0].images_list)) {
        var rawImages = nlist[0].images_list;
        storeSet("xhs_clean.feed.images", JSON.stringify(rawImages));
        nlist[0].images_list = imageEnhance(rawImages);
      }
    }
  }

  // 5. 实况 LivePhoto 保存替换无水印原片
  else if (url.indexOf("/note/live_photo/save") !== -1) {
    var cachedImgs = safeParse(storeGet("xhs_clean.feed.images"), null);
    if (!Array.isArray(cachedImgs) || cachedImgs.length === 0) {
      $done({});
      return;
    }
    var newData = [];
    for (var im = 0; im < cachedImgs.length; im++) {
      var img = cachedImgs[im];
      if (img && img.live_photo_file_id && img.live_photo && img.live_photo.media && img.live_photo.media.stream) {
        var bestLp = selectBestStream(img.live_photo.media.stream.h265, img.live_photo.media.stream.h264);
        if (bestLp && bestLp.master_url) {
          newData.push({
            file_id: img.live_photo_file_id,
            video_id: img.live_photo.media.video_id,
            url: bestLp.master_url
          });
        }
      }
    }
    if (newData.length > 0) {
      var videoBaseRe = /(.*\.(mp4|mov|webm|m3u8|ts|avi|mkv|flv))/i;
      if (obj.data && Array.isArray(obj.data.datas)) {
        for (var d = 0; d < obj.data.datas.length; d++) {
          var target = obj.data.datas[d];
          var hit = newData.find(function (x) { return x.file_id === target.file_id; });
          if (hit) {
            var m = target.url ? hit.url.match(videoBaseRe) : null;
            target.url = m ? m[1] : hit.url;
          }
        }
      } else {
        obj = { code: 0, success: true, msg: "ok", data: { datas: newData } };
      }
    }
  }

  // 6. 视频信息流 v3 / v4：解锁保存 + 缓存无水印最高清视频流
  else if (url.indexOf("/v3/note/videofeed?") !== -1) {
    if (Array.isArray(obj.data)) {
      for (var v3 = 0; v3 < obj.data.length; v3++) unlockMediaSave(obj.data[v3]);
    }
  } else if (url.indexOf("/v4/note/videofeed") !== -1) {
    if (Array.isArray(obj.data)) {
      var videoData = [];
      for (var v4 = 0; v4 < obj.data.length; v4++) {
        var vi = obj.data[v4];
        unlockMediaSave(vi);
        var streamObj = vi && vi.video_info_v2 && vi.video_info_v2.media ? vi.video_info_v2.media.stream : null;
        var bestVid = streamObj ? selectBestStream(streamObj.h265, streamObj.h264) : null;
        if (vi && vi.id && bestVid && bestVid.master_url) {
          videoData.push({ id: vi.id, url: bestVid.master_url });
        }
      }
      if (videoData.length > 0) {
        storeSet("xhs_clean.video.feed", JSON.stringify(videoData.slice(-60)));
      }
    }
  }

  // 7. 视频保存接口：替换为无水印直链并解除禁用
  else if (url.indexOf("/v10/note/video/save") !== -1) {
    var cachedVids = safeParse(storeGet("xhs_clean.video.feed"), []);
    if (obj.data && obj.data.note_id && Array.isArray(cachedVids)) {
      for (var cv = 0; cv < cachedVids.length; cv++) {
        if (cachedVids[cv] && cachedVids[cv].id === obj.data.note_id) {
          obj.data.download_url = cachedVids[cv].url;
          break;
        }
      }
    }
    if (obj.data && obj.data.disable) {
      delete obj.data.disable;
      delete obj.data.msg;
      obj.data.status = 2;
    }
  }

  // 8. 首页 & 关注流去赞助/带货/直播广告
  else if (url.indexOf("/homefeed") !== -1) {
    if (Array.isArray(obj.data)) {
      obj.data = obj.data.filter(function (item) {
        if (!item) return false;
        if (item.model_type === "live_v2") return false;
        if (Object.prototype.hasOwnProperty.call(item, "ads_info")) return false;
        if (Object.prototype.hasOwnProperty.call(item, "card_icon")) return false;
        if (Array.isArray(item.note_attributes) && item.note_attributes.indexOf("goods") !== -1) return false;
        if (item.related_ques) delete item.related_ques;
        return true;
      });
    }
  } else if (url.indexOf("/user/followings/followfeed") !== -1) {
    if (obj.data && Array.isArray(obj.data.items)) {
      obj.data.items = obj.data.items.filter(function (i) { return i && i.recommend_reason === "friend_post"; });
    }
  } else if (url.indexOf("/followfeed") !== -1) {
    if (obj.data && Array.isArray(obj.data.items)) {
      obj.data.items = obj.data.items.filter(function (i) { return i && i.recommend_reason !== "recommend_user"; });
    }
  } else if (url.indexOf("/recommend/user/follow_recommend") !== -1) {
    if (obj.data && obj.data.rec_users) {
      obj.data = {};
    }
  }

  // 9. 评论区去 red_id 水印 + 缓存评论实况图与评论视频
  else if (
    url.indexOf("/api/sns/v5/note/comment/list?") !== -1 ||
    url.indexOf("/api/sns/v3/note/comment/sub_comments?") !== -1
  ) {
    if (obj.data) stripRedId(obj.data);
    var cLives = [];
    var cVids = [];
    var noteId = "";
    if (obj.data && Array.isArray(obj.data.comments) && obj.data.comments.length > 0) {
      noteId = obj.data.comments[0].note_id || "";
      for (var ci = 0; ci < obj.data.comments.length; ci++) {
        var cm = obj.data.comments[ci];
        fixCommentType(cm);
        extractLivePhotos(cm.pictures, cLives);
        if (Array.isArray(cm.sub_comments)) {
          for (var si = 0; si < cm.sub_comments.length; si++) {
            fixCommentType(cm.sub_comments[si]);
            extractLivePhotos(cm.sub_comments[si].pictures, cLives);
          }
        }
        if (Array.isArray(cm.videos)) {
          for (var cvi = 0; cvi < cm.videos.length; cvi++) {
            var cvItem = cm.videos[cvi];
            if (cvItem && cvItem.video_id && cvItem.video_info) {
              var vo = safeParse(cvItem.video_info, null);
              var bs = vo && vo.stream ? selectBestStream(vo.stream.h265, vo.stream.h264) : null;
              if (bs && bs.master_url) {
                cVids.push({ videoId: cvItem.video_id, videoUrl: bs.master_url });
              }
            }
          }
        }
      }
    }
    if (cLives.length > 0) {
      var prevL = safeParse(storeGet("xhs_clean.comments.live"), null);
      var mergedL = prevL && prevL.noteId === noteId && Array.isArray(prevL.items)
        ? dedupeByVideoId(prevL.items.concat(cLives))
        : dedupeByVideoId(cLives);
      storeSet("xhs_clean.comments.live", JSON.stringify({ noteId: noteId, items: mergedL }));
    }
    if (cVids.length > 0) {
      var prevV = safeParse(storeGet("xhs_clean.comments.video"), null);
      var mergedV = prevV && prevV.noteId === noteId && Array.isArray(prevV.items)
        ? dedupeByVideoId(prevV.items.concat(cVids))
        : dedupeByVideoId(cVids);
      storeSet("xhs_clean.comments.video", JSON.stringify({ noteId: noteId, items: mergedV }));
    }
  }

  // 10. 评论区 LivePhoto / 视频无水印下载（修复上游 else if 互斥 Bug！）
  else if (url.indexOf("/api/sns/v1/interaction/comment/video/download?") !== -1) {
    var targetId = obj.data && obj.data.video ? obj.data.video.video_id : null;
    if (targetId) {
      var matched = false;
      var lCache = safeParse(storeGet("xhs_clean.comments.live"), null);
      if (lCache && Array.isArray(lCache.items)) {
        for (var li = 0; li < lCache.items.length; li++) {
          if (lCache.items[li].videoId === targetId) {
            obj.data.video.video_url = lCache.items[li].videoUrl;
            matched = true;
            break;
          }
        }
      }
      if (!matched) {
        var vCache = safeParse(storeGet("xhs_clean.comments.video"), null);
        if (vCache && Array.isArray(vCache.items)) {
          for (var vi2 = 0; vi2 < vCache.items.length; vi2++) {
            if (vCache.items[vi2].videoId === targetId) {
              obj.data.video.video_url = vCache.items[vi2].videoUrl;
              break;
            }
          }
        }
      }
    }
  }

  $done({ body: JSON.stringify(obj) });
})();
