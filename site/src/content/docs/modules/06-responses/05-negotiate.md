---
title: 协商
description: 按 Accept 选择 JSON、HTML 或纯文本。
sidebar:
  label: 协商
  order: 65
---

同一份数据，按请求里的 `Accept` 选一种表示。不带这个标头是纯文本。`application/json` 走 JSON，`text/html` 走 HTML。这是手写的字符串匹配。

[GET /negotiate](http://127.0.0.1:3006/negotiate)

## `negotiate`

```rust
async fn negotiate(headers: axum::http::HeaderMap) -> Response {
    let accept = headers
        .get(header::ACCEPT)
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default();

    let data = serde_json::json!({ "course": "Axum", "module": 6 });

    if accept.contains("application/json") {
        Json(data).into_response()
    } else if accept.contains("text/html") {
        Html("<h1>Axum module 6</h1><p>you asked for HTML, so here it is</p>").into_response()
    } else {
        format!("negotiation says: plain text (Accept was '{accept}')\n").into_response()
    }
}
```

**做什么**

从请求读取 `Accept`，选 JSON、HTML 或纯文本，再按所选的返回。

**为什么重要**

一个端点，多种表示。三个分支都调用 `.into_response()`，这是模块 03 的办法。读 `Accept` 是提取器的复习。curl 默认发 `*/*`，两条分支都不中，所以是纯文本。

**注意**

这里是字符串包含，不管 `q=0.8`、偏好的先后，也不管 `text/*`。答案取决于 `Accept` 时，还要有 `Vary`，否则缓存可能把 HTML 发给要 JSON 的人。多数 JSON API 不协商，永远返回 JSON。导出可以是 JSON 或 CSV，或者一个地址同时给浏览器和工具，这时才值得。真实项目用专门的工具，或模块 33 那种文档生成。
