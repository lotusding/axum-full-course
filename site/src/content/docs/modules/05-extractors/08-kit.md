---
title: 其余内置
description: Path 和 Query 的其它形状，以及请求行、扩展和整个 Request。
sidebar:
  label: 其余内置
  order: 58
---

前面各页是每种提取器的一种形状。这一页是菜单，不是一顿饭：不是每周都用，但要知道它们在。其余形状包括 `Path` 的 `HashMap`、结构体和 `RawPathParams`，`Query` 的 `HashMap` 和 `RawQuery`，请求行，嵌套路径，`Extension`，`TypedHeader`，`RawForm`，以及整个 `Request`。带类型的查询结构体在 [查询](/modules/05-extractors/02-query/)。写上类型，Axum 填好，模式和前面一样。

[GET /all-params/tokio-rs/axum](http://127.0.0.1:3005/all-params/tokio-rs/axum) · [GET /repo-struct/tokio-rs/axum](http://127.0.0.1:3005/repo-struct/tokio-rs/axum) · [GET /raw-params/tokio-rs/axum](http://127.0.0.1:3005/raw-params/tokio-rs/axum) · [GET /query-map?a=1&b=2](http://127.0.0.1:3005/query-map?a=1&b=2) · [GET /raw-query?anything=goes](http://127.0.0.1:3005/raw-query?anything=goes) · [GET /raw-query](http://127.0.0.1:3005/raw-query) · [GET /uri-parts](http://127.0.0.1:3005/uri-parts) · [GET /inner/where](http://127.0.0.1:3005/inner/where) · [GET /extension](http://127.0.0.1:3005/extension) · [GET /typed-header](http://127.0.0.1:3005/typed-header) · [POST /raw-form](http://127.0.0.1:3005/raw-form) · [POST /whole-request](http://127.0.0.1:3005/whole-request)

## `all_params_map`

```rust
async fn all_params_map(Path(params): Path<HashMap<String, String>>) -> Json<HashMap<String, String>> {
    Json(params)
}
```

**做什么**

按名字收集每一个路径参数，类型保持字符串。

**为什么重要**

参数是动态的，或个数很多、事先不知道名字时，不必写元组或结构体。这里不做解析，值一直是字符串。

## `repo_struct`

```rust
#[derive(Deserialize)]
struct RepoRef {
    org: String,
    repo: String,
}
```

```rust
async fn repo_struct(Path(repo): Path<RepoRef>) -> String {
    format!("org = {}, repo = {}\n", repo.org, repo.repo)
}
```

**做什么**

serde 按参数名填字段，所以签名里的顺序不再重要，和元组不同。

**为什么重要**

结构体自己说明字段含义，改路由时也更稳。字段名必须和 `{param}` 的名字一致。

## `raw_params`

```rust
async fn raw_params(params: RawPathParams) -> String {
    let mut out = String::from("raw path params:\n");
    for (name, value) in &params {
        out.push_str(&format!("  {name} = {value}\n"));
    }
    out
}
```

**做什么**

按它们在 URL 里出现的顺序给出 `(name, value)`。百分号已解码，不会解析成类型。

**为什么重要**

中间件或通用代码不知道参数叫什么名字时用它。很少写在 handler 里。一层要记下某条路由有哪些参数、又不知道名字时，它是对的工具。

## `query_map`

```rust
async fn query_map(Query(params): Query<HashMap<String, String>>) -> Json<HashMap<String, String>> {
    Json(params)
}
```

**做什么**

收下任意查询键。

**为什么重要**

原样转发的过滤条件很好用，拿来当校验就危险，因为它什么都不查。规则在模块 09。重复的键只留最后一个值。`?tag=a&tag=b` 要用 `axum_extra::extract::Query` 加 `Vec`。

## `raw_query`

```rust
async fn raw_query(RawQuery(query): RawQuery) -> String {
    match query {
        Some(text) => format!("raw query string: '{text}'\n"),
        None => "no query string at all (RawQuery was None)\n".to_string(),
    }
}
```

**做什么**

把未解析的查询串交成 `Option<String>`。完全没有 `?` 时是 `None`。

**为什么重要**

这是自定义解析的出口，也是 0.8.9 里「可选查询」的老实答案。

## `uri_parts`

```rust
async fn uri_parts(method: Method, uri: Uri, version: Version) -> String {
    format!("method = {method}\npath   = {}\nquery  = {:?}\nhttp   = {version:?}\n", uri.path(), uri.query())
}
```

**做什么**

三个很小的提取器，取出请求行本身：方法、URI、HTTP 版本。

**为什么重要**

嵌套路由里的 `Uri` 看到的路径没有 nest 前缀。下面的 `OriginalUri` 看到的是完整的。模块 02 用整个 `Request` 做同一件事。现在是三个小参数，读起来更清楚。

## `nested_where`

```rust
        .nest("/inner", Router::new().route("/where", get(nested_where)))
```

```rust
async fn nested_where(nested: NestedPath, OriginalUri(original): OriginalUri, uri: Uri) -> String {
    format!(
        "NestedPath  = {}\nOriginalUri = {original}\nUri         = {uri}\n",
        nested.as_str()
    )
}
```

**做什么**

`Uri` 看到 `/where`。`OriginalUri` 看到 `/inner/where`。`NestedPath` 报告这个路由被嵌套时的前缀 `/inner`。

**为什么重要**

模块 04 说，嵌套里的 handler 看不见自己的前缀。这里是那个缺口：要做重定向或拼链接时，可以问 `NestedPath` 和 `OriginalUri`，不必把前缀写死。

## `extension_demo`

```rust
#[derive(Clone)]
struct BuildInfo {
    version: &'static str,
    module: u8,
}
```

```rust
#[derive(Clone)]
struct NeverAttached;
```

```rust
        // Extension values are attached as a layer (Module 07 compares this
        // with State).
        .layer(Extension(BuildInfo { version: "0.1.0", module: 5 }));
```

```rust
async fn extension_demo(
    Extension(info): Extension<BuildInfo>,
    missing: Option<Extension<NeverAttached>>,
) -> String {
    format!(
        "BuildInfo: version {}, module {}\nNeverAttached present: {}\n",
        info.version,
        info.module,
        missing.is_some()
    )
}
```

**做什么**

读出另一层放进请求的值。可选形式把「没人放」变成 `None`，而不是 500。`NeverAttached` 从未放进去，所以一直是 `None`。

**为什么重要**

中间件（模块 10）用 `Extension` 把当前用户、请求 id 交给后面的 handler。什么时候改用 `State`，模块 07 说明。

## `typed_header_demo`

```rust
async fn typed_header_demo(TypedHeader(agent): TypedHeader<UserAgent>) -> String {
    format!("you are: {}\n", agent.as_str())
}
```

**做什么**

把标头解析成真正的类型（`headers` crate）。

**为什么重要**

不用自己处理字符串。标头自己的解析规则直接就有，例如模块 19 的 `Authorization<Bearer>`。标头缺失或是空的，都会拒绝。要容忍没有，写成 `Option<TypedHeader<..>>`。练习 2 就是这个。

**小技巧**

`curl -H 'user-agent:'` 会把标头发出去，值是空的。提取器照样拒绝。空的和没有的，都不是一份合法的 `User-Agent`。

## `raw_form`

```rust
async fn raw_form(RawForm(bytes): RawForm) -> String {
    format!("raw form body ({} bytes): {}\n", bytes.len(), String::from_utf8_lossy(&bytes))
}
```

**做什么**

表单正文按 `Bytes` 交出，不反序列化。

**为什么重要**

签名校验（webhook）是对对方发来的原始字节算的。先解析，校验就会对不上。

## `whole_request`

```rust
async fn whole_request(request: Request) -> String {
    let (parts, body) = request.into_parts();
    let size = axum::body::to_bytes(body, 1024 * 1024).await.map(|b| b.len()).unwrap_or(0);
    format!("{} {} with {} header(s) and {} body byte(s)\n", parts.method, parts.uri, parts.headers.len(), size)
}
```

**做什么**

一次拿走方法、标头和还没读的正文。

**为什么重要**

`Request` 自己就是一个 `FromRequest` 提取器，是「全都给我」的那一端。这里最多读 1 MB，再报告方法、地址、标头个数和正文大小。模块 02 用过整份请求。中间件和代理用的也是这个形状。
