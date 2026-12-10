---
title: 合并
description: merge 不加前缀。两边都有 fallback 时，先 reset_fallback。
sidebar:
  label: 合并
  order: 44
---

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 212" role="img" aria-label="合并：admin/keys 是写好的完整路径" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V108 M16 108 H47 M52 118 V180 M52 180 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="88" cy="180" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="36" height="28" rx="6"/>
    <rect x="72" y="94" width="69" height="28" rx="6"/>
    <rect x="108" y="166" width="60" height="28" rx="6"/>
    <rect x="400" y="166" width="48" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">/</text>
    <text x="84" y="108" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">admin</text>
    <text x="120" y="180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">keys</text>
    <text x="412" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
  </g>
</svg>
<figcaption>这一枝没有被 <code>nest</code> 套上前缀。<code>/admin/keys</code> 是合并进来时就写好的完整路径。</figcaption>
</figure>

[嵌套](/modules/04-routing/03-nest/) 的 `nest` 负责起名。`merge` 把一条已经写好完整路径的路由接进来，不加前缀。两边都声明了 fallback 时，构造会 panic，所以先 `reset_fallback()`。

[GET /admin/keys](http://127.0.0.1:3004/admin/keys)

```rust
    let admin_routes = Router::new()
        .route("/admin/keys", get(admin_keys))
        .reset_fallback();
```

```rust
        .merge(admin_routes)
```

## `admin_keys`

```rust
async fn admin_keys() -> &'static str {
    "admin api keys: none, this module merges routers, not secrets\n"
}
```

**做什么**

返回一行说明。这条路径写在被合并的路由自己身上，是完整的 `/admin/keys`。

**为什么重要**

`merge` 不加前缀。`nest` 给子树起名，`merge` 把别人写好的路接进来。功能拆成各自的文件时用它：用户、账单、管理，主文件把它们接成一张表。也可以一边 `nest`、一边 `merge`。两边都声明了 fallback 时，Axum 无法决定用谁的 404，构造时会 panic。`.reset_fallback()` 是让这份路由忘掉自己的 fallback，改用主路由的那一份。这里重置的是一份空的 fallback，模式和「两边都有」时一样。合并之前问一句：谁的 404 会赢。

**小技巧**

给这份路由自己加一份 `fallback`，再去掉 `reset_fallback()`。两边都带着显式 fallback 去 `merge`，服务器在构造路由时 panic。放回去就好了。
