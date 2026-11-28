# 🚀 Shadowrocket 零冲突精选模块库 (`sr-launch`)

[![Platform](https://img.shields.io/badge/Platform-iOS%20Shadowrocket-0a84ff?style=flat-square)](https://apps.apple.com/app/shadowrocket/id932747118)
[![Engine](https://img.shields.io/badge/Runtime-Pure%20iOS%20JSC-30d158?style=flat-square)](#核心工程特性)
[![Conflicts](https://img.shields.io/badge/Cross--Module%20Matrix-29%2F29%20Zero%20Conflict-10b981?style=flat-square)](#核心工程特性)
[![License](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](LICENSE)

一套面向 **iOS Shadowrocket（小火箭）** 深度重构、经过 **严格纯 JavaScriptCore 沙盒测试** 与 **跨模块冲突矩阵实测** 的开源去广告与体验增强模块库（共 **16 套 `.srmodule` 模块 + 20 个纯 JSC 脚本 + 配套防跳 App 网页工具**）。

> 💡 所有模块均托管在 GitHub Pages 静态纯 HTTPS，**零密钥、零节点、零私密配置、零后端依赖**，直接一键导入即可长期使用。

---

## 核心工程特性

1. **100% 纯 iOS JavaScriptCore（JSC）原生兼容**
   - 显式排查并清除所有 Shadowrocket 原生 `JSContext` 缺失的 WebView API（绝不依赖 `new URL`、`URLSearchParams`、`TextDecoder`、`DOMParser`、`fetch`、`engine=webview`）。
   - 修复多处上游 Surge / Quantumult X 模块混用语法（如 `data-type=json`、`status-code=200`、`extended-matching`、PCRE `(?>...)` 原子组、QX 扁平 `$done` 等）。
2. **跨模块零冲突设计（29/29 路由矩阵实测通过）**
   - 全部模块 `[MITM]` 严格使用 `hostname = %APPEND%`，绝不覆盖清空其它模块配置。
   - **YouTube 去广告 + 双语字幕彻底合一**：Maasea 独占 `youtubei.googleapis.com` 与 `*.googlevideo.com`，纯 JSC 双语字幕引擎独占 `(www|m).youtube.com/api/timedtext`，彻底解决小火箭同 URL 单脚本抢占导致去广告失效或字幕崩溃的问题。
   - `URL 追踪参数清洗器`、`Safari/Edge 网页增强`、`YouTube 双语字幕` 与 `抖音无水印保存` 正则完全物理互斥。
3. **严格安全与零误伤红线**
   - 绝不触碰银行 / 保险 / 支付宝 / 微信聊天 MMTLS / 微信支付 / App Store 更新 / 主流 AI 服务 / 抖音与短剧正片视频流（`douyinvod.com`、`ixigua.com`）。

---

## 📦 全部模块清单（点击「一键导入」直接拉起小火箭）

> 手机端请在 **Safari / Edge** 中点击下方 **一键导入**，或在 Shadowrocket 内 **配置 → 模块 → 右上角 `+`** 粘贴「模块直链」。

### 一、去广告与视频净化

| 模块名称 | 核心功能 | 安装方式 |
| :--- | :--- | :--- |
| **YouTube 去广告 + 画中画 + 后台 + 中英双语字幕（合一无冲突版）** | Maasea 原版去广告/画中画/后台听歌 + 纯 JSC `/api/timedtext` 中英双语字幕（支持 `srv3`/`srv1`/`json3`/`WEBVTT`，自动绕过 529，中文视频 0ms 直通） | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=YouTube%E5%85%A8%E8%83%BD%E5%90%88%E4%B8%80%E7%89%88&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FYouTube-AllInOne-DualSubs.srmodule) · [源码](modules/YouTube-AllInOne-DualSubs.srmodule) |
| **微信公众号 & 小程序深度去广告 v2** | 覆盖 80+ 款高频生活/快递/餐饮/出行小程序开屏/横幅/弹窗 + 广点通 0ms 无填充秒跳 + 精准 5 条微信广告 CDN 拦截，零碰微信聊天与支付 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E5%BE%AE%E4%BF%A1%E5%B0%8F%E7%A8%8B%E5%BA%8F%E5%8E%BB%E5%B9%BF%E5%91%8Av2&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FWeChat-MP-Mini-Clean.srmodule) · [源码](modules/WeChat-MP-Mini-Clean.srmodule) |
| **国产广告联盟 + 摇一摇开屏轻量通杀盾 v2** | 穿山甲 / GroMore / 优量汇 / 快手联盟返回官方无填充码 0ms 秒跳 + Sigmob / 倍孜 / 百青藤 / AnyThink / TradPlus + 安全 HTTPDNS | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E5%9B%BD%E4%BA%A7%E5%B9%BF%E5%91%8A%E8%81%94%E7%9B%9F%E7%9B%BEv2&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FCN-AdSDK-Shield.srmodule) · [源码](modules/CN-AdSDK-Shield.srmodule) |
| **番茄短剧 / 红果免费短剧 & 番茄小说去插播广告** | 精准拦截穿山甲全系广告视频素材域、DSP、摇一摇跳转与番茄埋点，不碰 `*.snssdk.com` 证书绑定与短剧正片流，配广告联盟盾 v2 效果最佳 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E7%95%AA%E8%8C%84%E7%BA%A2%E6%9E%9C%E7%9F%AD%E5%89%A7%E5%8E%BB%E5%B9%BF%E5%91%8A&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FFanqie-Hongguo-Clean.srmodule) · [源码](modules/Fanqie-Hongguo-Clean.srmodule) |
| **小红书净化 + 去水印保存原图/实况** | 去开屏与赞助带货 + 解除保存/复制限制 + 2K 原图/视频/实况 LivePhoto 无水印（已修复多处上游脚本问题） | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E5%B0%8F%E7%BA%A2%E4%B9%A6%E5%87%80%E5%8C%96%E5%8E%BB%E6%B0%B4%E5%8D%B0&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FXHS-Clean-NoWatermark.srmodule) · [源码](modules/XHS-Clean-NoWatermark.srmodule) |
| **高德地图极简导航版** | 去开屏、首页推广流、路线页广告卡、搜索热词与红点浮窗，AMDC 仅限高德 UA | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E9%AB%98%E5%BE%B7%E5%9C%B0%E5%9B%BE%E6%9E%81%E7%AE%80%E5%AF%BC%E8%88%AA&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FAmap-Clean-Nav.srmodule) · [源码](modules/Amap-Clean-Nav.srmodule) |
| **闲鱼去开屏广告（纯净独立版）** | 拦截闲鱼 AMDC 调度与开屏接口，绝不误杀淘宝与支付宝，无外部 JS 依赖 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E9%97%B2%E9%B1%BC%E5%8E%BB%E5%BC%80%E5%B1%8F&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FXianYu-NoSplash.srmodule) · [源码](modules/XianYu-NoSplash.srmodule) |
| **禁漫天堂全能去广告 + 极速专线 v6** | 封面/正片/JS/CSS 100% 绕过脚本引擎，HTML-only 轻量去浮窗与跳转劫持 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E7%A6%81%E6%BC%AB%E5%A4%A9%E5%A0%82v6&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FJMComic-NoAds.srmodule) · [源码](modules/JMComic-NoAds.srmodule) |

### 二、效率增强与工具模块

| 模块名称 | 核心功能 | 安装方式 |
| :--- | :--- | :--- |
| **抖音无水印原画 + 图集实况 + 评论区图/视频保存** | 零碰抖音 App 加密通道！Edge / Safari 通用：配套 [抖音防跳 App 解析页 (`dy.html`)](https://tao3034636675-netizen.github.io/sr-launch/dy.html) 在代理层静默解开 `v.douyin.com`（彻底避开 iOS Universal Links 强跳 App），秒出 1080P 无水印视频、图集原图、实况视频与背景原声；点进网页版自动切桌面 UA 捕获评论区原图、评论视频与动图 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E6%8A%96%E9%9F%B3%E6%97%A0%E6%B0%B4%E5%8D%B0%E4%BF%9D%E5%AD%98&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FDouyin-NoWatermark-Save.srmodule) · [源码](modules/Douyin-NoWatermark-Save.srmodule) |
| **Safari / Edge 防强跳 App + 外链直达 + 免登录复制** | 掘金 / CSDN / 简书 / 少数派 / QQ / 微信外链 302 秒跳 + CSDN 免登录复制 + 百度/贴吧/小红书/B站网页去 App 遮罩 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=Safari%E7%BD%91%E9%A1%B5%E5%A2%9E%E5%BC%BA&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FSafari-Web-Enhance.srmodule) · [源码](modules/Safari-Web-Enhance.srmodule) |
| **通用看番/看剧/漫画站去悬浮广告底座** | HTML-only 零缓冲架构，清除常见影视动漫站悬浮广告条与点击劫持弹窗 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E7%9C%8B%E7%95%AA%E5%8E%BB%E5%B9%BF%E5%91%8A%E5%BA%95%E5%BA%A7&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FWeb-ACG-Drama-Cleaner.srmodule) · [源码](modules/Web-ACG-Drama-Cleaner.srmodule) |
| **URL 追踪参数清洗器** | 剥离 B站 / 小红书 / 淘宝 / 京东 / X / YouTube 分享追踪参数，严保 `xsec_token`、时间戳 `t` 与 OAuth 登录参数 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=URL%E8%BF%BD%E8%B8%AA%E6%B8%85%E6%B4%97%E5%99%A8&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FURL-Tracking-Cleaner.srmodule) · [源码](modules/URL-Tracking-Cleaner.srmodule) |
| **系统 OTA & 常见应用防强更弹窗盾** | 屏蔽 iOS OTA 系统催更与常见 App 强制更新弹窗，绝不碰 App Store 正常下载与手动更新 | [一键导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=%E9%98%B2%E5%BC%BA%E6%9B%B4%E5%BC%B9%E7%AA%97%E7%9B%BE&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FBlock-App-Update.srmodule) · [源码](modules/Block-App-Update.srmodule) |
| **TikTok 免拔卡解锁 · 美区 / 日区（安全修复版）** | 补齐 `%APPEND%` 并修正上游正则，杜绝吞掉其他模块 MITM（美区与日区二选一） | [美区导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=TikTok%E7%BE%8E%E5%8C%BA%E5%AE%89%E5%85%A8%E7%89%88&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FTiKTok-US-Safe.srmodule) · [日区导入](https://tao3034636675-netizen.github.io/sr-launch/?mode=module&title=TikTok%E6%97%A5%E5%8C%BA%E5%AE%89%E5%85%A8%E7%89%88&url=https%3A%2F%2Ftao3034636675-netizen.github.io%2Fsr-launch%2Fmodules%2FTiKTok-JP-Safe.srmodule) |
| **YouTube 纯双语字幕独立模块（兼容版）** | 仅钩子 `/api/timedtext`，供已安装其他 YouTube 去广告模块的用户单独搭配使用 | [源码](modules/YouTube-DualSubs-v1.6.srmodule) |

---

## 🛠️ 快速上手

1. **开启 HTTPS 解密并信任证书**：
   - Shadowrocket → `配置` → 点击当前配置右侧 `ⓘ` → 开启 **HTTPS 解密** → 生成并安装 CA 证书。
   - 前往 iOS `设置` → `通用` → `关于本机` → `证书信任设置`，打开 Shadowrocket 根证书完全信任。
2. **安装并勾选模块**：
   - 点击上表对应模块的「一键导入」→ 在 Shadowrocket `配置` → `模块` 中确认勾选。
   - 若安装 **YouTube 全能合一版**，请先删掉旧的 YouTube 去广告与旧 DualSubs，只保留这一个即可；播放外语视频时打开视频内 `CC` 字幕开关即自动呈现中英双语字幕。
3. **清后台重开生效**：
   - 启用去广告类模块后，上滑彻底杀掉对应 App 后台再重新打开，即可清掉旧内存缓存的开屏广告。

---

## 🙏 上游致谢

本项目在开发与重构过程中参考并审计了以下优秀开源社区作品（已全部适配纯 Shadowrocket JSC 与零冲突规范）：
- [Maasea/sgmodule](https://github.com/Maasea/sgmodule)（YouTube 去广告与增强）
- [zirawell/R-Store](https://github.com/zirawell/R-Store)、[fmz200/wool_scripts](https://github.com/fmz200/wool_scripts)、[chxm1023/AdvertisingScript](https://github.com/chxm1023/AdvertisingScript)（小程序与常用国产 App 广告接口规则）
- [k6nfmm7dbr-commits/hongguo-lite](https://github.com/k6nfmm7dbr-commits/hongguo-lite)（红果短剧 / 穿山甲广告域梳理）
- [Semporia/TikTok-Unlock](https://github.com/Semporia/TikTok-Unlock)（TikTok 免拔卡配置）

---

## ⚠️ 免责声明

- 本仓库所有配置、模块与脚本仅用于 **网络协议研究、个人学习与浏览器体验优化**，严禁用于任何违反当地法律法规或商业侵权用途。
- 项目中涉及的第三方站点与 App 规则随时可能因官方升级而变动，使用本仓库内容所产生的任何后果由使用者自行承担。
- 欢迎提 Issue 反馈失效规则或提交 PR 共同维护，觉得好用欢迎点一颗 ⭐ Star！
