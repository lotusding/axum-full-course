---
title: 尾斜杠与服务
description: /docs 和 /docs/ 是两条路径。route_service 与 fallback_service 挂的是服务。
sidebar:
  label: 尾斜杠与服务
  order: 49
---

普通 `.route` 把 `/docs` 和 `/docs/` 当成两条路径。`route_with_tsr` 登记一种，把另一种重定向过来。[服务挂载](/modules/04-routing/07-nest-service/) 用 `nest_service` 把服务挂在一个前缀上；这一页的 `route_service` 挂在一条路径上，`fallback_service` 挂在 `/svc` 子树的其余路径上。`nest` 会先剥掉 `/svc`，服务看到的是剩余路径。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 500" role="img" aria-label="尾斜杠与服务：docs 与 docs/ 是两枝，svc 有自己的其余路径" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V324 M16 108 H47 M16 180 H47 M16 252 H47 M16 324 H47 M52 334 V468 M52 396 H83 M52 468 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="52" cy="180" r="5"/><circle cx="52" cy="252" r="5"/><circle cx="52" cy="324" r="5"/><circle cx="88" cy="396" r="5"/><circle cx="88" cy="468" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="36" height="28" rx="6"/>
    <rect x="72" y="94" width="60" height="28" rx="6"/>
    <rect x="400" y="94" width="48" height="28" rx="6"/>
    <rect x="72" y="166" width="69" height="28" rx="6"/>
    <rect x="400" y="166" width="48" height="28" rx="6"/>
    <rect x="72" y="238" width="87" height="28" rx="6"/>
    <rect x="400" y="238" width="104" height="28" rx="6"/>
    <rect x="72" y="310" width="51" height="28" rx="6"/>
    <rect x="108" y="382" width="69" height="28" rx="6"/>
    <rect x="400" y="382" width="48" height="28" rx="6"/>
    <rect x="108" y="454" width="39" height="28" rx="6"/>
    <rect x="400" y="454" width="152" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">/</text>
    <text x="84" y="108" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">docs</text>
    <text x="412" y="108" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="84" y="180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">docs/</text>
    <text x="412" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">308</text>
    <text x="84" y="252" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">service</text>
    <text x="412" y="252" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">service_fn</text>
    <text x="84" y="324" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">svc</text>
    <text x="120" y="396" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">known</text>
    <text x="412" y="396" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="120" y="468" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">…</text>
    <text x="412" y="468" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">fallback_service</text>
  </g>
</svg>
<figcaption><code>docs</code> 和 <code>docs/</code> 是两枝，不是父子。<code>svc</code> 下面的 <code>…</code> 只接住这一枝的其余路径。</figcaption>
</figure>

[GET /docs/](http://127.0.0.1:3004/docs/) · [GET /docs](http://127.0.0.1:3004/docs) · [GET /service](http://127.0.0.1:3004/service) · [GET /svc/known](http://127.0.0.1:3004/svc/known) · [GET /svc/anything](http://127.0.0.1:3004/svc/anything)

```rust
    let svc_routes = Router::new()
        .route(
            "/known",
            get(|| async { "svc/known is a normal handler row\n" }),
        )
        .fallback_service(service_fn(hand_written_service));
```

```rust
        .route_with_tsr("/docs", get(docs_page))
        .route_service("/service", service_fn(hand_written_service))
        .nest("/svc", svc_routes)
```

| 挂载 | 范围 |
| --- | --- |
| `route_service` | 一条路径 |
| `nest_service` | 一个前缀 |
| `fallback_service` | 其余全部 |

## `docs_page`

```rust
async fn docs_page() -> Html<&'static str> {
    Html("<h1>Docs</h1><p>reached via /docs (and /docs/ redirects here)</p>")
}
```

**做什么**

`route_with_tsr("/docs", ..)` 登记 `/docs`，并把 `/docs/` 重定向到 `/docs`。登记 `"/docs/"` 时，方向相反。

**为什么重要**

普通 Axum 把 `/docs` 和 `/docs/` 当成两条路径，`/docs/` 会是 404。对人来说几乎一样，对路由器是另一个地址。用户、爬虫和复制来的链接会随便加斜杠。`route_with_tsr` 住在 axum-extra，不在 Axum 本体。`RouterExt` 是扩展 trait，给不是你写的类型加方法。Cargo 里要打开 `routing` 这个 feature，本模块已经打开。它登记你写的那一种，并把另一种用 308 重定向过来。登记带斜杠的形式，方向会反过来。登记你希望用户最终落到的那一种。模块 12 的层可以不重定向，把两种写法合成一条。

**小技巧**

把路径改成带斜杠的那一种，两个地址都打一次。重定向会掉过头来。看完改回去。集合那一行没有这个工具，带尾斜杠会落到主 fallback 的 JSON 404。

## `hand_written_service`

```rust
async fn hand_written_service(request: Request) -> Result<Response, Infallible> {
    let body = format!("hand-written service saw path '{}'\n", request.uri().path());
    let mut response = (StatusCode::OK, Body::from(body)).into_response();
    response
        .headers_mut()
        .insert("x-served-by", HeaderValue::from_static("service_fn"));
    Ok(response)
}
```

**做什么**

每个请求都回答自己看到的路径。

**为什么重要**

`Infallible` 是一种不可能存在的类型。`Result<Response, Infallible>` 就是在说这个服务总会回答。里面三步：用看到的路径拼一句，用状态和正文造响应，再插上 `x-served-by`。`service_fn` 把这个普通异步函数变成真正的服务。`ServeDir`、gRPC、反向代理都是这个形状。Handler 是加上提取器的服务；这里没有提取器。

`route_service` 把同一份服务挂在一条路径上。`nest_service` 挂在一个前缀上。`fallback_service` 接住子树里其余的路径：已知的走自己的行，其余掉进服务。文件服务和代理就是这个形状。
