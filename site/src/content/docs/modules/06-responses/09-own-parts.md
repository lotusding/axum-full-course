---
title: 自己写部件
description: CacheControl 不会失败，LinkHeader 失败时换掉整份响应。
sidebar:
  label: 自己写部件
  order: 69
---

[部件](/modules/06-responses/03-parts/) 的 `TraceId` 不会失败，`Error` 是 `Infallible`。`CacheControl` 也是。`LinkHeader` 会失败：`Error` 自己实现 `IntoResponse`，失败时发出去的是这份错误，整份元组被换掉。

[GET /cache/public](http://127.0.0.1:3006/cache/public) · [GET /cache/no-store](http://127.0.0.1:3006/cache/no-store) · [GET /cache/private](http://127.0.0.1:3006/cache/private) · [GET /fallible-part/ok](http://127.0.0.1:3006/fallible-part/ok) · [GET /fallible-part/a%0Ab](http://127.0.0.1:3006/fallible-part/a%0Ab)

## `CacheControl`

```rust
enum CacheControl {
    NoStore,
    Public { max_age: u32 },
    Private { max_age: u32 },
}
```

```rust
impl IntoResponseParts for CacheControl {
    type Error = Infallible;

    fn into_response_parts(self, mut res: ResponseParts) -> Result<ResponseParts, Self::Error> {
        let text = match self {
            CacheControl::NoStore => "no-store".to_string(),
            CacheControl::Public { max_age } => format!("public, max-age={max_age}"),
            CacheControl::Private { max_age } => format!("private, max-age={max_age}"),
        };
        // Our own strings are always valid, but stay panic-free anyway.
        let value = HeaderValue::from_str(&text).unwrap_or_else(|_| HeaderValue::from_static("no-store"));
        res.headers_mut().insert(header::CACHE_CONTROL, value);
        Ok(res)
    }
}
```

**做什么**

用枚举代替魔术字符串。实现 `IntoResponseParts`，所以可以放在元组里正文之前的任何位置。

**为什么重要**

部件是可复用的装饰。用枚举是因为纯文本可以拼错。`no-store` 少一个字母，没有人抱怨，缓存会悄悄坏掉。枚举拼错就编不过。`Error = Infallible`，因为这个部件不会失败。万一拼出来的文本仍不是合法标头值，就退回 `no-store`，那是最安全的选择，也不 panic。

`public` 表示共享缓存（例如 CDN）和浏览器都可以留一份。`private` 表示只有这个用户自己的浏览器可以留，因为内容是个人的。`no-store` 表示谁都不留，适合敏感数据。`max-age` 是这份副本算新鲜的秒数。`public` 这里是 3600 秒，一小时。`private` 是 60 秒。其余都是 `no-store`。handler 自己不去写标头。

## `cache_demo`

```rust
async fn cache_demo(Path(mode): Path<String>) -> Response {
    let cache = match mode.as_str() {
        "public" => CacheControl::Public { max_age: 3600 },
        "private" => CacheControl::Private { max_age: 60 },
        _ => CacheControl::NoStore,
    };
    (cache, format!("cache mode: {mode}\n")).into_response()
}
```

**做什么**

路径是 `public` 或 `private` 时用对应的 `max-age`，其余都是 `no-store`。

## `LinkHeader`

```rust
struct LinkHeader(String);
```

```rust
struct InvalidHeader(String);
```

```rust
impl IntoResponse for InvalidHeader {
    fn into_response(self) -> Response {
        (StatusCode::INTERNAL_SERVER_ERROR, format!("invalid header value: {}\n", self.0)).into_response()
    }
}
```

```rust
impl IntoResponseParts for LinkHeader {
    type Error = InvalidHeader;

    fn into_response_parts(self, mut res: ResponseParts) -> Result<ResponseParts, Self::Error> {
        let value = HeaderValue::from_str(&self.0).map_err(|_| InvalidHeader(format!("{:?}", self.0)))?;
        res.headers_mut().insert(header::LINK, value);
        Ok(res)
    }
}
```

**做什么**

在组装响应时校验 `Link` 的值。`HeaderValue::from_str` 失败就返回 `InvalidHeader`，那是 500。

**为什么重要**

`IntoResponseParts::Error` 自己必须是 `IntoResponse`。部件失败时，发出去的是这份错误的响应，正文、状态和其他部件都丢掉。一个坏部件不会交出半份合法响应。`Link` 用来指向相关地址，例如列表的下一页，或要预加载的文件。路径提取器会把 `%0A` 解码成真正的换行，这个换行到不了线上。

**小技巧**

一种设计是拒绝，像现在这样变成 500。另一种是悄悄修好再继续，像 `TraceId` 换成固定值。两种都成立，差别在这一份 `Error`。看完若改过，放回去。

## `fallible_part`

```rust
async fn fallible_part(Path(value): Path<String>) -> (LinkHeader, &'static str) {
    (LinkHeader(value), "the Link header was accepted\n")
}
```

**做什么**

路径里的文本成为 `Link` 的值。`ok` 通过。`a%0Ab` 是编码后的换行，通不过。
