---
title: 05 · 提取器
description: 从请求里取出路径、查询、正文和标头。读正文的提取器必须是最后一个参数。
crate: module-05-extractors
sidebar:
  order: 50
---

## 你会学到什么

- 提取器是什么：**任意一个 handler 参数**，Axum 在函数运行前从请求里填好
- 两个提取器 trait，以及该用哪一个：

  | Trait | 拿到 | 读正文？ | 可以放在哪 |
  | --- | --- | --- | --- |
  | `FromRequestParts` | `&mut Parts` + `state` | 否 | 任意参数 |
  | `FromRequest` | 整个 `Request` + `state` | 是 | **最后一个**参数 |

- 每一个内置提取器，逐个讲：`Path`（单个、元组、结构体、`HashMap`）、`RawPathParams`、`Query`（结构体、`HashMap`）、`RawQuery`、`Json`、`Form`、`RawForm`、`HeaderMap`、`TypedHeader`、`Bytes`、`Method` / `Uri` / `Version`、`MatchedPath`、`NestedPath`、`OriginalUri`、`ConnectInfo`、`Extension`、`Request`
- `Option<T>` 提取器（`OptionalFromRequest[Parts]`）和 `Result<T, Rejection>`
- 提取器的顺序，以及为什么读正文的那个必须放在最后
- **自己写**提取器：`FromRequestParts`（`ApiKey`）和它的 `Option` 形式、读正文的 `FromRequest`（`PlainLines`）、组合提取器（`ClientInfo`），以及自定义拒绝类型

## 前置条件

- 已完成模块 04（路由，以及 `/{param}` 这种行）

## 如何运行

```bash
cargo run -p module-05-extractors
```

本模块监听 [http://127.0.0.1:3005](http://127.0.0.1:3005) （通过 `AXUM_PORT` 修改）。

## 端点

### 第 1–7 课 · 核心提取器

| 方法 | 路径 | 状态 | 提取器 |
| --- | --- | --- | --- |
| GET | `/` | 200 | 用 JSON 列出各课端点 |
| GET | `/products/{product_id}` | 200 / 400 | [路径](/modules/05-extractors/01-path/) · 把这一段解析成 `u32`，非数字到不了 handler |
| GET | `/users/{user_id}/posts/{post_id}` | 200 / 400 | [路径](/modules/05-extractors/01-path/) · 按顺序把两段收成元组 |
| GET | `/search?q=axum&page=2&sort=stars` | 200 / 400 | [查询](/modules/05-extractors/02-query/) · `q` 必填，`page` 和 `sort` 没给就是 `None` |
| POST | `/users` | 201 / 400 / 415 / 422 | [JSON](/modules/05-extractors/03-json/) · 按 `application/json` 读入结构体，返回 201 |
| POST | `/orders/{order_id}?priority=high` | 200 / 400 / 422 | [提取器顺序](/modules/05-extractors/04-order/) · 先路径，再查询，最后 JSON 正文 |
| POST | `/feedback` | 200 / 415 / 422 | [表单](/modules/05-extractors/05-form/) · 读 `application/x-www-form-urlencoded` |
| GET | `/theme`、`/theme/{name}` | 200 | [可选](/modules/05-extractors/06-option/) · 没有路径段是 `None`，有则是 `Some` |
| POST | `/optional-json` | 200 / 400 | [可选](/modules/05-extractors/06-option/) · 没有 JSON 内容类型时是 `None`；类型在但正文坏了仍是 400 |
| POST | `/strict-json` | 200 / 422 | [可选](/modules/05-extractors/06-option/) · 把拒绝收成 `Result`，handler 里再决定响应 |
| GET | `/headers` | 200 | [请求信息](/modules/05-extractors/07-request/) · 列出客户端送来的全部标头 |
| POST | `/echo-raw` | 200 | [请求信息](/modules/05-extractors/07-request/) · 正文按原始字节原样送回 |
| GET | `/meta/route` | 200 | [请求信息](/modules/05-extractors/07-request/) · 报告匹配到的路由模式，不是具体 URL |
| GET | `/ip` | 200 | [请求信息](/modules/05-extractors/07-request/) · 返回对端套接字地址 |

### 第 8 课 · 其余内置提取器

| 方法 | 路径 | 提取器 |
| --- | --- | --- |
| GET | `/all-params/{org}/{repo}` | [其余内置](/modules/05-extractors/08-kit/) · 按名字收集全部路径参数，保持字符串 |
| GET | `/repo-struct/{org}/{repo}` | [其余内置](/modules/05-extractors/08-kit/) · 按参数名填进结构体字段 |
| GET | `/raw-params/{org}/{repo}` | [其余内置](/modules/05-extractors/08-kit/) · 按出现顺序给出名字和值，不做类型解析 |
| GET | `/query-map?a=1&b=2` | [其余内置](/modules/05-extractors/08-kit/) · 收下任意查询键，不校验 |
| GET | `/raw-query?anything=goes` | [其余内置](/modules/05-extractors/08-kit/) · 交出未解析的查询串；没有 `?` 时是 `None` |
| GET | `/uri-parts` | [其余内置](/modules/05-extractors/08-kit/) · 取出方法、URI 和 HTTP 版本 |
| GET | `/inner/where` | [其余内置](/modules/05-extractors/08-kit/) · 比较剥掉前缀后的路径、原始 URI 和嵌套前缀 |
| GET | `/extension` | [其余内置](/modules/05-extractors/08-kit/) · 读出 layer 放进请求的值；没放则是 `None` |
| GET | `/typed-header` | [其余内置](/modules/05-extractors/08-kit/) · 把 `User-Agent` 解析成类型 |
| POST | `/raw-form` | [其余内置](/modules/05-extractors/08-kit/) · 表单正文按原始字节交出，不反序列化 |
| POST | `/whole-request` | [其余内置](/modules/05-extractors/08-kit/) · 一次拿走方法、标头和未读正文 |

### 第 9 课 · 自己写

| 方法 | 路径 | 你要写的 |
| --- | --- | --- |
| GET | `/custom/api-key` | [自己写](/modules/05-extractors/09-custom/) · 从 `x-api-key` 取出并检查形状 |
| GET | `/custom/api-key-optional` | [自己写](/modules/05-extractors/09-custom/) · 没有标头是匿名，标头坏了仍是错误 |
| POST | `/custom/lines` | [自己写](/modules/05-extractors/09-custom/) · 读 `text/plain`，按非空行拆开 |
| GET | `/custom/client` | [自己写](/modules/05-extractors/09-custom/) · 一个参数同时给出套接字地址和 `User-Agent` |

## 关键概念

```rust
// Body extractors last, everything else before.
async fn add_order_line(
    Path(order_id): Path<u32>,          // 1. path segments
    Query(priority): Query<Priority>,   // 2. query string
    Json(line): Json<OrderLine>,        // 3. the body — always last
) -> Json<Value> { /* .. */ }
```

读正文的提取器放在最后，其余的放在前面。

### 写一个 `FromRequestParts` 提取器（不读正文）

```rust
struct ApiKey(String);

impl<S: Send + Sync> FromRequestParts<S> for ApiKey {
    type Rejection = ApiKeyRejection;            // any type that is IntoResponse

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let value = parts.headers.get("x-api-key").ok_or(ApiKeyRejection::Missing)?;
        /* validate, then */ Ok(ApiKey(value.to_str().unwrap().to_string()))
    }
}
```

拒绝类型只要实现 `IntoResponse`。

### 写一个 `FromRequest` 提取器（读正文）

```rust
impl<S: Send + Sync> FromRequest<S> for PlainLines {
    type Rejection = PlainLinesRejection;

    async fn from_request(request: Request, state: &S) -> Result<Self, Self::Rejection> {
        /* check content-type, then delegate the reading (and the size limit) to Bytes: */
        let bytes = Bytes::from_request(request, state).await.map_err(PlainLinesRejection::BadBody)?;
        /* parse bytes into your type */
    }
}
```

读正文时，把真正的读取和大小限制交给 `Bytes`。

- **0.8 不要写 `#[async_trait]`**。在 impl 里直接写 `async fn`。
- 失败的提取器到不了 handler：它的 `Rejection` 就是这次响应。
- `Option<T>` 只有在 `T: OptionalFromRequest[Parts]` 时才编得过。0.8.9 里这对 `Path`、`Json`、`MatchedPath`、`Extension`、`TypedHeader` 成立，自己的类型写了 impl 也成立。**`Query` 不行**（用结构体里的 `Option` 字段，或读 `RawQuery`）。
- `Result<T, T::Rejection>` 把拒绝变成一个普通的值，可以记录，也可以再发出去。
- 提取器可以组合：在自己的提取器里调用别的提取器（见 `ClientInfo`）。

正文是从网络上陆续到来的字节流，读过一次就没了。方法和标头还在，后面的提取器还能用。所以 `FromRequestParts` 可以出现任意多次、放在任意位置；`FromRequest` 只能有一个，而且必须是最后一个参数。

一次请求走两段。模块 04 的路由先找到 handler，然后 Axum 按参数从左到右填值。某一项失败，后面的参数不再看，函数也不会开始。handler 的第一行因此可以完全信任自己的参数。失败的请求就是这一课：用 `curl -si` 看状态码和标头，拒绝本身是一份真正的响应。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 168" role="img" aria-label="路由先找到 handler，提取器再从左到右填参数。读正文的放在最后。任一失败就停，handler 不运行" style="width:100%;max-width:40rem;height:auto">
  <path d="M108 48 H124 M212 48 H228 M324 48 H340 M468 48 H484 M320 72 V108" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="8" y="24" width="100" height="48" rx="6"/>
    <rect x="124" y="24" width="88" height="48" rx="6"/>
    <rect x="228" y="24" width="96" height="48" rx="6"/>
    <rect x="340" y="24" width="128" height="48" rx="6"/>
    <rect x="484" y="24" width="144" height="48" rx="6"/>
    <rect x="124" y="108" width="392" height="36" rx="6"/>
  </g>
  <g fill="currentColor" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" dominant-baseline="central">
    <text x="28" y="42">路由</text>
    <text x="22" y="60" font-size="12" fill-opacity="0.72">找到 handler</text>
    <text x="146" y="42">Path</text>
    <text x="140" y="60" font-size="12" fill-opacity="0.72">只看 parts</text>
    <text x="246" y="42">Query</text>
    <text x="242" y="60" font-size="12" fill-opacity="0.72">只看 parts</text>
    <text x="358" y="42">Json / Form</text>
    <text x="356" y="60" font-size="12" fill-opacity="0.72">读正文，必须最后</text>
    <text x="516" y="42">handler</text>
    <text x="500" y="60" font-size="12" fill-opacity="0.72">参数已经干净</text>
    <text x="148" y="126">任一失败就停，后面的参数不再看</text>
  </g>
</svg>
<figcaption>第一段是路由，第二段是提取器。标签不对是 415，读不懂是 400，形状不对是 422。都通过之后，返回值再进模块 03 的漏斗。</figcaption>
</figure>

三句话够用。415 是标签不对，提取器还没看正文。400 是读不懂。422 是读懂了，但形状不对。宽容也有三档，选最严的那一档：普通提取器让失败停掉请求；`Option` 允许没有，坏了仍是错；`Result` 把拒绝交回 handler，由你决定。

要哪一块，就写哪一种参数：

- 地址里的一段，用 `Path`（数字、元组或结构体），见 [路径](/modules/05-extractors/01-path/) 和 [其余内置](/modules/05-extractors/08-kit/)
- 问号后面的过滤和页码，用带结构体的 `Query`，见 [查询](/modules/05-extractors/02-query/)
- JSON 正文用 `Json`，浏览器表单用 `Form`
- 原始字节用 `Bytes`，整份请求用 `Request`，见 [请求信息](/modules/05-extractors/07-request/) 和 [其余内置](/modules/05-extractors/08-kit/)

签名可以当一句话来读。`add_order_line` 从路径拿订单号，从查询拿可选的优先级，从正文拿一行 JSON，再返回 JSON。不必打开函数体，就知道这个端点收什么、回什么。

### 讲完这一课最常问的

- 一个 handler 能写两个 `Json` 吗？不能。正文只有一份，只能读一次。
- 用 `Json` 还是 `Form`？浏览器表单用 `Form`，应用或别的服务用 `Json`。很多服务两条路由都提供。
- 校验放在提取器还是 handler？形状和格式放在提取器。「这个用户名是否已被占用」放在服务层，模块 15 再写。
- 自定义提取器和中间件有什么差别？提取器只服务那些在参数里要它的 handler。中间件包住经过某个路由的每一个请求。模块 10 讲后者。
- 怎么看见拒绝的文字？用 `curl -si`。拒绝是一份带状态码和正文的响应。
- 提取器会把服务变慢吗？只慢在它老实做的那点工作：解析数字、解析 JSON。这些成本本来也要在每个 handler 里手写一遍。

下面按操作往下读，每一页只比上一页多一种做法：

1. [路径](/modules/05-extractors/01-path/) — `Path` 把路径段变成类型；解析失败到不了 handler
2. [查询](/modules/05-extractors/02-query/) — `Query` 把查询串收成结构体；必填字段缺了是 400
3. [JSON](/modules/05-extractors/03-json/) — `Json` 读正文；类型不对是 415，不是 JSON 是 400，形状不对是 422
4. [提取器顺序](/modules/05-extractors/04-order/) — 读正文的提取器必须放在最后一个参数
5. [表单](/modules/05-extractors/05-form/) — `Form` 读 `application/x-www-form-urlencoded`
6. [可选](/modules/05-extractors/06-option/) — `Option` 表示没有这份数据；`Result` 把拒绝收成值
7. [请求信息](/modules/05-extractors/07-request/) — 标头、原始字节、匹配到的路由模式、对端地址
8. [其余内置](/modules/05-extractors/08-kit/) — 同一批提取器的其它形状：`HashMap`、结构体、原始串、请求行、扩展
9. [自己写](/modules/05-extractors/09-custom/) — 实现 `FromRequestParts` 或 `FromRequest`，拒绝类型实现 `IntoResponse`

## 可运行的例子

例子跟上面这九页走，页首是可点的地址。

## 试一试

```bash
BASE=http://127.0.0.1:3005
JSON='content-type: application/json'

# --- the core ---
curl -s  $BASE/products/7                                   # 200 Path<u32>
curl -si $BASE/products/abc                                 # 400 parse rejection
curl -s  $BASE/users/7/posts/3                              # 200 tuple
curl -s  "$BASE/search?q=axum&page=2&sort=stars"            # 200 typed query
curl -si $BASE/search                                       # 400 missing q
curl -si -X POST -H "$JSON" -d '{"username":"darshan","age":25}' $BASE/users   # 201
curl -si -X POST -d 'nope' $BASE/users                      # 415
curl -si -X POST -H "$JSON" -d '{"username":"x"}' $BASE/users                  # 422 wrong shape
curl -si -X POST -H "$JSON" -d '{bad' $BASE/users                              # 400 not JSON
curl -si -X POST -H "$JSON" -d '{"sku":"D1","quantity":3}' "$BASE/orders/88?priority=high"
curl -si -X POST -d 'name=A&rating=5&comment=ok' $BASE/feedback               # Form
curl -s  $BASE/theme && curl -s $BASE/theme/dark            # Option<Path>
curl -si -X POST $BASE/optional-json                        # Option None
curl -si -X POST -H "$JSON" -d '{"message":"hi"}' $BASE/optional-json
curl -si -X POST -H "$JSON" -d '{bad' $BASE/optional-json                    # 400: optional means absent, not forgiven
curl -si -X POST -H "$JSON" -d '{bad' $BASE/strict-json     # Result arm
curl -s  -H 'x-my-header: hi' $BASE/headers
curl -si -X POST -d 'raw!!!' $BASE/echo-raw
curl -s  $BASE/meta/route && curl -s $BASE/ip

# --- the rest of the kit ---
curl -s  $BASE/all-params/tokio-rs/axum
curl -s  $BASE/repo-struct/tokio-rs/axum
curl -s  $BASE/raw-params/tokio-rs/axum
curl -s  "$BASE/query-map?a=1&b=2"
curl -s  "$BASE/raw-query?anything=goes"  && curl -s $BASE/raw-query     # Some / None
curl -s  $BASE/uri-parts
curl -s  $BASE/inner/where                                  # NestedPath vs OriginalUri vs Uri
curl -s  $BASE/extension                                    # Some(BuildInfo), None(NeverAttached)
curl -s  -A 'my-client/1.0' $BASE/typed-header
curl -si $BASE/typed-header -H 'user-agent:'                # empty/missing header -> rejection
curl -s  -X POST -d 'a=1&b=2' $BASE/raw-form
curl -s  -X POST -d 'anything' $BASE/whole-request

# --- build your own ---
curl -si $BASE/custom/api-key                               # 401 missing
curl -si -H 'x-api-key: nope' $BASE/custom/api-key          # 400 malformed
curl -si -H 'x-api-key: ak_12345678' $BASE/custom/api-key   # 200
curl -s  $BASE/custom/api-key-optional                      # anonymous
curl -s  -H 'x-api-key: ak_12345678' $BASE/custom/api-key-optional
curl -si -X POST -H 'content-type: text/plain' --data-binary $'one\ntwo\n\nthree' $BASE/custom/lines
curl -si -X POST -H "$JSON" -d '{}' $BASE/custom/lines      # 415 from our own rejection
curl -s  $BASE/custom/client
```

第一行是地址，第二行是 JSON 的内容类型，后面改端口或改标签只改这两处。命令分成三组：前七课、其余内置、自己写的提取器。同一组里成功和失败挨在一起。右边的注释先盖住，自己猜状态再跑。失败的请求不是课出错了，拒绝本身就是这一课。空的 `user-agent` 那一行会拒绝：标头在、但里面是空的，和根本没有，都不算数。

## 常见错误

- 把读正文的提取器放在前面（`Json` 在 `Path` 之前）。编译错误：最后一个提取器占有可消费的正文。
- 以为 `Option<Query<T>>` 能用，因为旧教程这么写。0.8.9 的 `Query` 没有 `OptionalFromRequestParts`。用结构体里的 `Option` 字段，或读 `RawQuery`。
- 以为缺少 JSON 的 `content-type` 是 400。类型缺失或错误是 **415**；文本不是 JSON（或合法 JSON 后面还有垃圾）是 **400**；合法 JSON 但形状不对、字段类型不对是 **422**。
- 在自定义提取器上写 `#[async_trait]`。删掉它。0.8 在 trait 里直接写 `async fn`。
- 只为 `ApiKey` 实现了 `FromRequestParts`，然后写 `Option<ApiKey>`。还要写 `OptionalFromRequestParts`。
- 忘了 `into_make_service_with_connect_info::<SocketAddr>()`。这时 `ConnectInfo` 会在运行时失败。
- 把 `Query<HashMap>` 当成校验。它什么都收（规则在模块 09）。
- 元组里的两段 `Path` 都是数字时写反了。编译器不会抱怨，数据会悄悄对调。参数多于一个时，用字段名对上的结构体，见 [路径](/modules/05-extractors/01-path/)。

## 练习

1. 添加 `GET /multiply/{a}/{b}`，用 `Path<(u16, u16)>`，并试 `a=65536`。
2. 给 `/typed-header` 加上 `Option<TypedHeader<UserAgent>>`，这样缺少标头也能过。
3. 写 `RequestId`，一个 `FromRequestParts` 提取器，读取 `x-request-id`，没有就生成一个。
4. 写 `CsvBody`，一个 `FromRequest` 提取器，把 `text/csv` 解析成 `Vec<Vec<String>>`。
5. `/ip` 在有 `X-Forwarded-For` 时回显它，否则用直接的套接字地址（模块 32 的引子）。
6. 让 `ApiKey` 也接受 `Authorization: Bearer ak_...`，并返回同样的拒绝类型。

加练：把练习 3 和练习 4 用在同一个 handler 里。
