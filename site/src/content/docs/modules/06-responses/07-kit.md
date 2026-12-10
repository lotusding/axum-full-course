---
title: 内置
description: 每种内置返回值变成什么样。
sidebar:
  label: 内置
  order: 67
---

返回类型就是响应的定义。元组里，正文前面的是部件（`IntoResponseParts`），最后一项是正文（`IntoResponse`）。`(StatusCode, 部件..., 正文)` 是完整语法。把这组写法收成自己的类型，见 [自己写响应](/modules/06-responses/08-types/)。

[GET /response-kit](http://127.0.0.1:3006/response-kit)

## `KitRow`

```rust
#[derive(Serialize)]
struct KitRow {
    kind: &'static str,
    value: &'static str,
    becomes: &'static str,
}
```

## `response_kit`

```rust
async fn response_kit() -> Json<Vec<KitRow>> {
    let row = |kind, value, becomes| KitRow { kind, value, becomes };
    Json(vec![
        row("body", "&'static str, String, Cow<str>, Box<str>", "200, text/plain; charset=utf-8"),
        row("body", "Vec<u8>, &'static [u8], Bytes, Cow<[u8]>", "200, application/octet-stream"),
        row("body", "Html<T>", "200, text/html; charset=utf-8"),
        row("body", "Json<T: Serialize>", "200, application/json (500 if serialisation fails)"),
        row("body", "Body (Body::from_stream / from(..))", "200, you choose headers; streams chunk by chunk"),
        row("body", "Response / Response<B>", "sent as-is"),
        row("body", "NoContent", "204, no body"),
        row("body", "Redirect", "303 / 307 / 308 + location"),
        row("body", "()", "200, empty body"),
        row("body", "Result<T, E>", "T or E, both IntoResponse"),
        row("part", "StatusCode (first in a tuple)", "replaces the status"),
        row("part", "[(HeaderName, HeaderValue); N], [(&str, &str); N]", "inserts headers (replaces same-name)"),
        row("part", "HeaderMap", "inserts every header in the map"),
        row("part", "AppendHeaders<I>", "APPENDS headers — repeated names kept (Set-Cookie)"),
        row("part", "Extension<T>", "stores a value in response extensions (for middleware)"),
        row("part", "your own type: impl IntoResponseParts", "whatever you write (Lesson 9)"),
    ])
}
```

**做什么**

列出每种返回值会变成什么。

**为什么重要**

handler 的返回类型就是响应的定义。元组里有两种角色：部件（状态、标头、扩展，任何 `IntoResponseParts`）和正文（任何 `IntoResponse`，永远在最后）。`Json` 是正文，前面的 `StatusCode` 是部件。模块 03 的 `(CREATED, Json)` 就是一件部件加一份正文，语法当时就在，只是还没有这两个词。

`Extension` 把一个值藏在响应里，客户端看不见。handler 可以留一张纸条给外层的 layer，例如「这是 7 号用户」，模块 10 的日志层再来读。自己的 `IntoResponseParts` 是 [自己写部件](/modules/06-responses/09-own-parts/)。序列化失败会变成 500，对照表里有这一行。
