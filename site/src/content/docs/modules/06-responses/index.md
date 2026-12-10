---
title: 06 · 响应
description: 响应是状态、若干部件，最后才是正文。部件装饰，正文必须放在最后。
crate: module-06-responses
sidebar:
  order: 60
---

## 你会学到什么

- 响应的语法：`(StatusCode, 部件..., 正文)`。**部件**负责装饰，**正文**放在最后
- `IntoResponse`（正文这一侧）和 `IntoResponseParts`（装饰这一侧）
- 每一种内置响应，逐个讲（见 [内置](/modules/06-responses/07-kit/)）：文本、字节、`Html`、`Json`、`Body`、`Response`、`NoContent`、`Redirect`、`()`、`Result`、状态码、标头数组、`HeaderMap`、`AppendHeaders`、`Extension`
- 用 `Response::builder` 手工拼出整份 `Response`
- 手写 cookie：原始的 `Set-Cookie` 线上格式（cookie jar 在模块 21）
- 按 `Accept` 标头做内容协商
- 文件下载的标头：`Content-Disposition: attachment`，以及安全的文件名
- `201 Created` 加上 `Location`
- **自己写**响应类型：`Created<T>`、`ApiEnvelope<T>`、`Csv`
- **自己写**响应部件：带类型的 `CacheControl`，以及一个会失败的 `LinkHeader`
- 用 `Body::from_stream` 流式发送正文

## 前置条件

- 模块 03（内置响应类型）和模块 05（提取器、`HeaderMap`）

## 如何运行

```bash
cargo run -p module-06-responses
```

本模块监听 [http://127.0.0.1:3006](http://127.0.0.1:3006) （通过 `AXUM_PORT` 修改）。

## 端点

| 方法 | 路径 | 状态 | 课 |
| --- | --- | --- | --- |
| GET | `/` | 200 | 用 JSON 列出各课端点 |
| GET | `/built` | 202 | [手写](/modules/06-responses/01-builder/) · 用 `Response::builder` 按状态、标头、正文拼一份响应 |
| GET | `/version/{name}` | 200 | [元组](/modules/06-responses/02-tuple/) · 返回 `x-api-version` 标头和 JSON 正文 |
| GET | `/stamped` | 418 | [部件](/modules/06-responses/03-parts/) · 状态、自定义部件、`AppendHeaders` 和正文排在同一个元组里 |
| GET | `/cookies` | 200 | [Cookie](/modules/06-responses/04-cookie/) · 手写一条 `Set-Cookie` |
| GET | `/negotiate` | 200 | [协商](/modules/06-responses/05-negotiate/) · 按 `Accept` 选 JSON、HTML 或纯文本 |
| GET | `/download/{filename}` | 200 | [下载](/modules/06-responses/06-download/) · 用 `Content-Disposition: attachment` 让浏览器另存为 |
| GET | `/response-kit` | 200 | [内置](/modules/06-responses/07-kit/) · 列出每种内置返回值变成什么样 |
| GET | `/items/{id}` | 201 | [自己写响应](/modules/06-responses/08-types/) · 返回 201、`Location` 和 JSON |
| GET | `/envelope` | 200 | [自己写响应](/modules/06-responses/08-types/) · 用 `{ data, meta }` 包住载荷，并加上 API 版本标头 |
| GET | `/report.csv` | 200 | [自己写响应](/modules/06-responses/08-types/) · 把行拼成 `text/csv` |
| GET | `/cache/{mode}` | 200 | [自己写部件](/modules/06-responses/09-own-parts/) · 按路径选择 `no-store`、`public` 或 `private` |
| GET | `/fallible-part/{value}` | 200 / 500 | [自己写部件](/modules/06-responses/09-own-parts/) · 标头值合法就写 `Link`，含控制字符则整份响应换成 500 |
| GET | `/stream` | 200 | [流](/modules/06-responses/10-stream/) · 每 300 毫秒发出一块正文 |

## 关键概念

```rust
// The grammar: [status] [parts...] body
(StatusCode::CREATED, [(header::LOCATION, "/items/9")], Json(item))
(CacheControl::NoStore, AppendHeaders([...]), "body")
```

语法是：可选的状态，然后若干部件，最后是正文。响应正好有一份正文。部件可以叠很多，正文把这句话说完。正文放在中间，或放两份正文，编译器都不认。

这是提取器的镜像。`IntoResponse` 是整份回答，放在最后。`IntoResponseParts` 是装饰，放在正文前面。Axum 先按状态起一份新响应，再从左到右走部件。每一步接过正在组装的响应，加上自己的东西，传给下一项。任何一步返回错误，后面的就不再走，这份错误的响应换掉已经拼好的一切。然后外层 layer 还可以改（模块 10、11、12），最后 Hyper 写出状态行、标头、空行和正文。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 168" role="img" aria-label="元组从左到右：状态，然后部件，最后正文。部件失败则整份换成错误响应，否则经 layer 交给 Hyper" style="width:100%;max-width:40rem;height:auto">
  <path d="M116 48 H132 M292 48 H308 M428 48 H444 M220 72 V108" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="8" y="24" width="108" height="48" rx="6"/>
    <rect x="132" y="24" width="160" height="48" rx="6"/>
    <rect x="308" y="24" width="120" height="48" rx="6"/>
    <rect x="444" y="24" width="184" height="48" rx="6"/>
    <rect x="132" y="108" width="296" height="36" rx="6"/>
  </g>
  <g fill="currentColor" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" dominant-baseline="central">
    <text x="36" y="42">状态</text>
    <text x="24" y="60" font-size="12" fill-opacity="0.72">先起一份响应</text>
    <text x="168" y="42">部件，从左到右</text>
    <text x="156" y="60" font-size="12" fill-opacity="0.72">装饰，可以有很多</text>
    <text x="344" y="42">正文</text>
    <text x="332" y="60" font-size="12" fill-opacity="0.72">正好一份</text>
    <text x="468" y="42">layer，然后 Hyper</text>
    <text x="460" y="60" font-size="12" fill-opacity="0.72">写出状态行和正文</text>
    <text x="148" y="126">部件失败：整份换成这份错误</text>
  </g>
</svg>
<figcaption>从左到右装饰。任何一件失败，已经拼好的都不再发出。状态和标头先离开；流开始之后就不能再改状态。</figcaption>
</figure>

### 自己写响应类型：实现 `IntoResponse`

```rust
struct Created<T> { location: String, body: T }

impl<T: Serialize> IntoResponse for Created<T> {
    fn into_response(self) -> Response {
        match HeaderValue::from_str(&self.location) {
            Ok(loc) => (StatusCode::CREATED, [(header::LOCATION, loc)], Json(self.body)).into_response(),
            Err(_)  => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
        }
    }
}
```

做法是：做一个结构体，`impl IntoResponse`，在里面拼任何元组，再对它调用 `.into_response()`。Axum 没有的格式（CSV、XML、YAML、MessagePack）都是这一个模式。

### 自己写响应部件：实现 `IntoResponseParts`

```rust
impl IntoResponseParts for CacheControl {
    type Error = Infallible;                       // or your own IntoResponse error
    fn into_response_parts(self, mut res: ResponseParts) -> Result<ResponseParts, Self::Error> {
        res.headers_mut().insert(header::CACHE_CONTROL, /* value */);
        Ok(res)
    }
}
// usable anywhere before the body:  (CacheControl::NoStore, "hello")
```

- 部件是可复用的装饰。部件返回 `Error` 时，**这份错误的响应换掉整份元组**。
- `[(K, V); N]` 和 `HeaderMap` 会**替换**同名标头。`AppendHeaders` **保留重复项**（`Set-Cookie`）。
- 流式正文不缓冲：大文件的内存保持平稳（模块 26–30 在这上面继续）。
- 不要信任 URL 里带来的文件名，放进标头之前先剥掉。做法在 [下载](/modules/06-responses/06-download/)。

下面按操作往下读，每一页只比上一页多一种做法：

1. [手写](/modules/06-responses/01-builder/) — `Response::builder` 从状态、标头、正文拼出一份 `Response`
2. [元组](/modules/06-responses/02-tuple/) — `(部件, 正文)`，元组自己就是 `IntoResponse`，不必再写 impl
3. [部件](/modules/06-responses/03-parts/) — `IntoResponseParts` 给已有响应加装饰；`AppendHeaders` 保留同名标头
4. [Cookie](/modules/06-responses/04-cookie/) — 手写 `Set-Cookie` 的线上格式
5. [协商](/modules/06-responses/05-negotiate/) — 按 `Accept` 选 JSON、HTML 或纯文本
6. [下载](/modules/06-responses/06-download/) — `Content-Disposition: attachment`，文件名先剥掉危险字符
7. [内置](/modules/06-responses/07-kit/) — 每种返回值变成什么样
8. [自己写响应](/modules/06-responses/08-types/) — `impl IntoResponse`：`Created`、`ApiEnvelope`、`Csv`
9. [自己写部件](/modules/06-responses/09-own-parts/) — 不会失败的 `CacheControl`，和失败后整份元组被换掉的 `LinkHeader`
10. [流](/modules/06-responses/10-stream/) — `Body::from_stream`，一块一块发出去，不先缓冲

### 怎么选

- 一两个标头：元组里放标头数组。
- 可能重复的标头，例如 `Set-Cookie`：`AppendHeaders`。
- 要反复用的装饰：写成部件。要反复用的整份形状：写成响应类型。
- 元组表达不了：用 `Response::builder`。

### 习惯

这些不是规定。

- 全应用只选一种正文风格：裸数据，或信封。两种混用是唯一不该做的。
- 创建回答 201，并带上 `Location`。无话可说的成功是 204。
- 来自外面的文本要变成标头时，走一条会失败的路，不要 `unwrap`。
- 缓存要故意设。个人数据用 `no-store` 或 `private`。公开数据可以用 `public` 加一个说得通的 `max-age`。不设的话，浏览器和代理会自己猜。
- 大的东西用流，并且在第一块发出去之前做完检查。状态码要诚实，监控比人先读到它。

### 讲完这一课最常问的

- `IntoResponse` 和 `IntoResponseParts` 差在哪？前者变成整份响应，放在最后。后者装饰一份正在组装的响应，放在正文前面。
- 要自己写 `Content-Length` 吗？不用。长度已知时服务器会加。长度未知，例如流，就改用分块传输。
- 自己的 API 要用信封吗？这是设计选择。信封让客户端只解析一种形状，也有地方放元数据。裸正文更简单。选定一种，到处用。
- 什么时候手写 `Response`，什么时候用元组？几乎都用元组。要精确控制，或写更底层的东西时，再用 builder。
- 流开始之后为什么不能改状态？状态行和标头是线上的第一批字节，发出去就回不来。中途失败时，连接提前结束，客户端得自己处理。检查做在开流之前。
- 能流式发 JSON 吗？能。常见做法是一行一个 JSON 对象。模块 26 就是这样。
- 标头名区分大小写吗？不区分。惯例是小写，库发出去的也是小写。客户端抱怨大小写，问题在客户端。

## 可运行的例子

例子跟上面这十页走，页首是可点的地址。

## 试一试

```bash
BASE=http://127.0.0.1:3006

curl -si $BASE/built                                  # 202 + x-built-by header
curl -si $BASE/version/axum                           # x-api-version + JSON
curl -si $BASE/stamped                                # 418, x-trace-id, x-deprecation, x-course-module
curl -si $BASE/cookies                                # Set-Cookie: visitor=yes; ...
curl -s  $BASE/negotiate
curl -s  -H 'Accept: application/json' $BASE/negotiate
curl -s  -H 'Accept: text/html' $BASE/negotiate
curl -si $BASE/download/notes.md                      # attachment; filename="notes.md"
curl -s  $BASE/response-kit
curl -si $BASE/items/9                                # 201 + Location: /items/9
curl -si $BASE/envelope                               # {"data":[..],"meta":{..}}
curl -si $BASE/report.csv                             # text/csv attachment
curl -si $BASE/cache/public && curl -si $BASE/cache/no-store
curl -si $BASE/fallible-part/ok                       # 200 + Link header
curl -si $BASE/fallible-part/a%0Ab                    # 500 from the part's own error
curl -N -s $BASE/stream                               # chunks arrive one by one
```

第一行把地址放进 `BASE`。这些命令大多带 `-si`，因为这一课看的是标头。右边的注释先盖住，自己猜标头，再跑。协商那三行：一条不带 `Accept`，一条要 JSON，一条要 HTML。缓存那一行用 `&&` 把两种模式连起来比。会失败的部件那两行，一行通过，一行被部件自己换成 500。最后一行是流，要大写 `N`，否则 curl 可能攒到结束才一次显示。

## 常见错误

- 把正文放在元组里除了**最后**以外的任何位置。编译器会拒绝。
- 以为 `[(SET_COOKIE, a), (SET_COOKIE, b)]` 会发出两份 cookie。它只留一份。要用 `AppendHeaders`。
- 对用户文本调用 `HeaderValue::from_str` 再 `unwrap()`。控制字符会让它失败。要处理这个错误。
- 对一个 `Serialize` 可能失败的类型返回 `Json`，却没料到运行时会是 500。
- 用未清洗的 `format!("attachment; filename=\"{user_input}\"")`。这是标头注入。
- 把大文件缓冲进 `Vec<u8>`，而不是流式发送。

## 练习

1. 添加 `GET /moved`，手工返回 `(StatusCode::MOVED_PERMANENTLY, [(LOCATION, "/")])`。
2. 写 `ApiEnvelope::paged(data, page, total)`，给 `Meta` 加上分页字段。
3. 添加 `Etag(String)` 响应部件（值里有引号就失败），用在 `/envelope` 上。
4. 写 `Xml(String)`，模式和 `Csv` 一样，内容类型是 `application/xml`。
5. 让 `/stream` 发送 `data: ..\n\n` 帧，并用 `curl -N` 打开（模块 25 SSE 的预告）。
6. 用 `AppendHeaders` 从 `/cookies` 发出两份 `Set-Cookie`。

加练：把练习 2 和练习 3 做在一起，信封带上分页，再挂一个 ETag。
