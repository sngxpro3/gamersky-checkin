/*
游民星空自动签到（双模式：http-request 捕获 + cron 重放，Env 跨平台）
作者：少年歌行 pro｜频道：@sngxpost（https://t.me/sngxpost）

原理（2026-12-24 Loon MCP 实抓 captureId 30）：
App 冷启动自动 POST http://router11.gamersky.com/@/userData/checkIn/v2/<版本>/<用户ID>/App_iOS
body 为 {"encryptedData":"..."}，带 Cookie / GS-Device-ID / User-Agent 头。
实抓发现 App 原请求不带 Content-Type，服务端回 415 Unsupported Media Type 并重试多次；
本脚本捕获完整请求后，cron 重放时补上 Content-Type: application/json; charset=UTF-8。
接口是 http 明文，无需 MITM hostname。登录态只存本地持久化，不打日志、不进通知。

[Loon]
[Script]
http-request ^http://router\d+\.gamersky\.com/@/userData/checkIn/v2/ script-path=gamersky-checkin.js, requires-body=true, timeout=10, tag=游民星空获取签到请求
cron "5 0 * * *" script-path=gamersky-checkin.js, timeout=60, tag=游民星空签到
[MITM]
# 无需：接口为 http 明文，http-request 直接可见完整请求；MITM 只用于解密 https。
# 若游民星空日后改 https，再加 hostname = router*.gamersky.com

[Quantumult X]
[rewrite_local]
^http://router\d+\.gamersky\.com/@/userData/checkIn/v2/ url script-request-body gamersky-checkin.js
[task_local]
5 0 * * * gamersky-checkin.js, tag=游民星空签到, enabled=true
[mitm]
# 无需 hostname，理由同上

[Surge]
[Script]
游民星空获取签到请求 = type=http-request, pattern=^http://router\d+\.gamersky\.com/@/userData/checkIn/v2/, requires-body=true, script-path=gamersky-checkin.js
游民星空签到 = type=cron, cronexp=5 0 * * *, wake-system=1, timeout=60, script-path=gamersky-checkin.js
[MITM]
# 无需 hostname，理由同上

使用方法：装好插件后打开一次游民星空 App，看到「捕获成功」通知即完成；
之后每天 00:05 自动重放签到。encryptedData 若带时效导致重放失败，
重新打开一次 App 即可刷新捕获（捕获会自动更新，不重复通知）。
BoxJs：gamersky.boxjs.json（key 与脚本内 gamersky_checkin_req / gamersky_notify 对齐）
*/

const $ = new Env("游民星空签到");
const REQ_KEY = "gamersky_checkin_req";
const NOTIFY_KEY = "gamersky_notify";
const notifyMsgs = [];

!(async () => {
  if (typeof $request !== "undefined" && $request && $request.url) {
    getRequest();
    return;
  }
  await signIn();
  if (notifyMsgs.length && notifyEnabled()) $.msg($.name, "", notifyMsgs.join("\n"));
})()
  .catch((e) => $.logErr(e))
  .finally(() => $.done());

function notifyEnabled() {
  const v = $.getdata(NOTIFY_KEY);
  return v !== "false" && v !== false;
}

function getRequest() {
  try {
    if (!$request.body) {
      $.log("捕获跳过：请求 body 为空");
      return;
    }
    let parsed = null;
    try { parsed = JSON.parse($request.body); } catch (e) {}
    if (!parsed || !parsed.encryptedData) {
      $.log("捕获跳过：body 不是预期的 encryptedData JSON");
      return;
    }
    const drop = ["host", "content-length", "connection", "accept-encoding"];
    const headers = {};
    Object.keys($request.headers || {}).forEach((k) => {
      if (drop.indexOf(k.toLowerCase()) === -1) headers[k] = $request.headers[k];
    });
    // 实抓关键修正：App 原请求缺 Content-Type，服务端回 415；重放必须补上
    headers["Content-Type"] = "application/json; charset=UTF-8";
    const saved = {
      url: $request.url,
      method: $request.method || "POST",
      headers: headers,
      body: $request.body,
      time: Date.now(),
    };
    const old = $.getjson(REQ_KEY, null);
    $.setjson(saved, REQ_KEY);
    if (!old || old.url !== saved.url) {
      $.msg($.name, "捕获成功", "已保存签到请求，之后每天 00:05 自动签到");
    } else {
      $.log("签到请求已刷新（不重复通知）");
    }
  } catch (e) {
    $.logErr(e);
  }
}

async function signIn() {
  try {
    const saved = $.getjson(REQ_KEY, null);
    if (!saved || !saved.url || !saved.body) {
      notifyMsgs.push("未捕获到签到请求，请先打开一次游民星空 App");
      return;
    }
    const headers = Object.assign({}, saved.headers || {});
    if (!headers["Content-Type"] && !headers["content-type"]) {
      headers["Content-Type"] = "application/json; charset=UTF-8";
    }
    const resp = await $.http.post({ url: saved.url, headers: headers, body: saved.body, timeout: 15000 });
    const status = resp.status || resp.statusCode || 0;
    let data = null;
    try { data = JSON.parse(resp.body); } catch (e) {}
    if (data && data.code === 0) {
      notifyMsgs.push(data.todayFirstCheckIn ? "签到成功（今日首次）" : "今日已签到");
    } else if (status === 415) {
      notifyMsgs.push("签到失败：HTTP 415，服务端仍拒绝该请求格式，请打开 App 刷新捕获后重试");
    } else if (data && (data.message || data.error)) {
      notifyMsgs.push("签到失败：HTTP " + status + " " + (data.message || data.error) + "；若登录态失效，打开 App 刷新捕获");
    } else {
      notifyMsgs.push("签到结果未知：HTTP " + status + " " + String(resp.body || "").slice(0, 120));
    }
    if (saved.time && Date.now() - saved.time > 36 * 3600 * 1000) {
      notifyMsgs.push("提示：捕获已超过 36 小时，若持续失败请打开 App 刷新");
    }
  } catch (e) {
    // 业务函数内单独 catch：失败原因收进通知，外层 catch 只作兜底
    notifyMsgs.push("签到异常：" + (e && e.message ? e.message : e));
  }
}

// Env 兼容层（精简版，结构遵循 chavyleung Env 约定：getdata/setdata 值在前 key 在后、
// $.http.post 返回 Promise、$.msg/$.log/$.done；覆盖 Loon / Quantumult X / Surge / Stash）
function Env(name) {
  const isQuanX = typeof $task !== "undefined";
  const isLoon = typeof $loon !== "undefined" || (typeof $persistentStore !== "undefined" && typeof $httpClient !== "undefined" && !isQuanX);
  const isSurge = typeof $environment !== "undefined" && !!$environment["surge-version"];
  return {
    name: name,
    isQuanX: isQuanX,
    isLoon: isLoon,
    isSurge: isSurge,
    getdata: function (key) {
      if (isQuanX) return $prefs.valueForKey(key);
      if (typeof $persistentStore !== "undefined") return $persistentStore.read(key);
      return null;
    },
    setdata: function (value, key) {
      if (isQuanX) return $prefs.setValueForKey(value, key);
      if (typeof $persistentStore !== "undefined") return $persistentStore.write(value, key);
      return false;
    },
    getjson: function (key, fallback) {
      try {
        const raw = this.getdata(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    setjson: function (obj, key) {
      return this.setdata(JSON.stringify(obj), key);
    },
    msg: function (title, subtitle, body) {
      if (isQuanX) $notify(title, subtitle || "", body || "");
      else if (typeof $notification !== "undefined") $notification.post(title, subtitle || "", body || "");
      else console.log(title + " " + (subtitle || "") + " " + (body || ""));
    },
    log: function () {
      console.log.apply(console, arguments);
    },
    logErr: function (e) {
      console.log("❌ " + name + " 异常：" + (e && e.message ? e.message : e));
    },
    http: {
      post: function (options) {
        return new Promise(function (resolve, reject) {
          if (isQuanX) {
            $task.fetch({ url: options.url, method: "POST", headers: options.headers, body: options.body }).then(
              function (r) { resolve({ status: r.statusCode, headers: r.headers, body: r.body }); },
              function (e) { reject(e); }
            );
          } else if (typeof $httpClient !== "undefined") {
            $httpClient.post(options, function (error, response, data) {
              if (error) reject(new Error(String(error)));
              else resolve({ status: response ? response.status : 0, headers: response ? response.headers : {}, body: data });
            });
          } else {
            reject(new Error("当前环境不支持 http 请求"));
          }
        });
      },
    },
    done: function (value) {
      if (typeof $done !== "undefined") $done(value || {});
    },
  };
}
