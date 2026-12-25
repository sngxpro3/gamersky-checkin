<div align="center">

<img src="https://www.gamersky.com/favicon.ico" alt="游民星空自动签到" width="96">

# 游民星空自动签到

**Loon 插件 · 配置一次，全自动签到**

打开 App 自动捕获签到请求存入 BoxJs · 每天定时重放 · 结果通知

[![Platform](https://img.shields.io/badge/Loon-Plugin-purple?style=for-the-badge)](https://github.com/sngxpro3/gamersky-checkin)
[![MITM](https://img.shields.io/badge/MITM-无需-green?style=for-the-badge)](https://github.com/sngxpro3/gamersky-checkin)
[![Stars](https://img.shields.io/github/stars/sngxpro3/gamersky-checkin?style=for-the-badge&color=f59e0b)](https://github.com/sngxpro3/gamersky-checkin/stargazers)

作者 **少年歌行 pro** · 实测跨天自动签到成功（2026-12-25）

> 📢 **欢迎加入少年歌行 Telegram 频道：[@sngxpost](https://t.me/sngxpost)**
> 频道持续更新 iOS 开源项目、IPA 分享、工具资讯与教程，本插件更新第一时间发布。
>
> <img src="https://raw.githubusercontent.com/sngxpro3/Getipa/main/tg-channel-qr.png" alt="少年歌行 Telegram 频道二维码 @sngxpost" width="180">

</div>

---

## 📑 目录

- [✨ 功能](#-功能)
- [📥 安装](#-安装)
- [🚀 使用](#-使用)
- [🧠 原理](#-原理)
- [📦 BoxJs](#-boxjs可选)
- [🔐 隐私](#-隐私)
- [📝 更新日志](#-更新日志)
- [⚠️ 免责声明](#️-免责声明)

---

## ✨ 功能

| | 功能 | 一句话 |
|---|---|---|
| 🎯 | **自动捕获** | 打开游民星空 App 即捕获签到请求，存入 BoxJs |
| ⏰ | **定时签到** | 默认每天 00:05，插件参数可改 cron 时间 |
| 🔧 | **修正 415** | 自动补 Content-Type，治好 App 原请求被服务端拒绝 |
| 🔔 | **结果通知** | 签到成功 / 今日已签到 / 失败原因 |
| 🚫 | **无需 MITM** | 接口 http 明文，不加 hostname、不装证书 |
| 🔄 | **自动刷新** | 白天打开 App 自动更新捕获，登录失效重开一次即可 |

---

## 📥 安装

一键导入（在 iPhone 上点开）：

```
loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fsngxpro3%2Fgamersky-checkin%2Fmain%2Fgamersky.lpx
```

或在 Loon「插件」里添加插件链接：

```
https://raw.githubusercontent.com/sngxpro3/gamersky-checkin/main/gamersky.lpx
```

---

## 🚀 使用

1. 安装并启用插件，确保 Loon 的「JS 脚本」总开关开启。
2. 打开一次游民星空 App 并登录，看到「捕获成功」通知即完成配置。
3. 之后每天自动签到；签到时间可在插件详情的「签到时间」参数里改，填 cron 表达式（如 `0 8 * * *` 为每天 08:00）。

---

## 🧠 原理

游民星空 App 冷启动自动 POST `http://router*.gamersky.com/@/userData/checkIn/v2/<版本>/<用户ID>/App_iOS`，
body 为 `{"encryptedData":"..."}`。但 App 原请求不带 `Content-Type`，服务端回 415 Unsupported Media Type 并反复重试。
本脚本捕获完整请求（URL / 请求头 / body）存入本地持久化，定时重放时补上
`Content-Type: application/json; charset=UTF-8`，服务端正常返回 200 / code=0。

脚本为 Env 跨平台写法，Quantumult X / Surge 配置见 `gamersky-checkin.js` 头部注释。

---

## 📦 BoxJs（可选）

添加订阅：`https://raw.githubusercontent.com/sngxpro3/gamersky-checkin/main/gamersky.boxjs.json`

- `gamersky_notify`：签到结果通知开关。
- `gamersky_checkin_req`：自动捕获的签到请求，由脚本写入，无需手填。

不装 BoxJs 也能正常运行。

---

## 🔐 隐私

捕获的请求含登录态（Cookie 等），只存放在你设备本地的持久化存储里，不上传、不打日志、不进通知。
**不要把 BoxJs 里 `gamersky_checkin_req` 的内容发给任何人。**

---

## 📝 更新日志

- **2026-12-25**：签到时间改为插件参数可自定义；作者标注少年歌行 pro，加入频道信息；README 参照 Getipa 改版。
- **2026-12-25**：首次跨天自动签到成功（00:05，今日首次），确认 encryptedData 跨天有效。
- **2026-12-24**：Loon MCP 实抓定位 415 原因，脚本定版并托管 GitHub，插件链接安装。

---

## ⚠️ 免责声明

本插件仅供学习交流，使用者自行承担账号与数据风险；请勿用于违反游民星空服务条款的用途。
