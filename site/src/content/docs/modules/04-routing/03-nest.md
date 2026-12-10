---
title: 嵌套
description: nest 给子树加前缀。里面的 handler 看不到这个前缀，也可以自带 fallback。
sidebar:
  label: 嵌套
  order: 43
---

`nest` 给整棵子路由加前缀，里面的 handler 不写这个前缀。子树的 fallback 只覆盖此前缀；此前缀之外的 404 在 [404 与 405](/modules/04-routing/06-fallback/)。不加前缀的接法是 [合并](/modules/04-routing/04-merge/)。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 356" role="img" aria-label="嵌套：api 下面有 status、version，其余只属于这一枝" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V108 M16 108 H47 M52 118 V324 M52 180 H83 M52 252 H83 M52 324 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="88" cy="180" r="5"/><circle cx="88" cy="252" r="5"/><circle cx="88" cy="324" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="36" height="28" rx="6"/>
    <rect x="72" y="94" width="51" height="28" rx="6"/>
    <rect x="108" y="166" width="78" height="28" rx="6"/>
    <rect x="400" y="166" width="48" height="28" rx="6"/>
    <rect x="108" y="238" width="87" height="28" rx="6"/>
    <rect x="400" y="238" width="48" height="28" rx="6"/>
    <rect x="108" y="310" width="39" height="28" rx="6"/>
    <rect x="400" y="310" width="88" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">/</text>
    <text x="84" y="108" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">api</text>
    <text x="120" y="180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">status</text>
    <text x="412" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="120" y="252" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">version</text>
    <text x="412" y="252" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="120" y="324" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">…</text>
    <text x="412" y="324" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">fallback</text>
  </g>
</svg>
<figcaption><code>api</code> 自己没有 handler。<code>…</code> 只接住这一枝里没有登记的路径。</figcaption>
</figure>

[GET /api/status](http://127.0.0.1:3004/api/status) · [GET /api/version](http://127.0.0.1:3004/api/version) · [GET /api/anything-else](http://127.0.0.1:3004/api/anything-else)

```rust
    let api_routes = Router::new()
        .route("/status", get(api_status))
        .route("/version", get(api_version))
        // A nested router can carry its own fallback for unknown paths *in
        // its own subtree only* — see Lesson 5 for the main app's fallback.
        .fallback(api_unknown);
```

```rust
        .nest("/api", api_routes)
```

## `api_status`

```rust
async fn api_status() -> &'static str {
    "api status: ok\n"
}
```

**做什么**

普通 handler，函数里从不出现 `/api`。

**为什么重要**

`nest("/api", api_routes)` 把前缀加到里面的每一行。嵌套的 handler 不知道自己的前缀：写一次，挂到任何名字下。今天挂在一个名字下，明天可以再挂到另一个名字下，两边一起挂也行。模块 15 的每个功能都是一个返回 `Router` 的函数，主文件只负责 `nest`。

**注意**

子路由里再写一遍前缀，对外会变成两段叠在一起。路径不要带前缀，让 `nest` 起名。练习 5 把同一份路由再挂到第二个前缀，两边各打一次就能看见。

## `api_version`

```rust
async fn api_version() -> &'static str {
    "api version: 0 — these are the nested test routes\n"
}
```

**做什么**

返回一行版本说明。函数里同样没有 `/api`。

## `api_unknown`

```rust
async fn api_unknown() -> (StatusCode, Json<serde_json::Value>) {
    (
        StatusCode::NOT_FOUND,
        Json(serde_json::json!({
            "error": "unknown /api/* route",
            "hint": "the nested router owns fallbacks under its prefix",
        })),
    )
}
```

**做什么**

接住 `/api` 下面没有登记的路径。此前缀之外仍交给主路由的 fallback。

**为什么重要**

嵌套的 fallback 只覆盖自己的子树。此前缀下没登记的路径是这份 JSON，前缀之外是主路由的另一份。状态都是 404，说法不同。
