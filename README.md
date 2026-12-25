# 游民星空自动签到

Loon 插件：配置一次，之后全自动。打开游民星空 App 时自动捕获签到请求存入 BoxJs，每天 00:05 自动重放签到并通知结果。

实测：2026-12-24 捕获、2026-12-25 00:05 首次跨天自动签到成功（今日首次）。

## 原理

游民星空 App 冷启动自动 POST `http://router*.gamersky.com/@/userData/checkIn/v2/<版本>/<用户ID>/App_iOS`，
body 为 `{"encryptedData":"..."}`。但 App 原请求不带 `Content-Type`，服务端回 415 Unsupported Media Type 并反复重试。
本脚本捕获完整请求（URL / 请求头 / body）存入本地持久化，定时重放时补上
`Content-Type: application/json; charset=UTF-8`，服务端正常返回 200 / code=0。

接口是 http 明文，**无需 MITM**，不用加 hostname、不用装证书。

## 安装（Loon）

一键导入（在 iPhone 上点开）：

```
loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fsngxpro3%2Fgamersky-checkin%2Fmain%2Fgamersky.lpx
```

或在 Loon「插件」里添加插件链接：

```
https://raw.githubusercontent.com/sngxpro3/gamersky-checkin/main/gamersky.lpx
```

## 使用

1. 安装并启用插件，确保 Loon 的「JS 脚本」总开关开启。
2. 打开一次游民星空 App 并登录，看到「捕获成功」通知即完成配置。
3. 之后每天 00:05 自动签到，结果通过通知告知（签到成功 / 今日已签到 / 失败原因）。签到时间可在插件详情的「签到时间」参数里改，填 cron 表达式（如 `0 8 * * *` 为每天 08:00）。
4. 白天打开 App 会自动刷新捕获；登录失效或重放失败时，重新打开一次 App 即可。

## BoxJs（可选）

添加订阅：`https://raw.githubusercontent.com/sngxpro3/gamersky-checkin/main/gamersky.boxjs.json`

- `gamersky_notify`：签到结果通知开关。
- `gamersky_checkin_req`：自动捕获的签到请求，由脚本写入，无需手填。

## 隐私

捕获的请求含登录态（Cookie 等），只存放在你设备本地的持久化存储里，不上传、不打日志、不进通知。
**不要把 BoxJs 里 `gamersky_checkin_req` 的内容发给任何人。**

## 其他平台

脚本为 Env 跨平台写法，Quantumult X / Surge 配置见 `gamersky-checkin.js` 头部注释。
