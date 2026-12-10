---
title: 通配符
description: 通配符接住前缀之后的整段路径。0.8 之前的星号写法会在启动时 panic。
sidebar:
  label: 通配符
  order: 42
---

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 212" role="img" aria-label="通配符：files 下面的整段剩余路径是一个节点" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V108 M16 108 H47 M52 118 V180 M52 180 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="88" cy="180" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="36" height="28" rx="6"/>
    <rect x="72" y="94" width="69" height="28" rx="6"/>
    <rect x="108" y="166" width="87" height="28" rx="6"/>
    <rect x="400" y="166" width="48" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">/</text>
    <text x="84" y="108" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">files</text>
    <text x="120" y="180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">{*path}</text>
    <text x="412" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
  </g>
</svg>
<figcaption><code>{*path}</code> 把这一枝前缀之后的整段收成一个节点，不再按斜杠往下分。</figcaption>
</figure>

[路由表](/modules/04-routing/01-table/) 的 `{item}` 只占一个路径段。`{*path}` 从 `/files/` 起把后面整段都交进来。这是 0.8 的写法，旧的 `*path` 会在启动时 panic。

[GET /files/assets/css/main.css](http://127.0.0.1:3004/files/assets/css/main.css)

```rust
        .route("/files/{*path}", get(wildcard_files))
```

## `wildcard_files`

```rust
async fn wildcard_files(Path(path): Path<String>) -> String {
    format!("wildcard matched remainder: '{path}'\n")
}
```

**做什么**

匹配 `/files/a/b/c.css` 这种路径，把前缀之后的整段交给 handler。

**为什么重要**

参数占一个路径段。通配符占前缀之后的全部剩余，斜杠也算在里面。文件服务、代理和兜底路由都靠它。`{*path}` 是 0.8 的写法，旧教程里单独的 `*path` 会在启动时 panic。带类型的 `Path` 和拒绝响应是模块 05 的内容；这一行只先把路由的词汇走通。模块 13 会把同一位置换成 `nest_service` 上的 `ServeDir`。

**小技巧**

身份放在路径里，筛选放在问号后面。一件物品用路径指明，颜色这类条件属于查询串，模块 05 的 `Query` 来读。
