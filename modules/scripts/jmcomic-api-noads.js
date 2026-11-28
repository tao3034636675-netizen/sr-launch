/**
 * 禁漫天堂 (JMComic2 / JMComic3 App & jmapp3.cc) 广告接口全量净化脚本 v3
 * - 拦截 /ad_content_all (166KB 40个广告位)、/advertise_all (开屏/盖板/弹窗)、/advertise、/ad_content
 * - 返回带合法 CORS 头与真实 AES-256-ECB 密文的空广告对象，强制覆盖本地缓存
 * - 绝不影响 /setting、/promote、漫画正片图床、登录或收藏！
 */
(function () {
  var req = $request || {};
  var url = req.url || '';
  var method = (req.method || 'GET').toUpperCase();
  var reqHeaders = req.headers || {};
  var origin = '*';
  for (var k in reqHeaders) {
    if (k.toLowerCase() === 'origin' && reqHeaders[k]) {
      origin = reqHeaders[k];
      break;
    }
  }

  var headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': '*'
  };

  if (method === 'OPTIONS') {
    $done({ response: { status: 204, headers: headers, body: '' } });
    return;
  }

  var body;
  if (/\/ad_content_all(\?|$)/i.test(url)) {
    // AES-256-ECB(MD5("185Hcomic3PAPP7R"), '{"_ok":1}')
    body = '{"code":200,"data":"NN7HJ5MOlceTaEWgAB+EOA=="}';
  } else if (/\/advertise_all(\?|$)/i.test(url)) {
    // AES-256-ECB(MD5("185Hcomic3PAPP7R"), '{"img":{},"link":{},"text":{},"stype":{}}')
    body = '{"code":200,"data":"baaqHw/Tc6v1RgPzAOAu6odqZKrAivjdP/crZ2wwvT01UUjGcbKKV0eTKmTqJ2lK"}';
  } else {
    body = '{"code":200,"data":""}';
  }

  $done({
    response: {
      status: 200,
      headers: headers,
      body: body
    }
  });
})();
