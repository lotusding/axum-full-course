---
title: 服务挂载
description: nest_service 挂的是服务。内层路由看不到 /legacy 这个前缀。
sidebar:
  label: 服务挂载
  order: 47
---

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 212" role="img" aria-label="服务挂载：legacy 和它下面的剩余路径" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V108 M16 108 H47 M52 118 V180 M52 180 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="88" cy="180" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="36" height="28" rx="6"/>
    <rect x="72" y="94" width="78" height="28" rx="6"/>
    <rect x="400" y="94" width="48" height="28" rx="6"/>
    <rect x="108" y="166" width="87" height="28" rx="6"/>
    <rect x="400" y="166" width="48" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">/</text>
    <text x="84" y="108" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">legacy</text>
    <text x="412" y="108" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="120" y="180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">{*rest}</text>
    <text x="412" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
  </g>
</svg>
<figcaption>左边是浏览器看到的路径。进到内层之前，<code>legacy</code> 这一段会被剥掉。</figcaption>
</figure>

[嵌套](/modules/04-routing/03-nest/) 和 [404 与 405](/modules/04-routing/06-fallback/) 挂的是 handler。`nest_service` 挂的是服务。前缀在内层看见请求之前被剥掉，内层源码里没有 `legacy`。

[GET /legacy](http://127.0.0.1:3004/legacy) · [GET /legacy/anything](http://127.0.0.1:3004/legacy/anything)

```rust
    let legacy_routes = Router::new()
        .route("/", get(legacy_hello))
        .route("/{*rest}", get(legacy_rest));
```

```rust
        .nest_service("/legacy", legacy_routes)
```

## `legacy_hello`

```rust
async fn legacy_hello() -> &'static str {
    "legacy service: mounted with nest_service, no prefix knowledge\n"
}
```

**做什么**

正常应答。内部路由登记的是 `/`，不是 `/legacy`。

**为什么重要**

Handler 是带提取器的异步函数。Axum 在底下把它包成 tower 的服务：拿进一份请求，最终交出一份响应。路由自己也是服务，所以任何服务都能挂上来。文件服务、gRPC、反向代理要的是整份请求，包括标头和正文，中间不要提取器。`route` / `nest` / `fallback` 接 handler；`route_service` / `nest_service` / `fallback_service` 接服务。插错槽，编译器会拒绝。

把一个小路由放进 `nest_service` 是最小的合法例子。内层源码里没有此前缀这几个字。前缀在内层看见请求之前被剥掉，内层看见的世界从 `/` 开始。模块 13 的 `ServeDir`、模块 35 的 gRPC 都挂在这个槽里。模块 44 会不靠路由、手写一个服务。

## `legacy_rest`

```rust
async fn legacy_rest(Path(rest): Path<String>) -> String {
    format!("legacy service rest path: '{rest}' (prefix /legacy was stripped)\n")
}
```

**做什么**

回显剥掉 `/legacy` 之后的剩余路径。
