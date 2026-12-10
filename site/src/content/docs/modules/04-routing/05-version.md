---
title: 版本
description: 两个 nest，内部路径相同，handler 各写各的。
sidebar:
  label: 版本
  order: 45
---

还是 [嵌套](/modules/04-routing/03-nest/) 的 `nest`。内部路径都是 `/hello`，前缀分成 `/v1` 和 `/v2`，handler 各写各的。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 356" role="img" aria-label="版本：v1 和 v2 下面都是 hello" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V252 M16 108 H47 M16 252 H47 M52 118 V180 M52 180 H83 M52 262 V324 M52 324 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="88" cy="180" r="5"/><circle cx="52" cy="252" r="5"/><circle cx="88" cy="324" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="36" height="28" rx="6"/>
    <rect x="72" y="94" width="42" height="28" rx="6"/>
    <rect x="108" y="166" width="69" height="28" rx="6"/>
    <rect x="400" y="166" width="48" height="28" rx="6"/>
    <rect x="72" y="238" width="42" height="28" rx="6"/>
    <rect x="108" y="310" width="69" height="28" rx="6"/>
    <rect x="400" y="310" width="48" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">/</text>
    <text x="84" y="108" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">v1</text>
    <text x="120" y="180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">hello</text>
    <text x="412" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="84" y="252" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">v2</text>
    <text x="120" y="324" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">hello</text>
    <text x="412" y="324" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
  </g>
</svg>
<figcaption>两枝的下一段都是 <code>hello</code>，前缀分成 <code>v1</code> 和 <code>v2</code>。</figcaption>
</figure>

[GET /v1/hello](http://127.0.0.1:3004/v1/hello) · [GET /v2/hello](http://127.0.0.1:3004/v2/hello)

```rust
    let v1_routes = Router::new().route("/hello", get(v1_hello));
    let v2_routes = Router::new().route("/hello", get(v2_hello));
```

```rust
        .nest("/v1", v1_routes)
        .nest("/v2", v2_routes)
```

**为什么重要**

`nest("/v1", ...)` 加上 `nest("/v2", ...)` 是 Axum 里最省事的版本切换：内部路径相同，handler 各写各的。已经发布的 URL 是对每个客户端的承诺。行为一改就会弄坏旧客户端时，在旧版旁边再挂一份新版，两份一起活一段时间。URL 最好试，日志里也最好认。放在标头里地址更干净，但从浏览器试更麻烦。模块 18 会把版本当成 API 设计再比较一次。

## `v1_hello`

```rust
async fn v1_hello() -> &'static str {
    "v1 hello: plain string responses\n"
}
```

**做什么**

返回一行纯文本。

## `v2_hello`

```rust
async fn v2_hello() -> &'static str {
    "v2 hello: same path, whole new handlers — routes are the contract\n"
}
```

**做什么**

同一条内部路径 `/hello`，另一句正文。路由就是这份契约。
