---
title: 自己写
description: 实现 FromRequestParts 或 FromRequest，拒绝类型实现 IntoResponse。
sidebar:
  label: 自己写
  order: 59
---

内置提取器都是这两个 trait 之一，自己写的也是，没有另一套魔法。`FromRequestParts` 只看 parts，不读正文，可以放在任意参数。`FromRequest` 拿走整个请求，必须是最后一个参数。拒绝类型实现 `IntoResponse`。0.8 不要写 `#[async_trait]`，在 impl 里直接写 `async fn`。`Option<ApiKey>` 还要 `OptionalFromRequestParts`。很多 handler 开头都在做同一项检查时，就该把它收成提取器，让签名带上这个保证。

[GET /custom/api-key](http://127.0.0.1:3005/custom/api-key) · [GET /custom/api-key-optional](http://127.0.0.1:3005/custom/api-key-optional) · [POST /custom/lines](http://127.0.0.1:3005/custom/lines) · [GET /custom/client](http://127.0.0.1:3005/custom/client)

## `ApiKey`

```rust
struct ApiKey(String);
```

**做什么**

提取之后，handler 拿到的 `ApiKey` 已知形状正确：以 `ak_` 开头，至少 8 个字符。

**为什么重要**

这个想法叫 parse, don't validate：提取之后，类型本身就证明钥匙形状正确。检查只发生一次，在提取器里。没有 handler 会再查一遍，也没有 handler 会忘了查。每个接收 `ApiKey` 的 handler 靠签名就是安全的。

## `ApiKeyRejection`

```rust
enum ApiKeyRejection {
    Missing,
    Malformed,
}

impl IntoResponse for ApiKeyRejection {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            ApiKeyRejection::Missing => (StatusCode::UNAUTHORIZED, "missing x-api-key header"),
            ApiKeyRejection::Malformed => (StatusCode::BAD_REQUEST, "x-api-key must look like ak_xxxxxxxx"),
        };
        (status, Json(serde_json::json!({ "error": message }))).into_response()
    }
}
```

**做什么**

每个变体对应一个状态码和一份 JSON 正文。缺标头是 401，形状不对是 400。

**为什么重要**

拒绝就是任何能变成响应的类型，没有别的特殊之处。缺标头是 401，形状不对是 400。模块 08 讲怎么把这些收成整个应用的一种错误。

## `FromRequestParts`

```rust
impl<S> FromRequestParts<S> for ApiKey
where
    S: Send + Sync,
{
    type Rejection = ApiKeyRejection;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let value = parts
            .headers
            .get("x-api-key")
            .ok_or(ApiKeyRejection::Missing)?
            .to_str()
            .map_err(|_| ApiKeyRejection::Malformed)?;
        if value.starts_with("ak_") && value.len() >= 8 {
            Ok(ApiKey(value.to_string()))
        } else {
            Err(ApiKeyRejection::Malformed)
        }
    }
}
```

**做什么**

读 `parts.headers`，检查形状，返回钥匙。

**为什么重要**

`S` 是应用状态，模块 07 才引入。这里不关心状态，所以接受任何 `S`，只要能在线程之间共享（`Send + Sync`）。`&mut Parts` 里没有正文，所以这个 trait 读不到正文。函数体是一条已经会的链：没有标头就是 `Missing`，读不成文本就是 `Malformed`，`?` 提前返回。最后检查 `ak_` 和长度。

## `OptionalFromRequestParts`

```rust
impl<S> OptionalFromRequestParts<S> for ApiKey
where
    S: Send + Sync,
{
    type Rejection = ApiKeyRejection;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Option<Self>, Self::Rejection> {
        if parts.headers.contains_key("x-api-key") {
            <ApiKey as FromRequestParts<S>>::from_request_parts(parts, state).await.map(Some)
        } else {
            Ok(None)
        }
    }
```

**做什么**

标头不在是 `Ok(None)`。标头在但形状不对，仍然是错误。

**为什么重要**

没有这个 impl，`Option<ApiKey>` 在 0.8 编译不过。旧的「把每种拒绝都吞掉」是故意删掉的。这和 [可选](/modules/05-extractors/06-option/) 是同一条规则：没有是匿名，在但坏了仍是错误。很多真实端点是这个形状，谁都能访问，登录了再多给一点。认证模块会把它做成当前用户。

**小技巧**

删掉这段 `OptionalFromRequestParts`。可选的那个 handler 会编不过，因为 `Option<ApiKey>` 不再被允许。看完放回去。

## `needs_api_key`

```rust
async fn needs_api_key(ApiKey(key): ApiKey) -> String {
    format!("welcome, key {key}\n")
}
```

**做什么**

要求一把格式正确的 key，然后打招呼。

## `maybe_api_key`

```rust
async fn maybe_api_key(key: Option<ApiKey>) -> String {
    match key {
        Some(ApiKey(key)) => format!("hello key holder {key}\n"),
        None => "hello anonymous visitor\n".to_string(),
    }
}
```

**做什么**

有钥匙就打招呼，没有就是匿名。

## `PlainLines`

```rust
struct PlainLines(Vec<String>);
```

**做什么**

检查内容类型，读字节，解码 UTF-8，再按非空行拆开。

**为什么重要**

任何自定义正文格式都是这个模式：CSV、XML、MessagePack、protobuf。先看内容类型是不是以 `text/plain` 开头，真正的读取交给 `Bytes`，正文大小限制和读失败的处理都是现成的。再按 UTF-8 解码，按行拆开，去掉空白，丢掉空行。发三行、中间夹一个空行，数出来是 3。发 JSON 过来是 415，话是我们自己写的。练习 4 就是按这个模式写一个 CSV。

## `PlainLinesRejection`

```rust
enum PlainLinesRejection {
    WrongContentType,
    BadBody(BytesRejection),
    NotUtf8,
}

impl IntoResponse for PlainLinesRejection {
    fn into_response(self) -> Response {
        match self {
            PlainLinesRejection::WrongContentType => (
                StatusCode::UNSUPPORTED_MEDIA_TYPE,
                "expected content-type: text/plain\n",
            )
                .into_response(),
            // Reuse the built-in rejection's own status and text.
            PlainLinesRejection::BadBody(rejection) => rejection.into_response(),
            PlainLinesRejection::NotUtf8 => (StatusCode::BAD_REQUEST, "body is not valid UTF-8\n").into_response(),
        }
    }
}
```

**做什么**

内容类型不对是 415。读正文失败沿用 `Bytes` 自己的状态和文本。不是 UTF-8 是 400。

## `FromRequest`

```rust
impl<S> FromRequest<S> for PlainLines
where
    S: Send + Sync,
{
    type Rejection = PlainLinesRejection;

    async fn from_request(request: Request, state: &S) -> Result<Self, Self::Rejection> {
        let is_text = request
            .headers()
            .get(header::CONTENT_TYPE)
            .and_then(|value| value.to_str().ok())
            .is_some_and(|value| value.starts_with("text/plain"));
        if !is_text {
            return Err(PlainLinesRejection::WrongContentType);
        }
        // Delegate the actual reading (and the body-size limit) to Bytes.
        let bytes = Bytes::from_request(request, state)
            .await
            .map_err(PlainLinesRejection::BadBody)?;
        let text = std::str::from_utf8(&bytes).map_err(|_| PlainLinesRejection::NotUtf8)?;
        Ok(PlainLines(
            text.lines().map(str::trim).filter(|line| !line.is_empty()).map(String::from).collect(),
        ))
    }
}
```

**做什么**

内容类型不是 `text/plain` 就拒绝。真正的读取和正文大小限制交给 `Bytes`。

## `plain_lines`

```rust
async fn plain_lines(PlainLines(lines): PlainLines) -> Json<serde_json::Value> {
    Json(serde_json::json!({ "line_count": lines.len(), "lines": lines }))
}
```

**做什么**

数出 `text/plain` 正文里的非空行。

## `ClientInfo`

```rust
struct ClientInfo {
    addr: SocketAddr,
    user_agent: String,
}

impl<S> FromRequestParts<S> for ClientInfo
where
    S: Send + Sync,
{
    type Rejection = Response;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let ConnectInfo(addr) = ConnectInfo::<SocketAddr>::from_request_parts(parts, state)
            .await
            .map_err(IntoResponse::into_response)?;
        let user_agent = parts
            .headers
            .get(header::USER_AGENT)
            .and_then(|value| value.to_str().ok())
            .unwrap_or("unknown")
            .to_string();
        Ok(ClientInfo { addr, user_agent })
    }
}
```

**做什么**

在我们自己的提取器里调用两个已有的提取器：套接字地址和 `User-Agent`。

**为什么重要**

提取器可以组合，像积木还能再拼积木。里面的 `ConnectInfo` 失败时，用 `into_response` 转成 `Response`，那就是这个提取器的拒绝类型。handler 保持一个参数，组合放在一个地方。调用 `/custom/client` 能看见本机地址和 `curl`。模块 09 用 `#[derive(FromRequestParts)]` 替换这份手写，到时候只描述字段。

## `client_summary`

```rust
async fn client_summary(client: ClientInfo) -> String {
    format!("{} using {}\n", client.addr, client.user_agent)
}
```

**做什么**

一个参数，而不是两个。
