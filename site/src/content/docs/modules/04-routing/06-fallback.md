---
title: 404 与 405
description: fallback 接没有这一行的路径；method_not_allowed_fallback 接方法不对的路径。
sidebar:
  label: 404 与 405
  order: 46
---

整张表里没有这一行，走 `fallback`。这一行有了、方法没登记，走 `method_not_allowed_fallback`。`/api` 下没有登记的路径不在这里，由 [嵌套](/modules/04-routing/03-nest/) 自己的 fallback 接住，两份 JSON 不同。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 284" role="img" aria-label="404 与 405：没有这一行，和这一行的方法不对" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V180 M16 108 H47 M16 180 H47 M52 190 V252 M52 252 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="52" cy="180" r="5"/><circle cx="88" cy="252" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="54" height="28" rx="6"/>
    <rect x="72" y="94" width="99" height="28" rx="6"/>
    <rect x="400" y="94" width="48" height="28" rx="6"/>
    <rect x="72" y="166" width="84" height="28" rx="6"/>
    <rect x="108" y="238" width="99" height="28" rx="6"/>
    <rect x="400" y="238" width="48" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-sans-serif, system-ui, sans-serif" font-size="15">请求</text>
    <text x="84" y="108" font-family="ui-sans-serif, system-ui, sans-serif" font-size="15">没有这一行</text>
    <text x="412" y="108" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">404</text>
    <text x="84" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="15">有这一行</text>
    <text x="120" y="252" font-family="ui-sans-serif, system-ui, sans-serif" font-size="15">方法没登记</text>
    <text x="412" y="252" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">405</text>
  </g>
</svg>
<figcaption>左边不是新的路径。没有这一行走 404；行在、方法没登记走 405。</figcaption>
</figure>

[GET /wat](http://127.0.0.1:3004/wat) · [PATCH /items/1](http://127.0.0.1:3004/items/1)

```rust
        .fallback(not_found_json)
        .method_not_allowed_fallback(method_not_allowed_json);
```

| | 路径 | 方法 | 谁来应答 |
| --- | --- | --- | --- |
| 404 | 没有这一行 | 任意 | `fallback` |
| 405 | 已经有这一行 | 没登记 | `method_not_allowed_fallback` |

## `not_found_json`

```rust
async fn not_found_json() -> (StatusCode, Json<serde_json::Value>) {
    (
        StatusCode::NOT_FOUND,
        Json(serde_json::json!({
            "error": "not found",
            "hint": "the main router owns this fallback; /api/* unknown paths produce a different one",
        })),
    )
}
```

**做什么**

每条没有登记的路径都返回 JSON 404。HEAD 没有正文，形状看 GET。

**为什么重要**

不设置时，Axum 给一份没有品牌的纯文本 404。客户端把每个响应都当 JSON 解析时，会在这份意外的正文上失败。清楚的句子能帮写错地址的人。全应用的错误最好长一个样子，模块 08 再收成一种错误类型。树上根本没有这一行时也会走到这里。它就是一个普通 handler，只是插在 fallback 这个位置。

**注意**

保持短，并且全应用长一个样子。不要把用户输入原样回显。不要在 hint 里列出整张路由表。这里的 hint 是为了看清是谁在回答，生产里会更短。

## `method_not_allowed_json`

```rust
async fn method_not_allowed_json() -> (StatusCode, Json<serde_json::Value>) {
    (
        StatusCode::METHOD_NOT_ALLOWED,
        Json(serde_json::json!({
            "error": "method not allowed for this path",
            "hint": "see the per-path Allow header Axum already set",
        })),
    )
}
```

**做什么**

用 JSON 换掉 Axum 默认的 `405 Method Not Allowed`。

**为什么重要**

只有路径已经登记、方法不对时才触发。完全未知的路径仍走上面的 404。一个是地方错了，一个是地方对、请求不对，客户端的处理也不一样。响应不可能列出每一个已登记方法，所以保持短；`Allow` 标头是 Axum 已经设好的。

**小技巧**

注释掉 `method_not_allowed_fallback` 这一行，再发一次方法不对的请求。看到的是 Axum 默认的纯文本 405，不是这份 JSON。看完放回去。
