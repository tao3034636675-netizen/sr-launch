/**
 * Reddit App & Web GraphQL 去推广帖脚本 (Shadowrocket 纯 JSC 原生版)
 * 过滤时间线 AdPost / AdMetadataCell / adPayload 与评论区 commentsPageAds，同时去除 NSFW 强制弹窗。
 */
(function () {
  var body = typeof $response !== "undefined" ? $response.body : "";
  if (!body || typeof body !== "string") { $done({}); return; }
  try {
    var patched = body.replace(/"isNsfw"\s*:\s*true/g, '"isNsfw":false');
    var obj = JSON.parse(patched);
    if (obj && obj.data && typeof obj.data === "object") {
      if (obj.data.children && obj.data.children.commentsPageAds) {
        obj.data.children.commentsPageAds = [];
      }
      for (var k in obj.data) {
        var v = obj.data[k];
        if (v && v.elements && Array.isArray(v.elements.edges)) {
          v.elements.edges = v.elements.edges.filter(function (edge) {
            var node = edge && edge.node;
            if (!node) return true;
            if (node.__typename === "AdPost" || node.adPayload) return false;
            if (Array.isArray(node.cells)) {
              for (var i = 0; i < node.cells.length; i++) {
                if (node.cells[i] && node.cells[i].__typename === "AdMetadataCell") return false;
              }
            }
            return true;
          });
        }
      }
    }
    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
})();
