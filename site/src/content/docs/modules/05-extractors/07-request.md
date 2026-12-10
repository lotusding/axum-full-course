---
title: 请求信息
description: 标头、原始字节、匹配到的路由模式和对端地址。
sidebar:
  label: 请求信息
  order: 57
---

标头、匹配到的路由模式和对端地址都不读正文，可以放在任意参数。`Bytes` 读正文，必须放在最后。`ConnectInfo` 要在 `main` 里用 `into_make_service_with_connect_info`，否则请求到来时会拒绝。带类型的标头在 [其余内置](/modules/05-extractors/08-kit/)。

[GET /headers](http://127.0.0.1:3005/headers) · [POST /echo-raw](http://127.0.0.1:3005/echo-raw) · [GET /meta/route](http://127.0.0.1:3005/meta/route) · [GET /ip](http://127.0.0.1:3005/ip)

```rust
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .await
    .expect("server stopped unexpectedly");
```

## `read_headers`

```rust
async fn read_headers(headers: HeaderMap) -> String {
    let mut listing = String::from("headers the client sent:\n");
    for (name, value) in headers.iter() {
        if let Ok(value) = value.to_str() {
            listing.push_str(&format!("  {name}: {value}\n"));
        }
    }
    listing
}
```

**做什么**

拿走整个 `HeaderMap` 并格式化出来。

**为什么重要**

`HeaderMap` 是原始的那一套。认证令牌和 `User-Agent` 在模块 09 的 `TypedHeader` 之前都从这里来。名字都是小写，模块 02 说过。不是纯文本的值会被跳过，因为标头值理论上可以是任意字节。标头不消耗正文，所以可以再加上 `Path` 或 `Query`，这份集合仍然是完整的，也可以放在参数列表的任何位置。

## `echo_raw`

```rust
async fn echo_raw(body: Bytes) -> Bytes {
    body
}
```

**做什么**

把正文直接收成 `Bytes`，再原样送回去。

**为什么重要**

这是不解析任何东西的最原始正文。送回去时标的是 `application/octet-stream`，就是模块 03 那个二进制标签。提取器就是请求各部分的带类型视图。这也是读正文的提取器，必须放在最后。模块 26–27 在这个模型上做真正的流（`Body::from_stream`、`Multipart`）。今天要看的是签名：`async fn(body: Bytes)`。

## `route_info`

```rust
async fn route_info(path: MatchedPath) -> String {
    format!("matched route pattern: {}\n", path.as_str())
}
```

**做什么**

`MatchedPath` 报告匹配到的模式，和具体 URL 无关。

**为什么重要**

指标、限流和按路由的配置要的是「哪一个端点」，不是「哪一条具体路径」，否则每个具体 URL 都算一条，基数会胀开。`/products/42` 和 `/products/43` 在这里收成同一个行名。模块 37 的 tracing span 读的是同一个值。

## `client_ip`

```rust
async fn client_ip(ConnectInfo(info): ConnectInfo<SocketAddr>) -> String {
    format!(
        "client socket: {info}\n(behind a proxy this is the proxy — Module 32 covers headers)\n"
    )
}
```

**做什么**

`ConnectInfo<SocketAddr>` 返回对端地址。`into_make_service_with_connect_info` 做的是另一件小事：每个新连接造一个 service，并记下是谁连上来的，提取器以后才能找到。没有这行，服务器能启动，但请求到来时这个提取器会失败，因为它要的东西从没被记下来。

**为什么重要**

真正部署时，直接看到的 IP 是代理的（`X-Forwarded-For` 的规则在模块 32）。本地服务、管理 API 和限流的键仍然每天用它（模块 17）。

**小技巧**

在 `main` 里去掉 `into_make_service_with_connect_info`，改成直接把 `app` 交出去。服务器能启动。再请求这个端点，提取器失败，因为要的地址从没被记下来。看完放回去。
