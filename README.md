# 游民星空自动签到

Loon 插件：打开游民星空 App 捕获签到请求，每天 00:05 自动重放签到。

- App 原签到请求不带 Content-Type，服务端回 415；脚本捕获完整请求后重放时补 `Content-Type: application/json; charset=UTF-8`，实测返回 200 / code=0。
- 接口为 http 明文，无需 MITM。
- 登录态只存本地持久化，不打日志、不进通知。
- encryptedData 若带时效导致重放失败，重新打开一次 App 即可刷新捕获。

## 安装

Loon 插件链接：https://raw.githubusercontent.com/sngxpro3/gamersky-checkin/main/gamersky.lpx

BoxJs 配置见 gamersky.boxjs.json。
