---
title: 03 · Handler 与第一批响应
description: 各种内置响应类型、带正文的状态码、重定向，以及 IntoResponse。
crate: module-03-handlers-responses
sidebar:
  order: 30
---

## 你会学到什么

- Handler 是普通的 async 函数，不需要结构体、宏或 trait
- 每一种内置响应类型：`&'static str`、`String`、`Html<T>`、`Json<T>`、`StatusCode`
- 通过 `(StatusCode, T)` 响应元组，让状态码**带上**正文
- 用 `NoContent`（204）表示没有正文的成功
- `Redirect::to`（303）、`Redirect::temporary`（307）、`Redirect::permanent`（308）
- 健康检查端点的写法
- 返回 `impl IntoResponse`，以及在有多个分支的 handler 里使用 `.into_response()`
- 一张涵盖每一种内置返回类型的参考表（`/types`）
- 非 200 状态的 `Json`，以及带明确内容类型的原始字节

## 前置条件

- 已完成模块 02（你会用 `curl -i`，也认识状态码）

## 如何运行

```bash
cargo run -p module-03-handlers-responses
```

本模块监听 [http://127.0.0.1:3003](http://127.0.0.1:3003) （通过 `AXUM_PORT` 修改）。

## 端点

| 方法 | 路径 | 状态 | 内容类型 | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/` | 200 | text/html | [文本](/modules/03-handlers-responses/01-text/) · 用 `Html<&'static str>` 列出本课全部端点 |
| GET | `/greeting` | 200 | text/plain | [文本](/modules/03-handlers-responses/01-text/) · 请求时拼一句，返回新分配的 `String` |
| GET | `/page` | 200 | text/html | [HTML](/modules/03-handlers-responses/02-html/) · `Html` 把正文标成 `text/html`，浏览器才会渲染 |
| GET | `/user` | 200 | application/json | [JSON](/modules/03-handlers-responses/03-json/) · 序列化视图结构体，并标上 `application/json` |
| GET | `/created` | 201 | text/plain | [状态码](/modules/03-handlers-responses/04-status/) · 元组一次给出 201 和正文 |
| GET | `/teapot` | 418 | text/plain | [状态码](/modules/03-handlers-responses/04-status/) · 带正文的 418 |
| GET | `/no-content` | 204 | — | [状态码](/modules/03-handlers-responses/04-status/) · `NoContent`：204，正文长度为 0 |
| GET | `/old-page` | 303 → `/page` | — | [重定向](/modules/03-handlers-responses/05-redirect/) · `Redirect::to`：303，下一步改用 GET |
| GET | `/moved` | 308 → `/` | — | [重定向](/modules/03-handlers-responses/05-redirect/) · `Redirect::permanent`：308，方法和正文都保留 |
| GET | `/health` | 200 | application/json | [健康检查](/modules/03-handlers-responses/06-health/) · 进程还在就返回一小段 JSON |
| GET | `/maybe?mode=json` | 200 | 视 `mode` 而定 | [多种返回](/modules/03-handlers-responses/07-into-response/) · `json`、`html` 或省略；三个分支各自 `.into_response()`，汇成同一个 `Response` |
| GET | `/types` | 200 | application/json | [多种返回](/modules/03-handlers-responses/07-into-response/) · 用 JSON 列出每种返回类型会变成什么响应 |
| GET | `/temporary` | 307 → `/page` | — | [重定向](/modules/03-handlers-responses/05-redirect/) · `Redirect::temporary`：307，原样重发方法和正文 |
| GET | `/json-created` | 201 | application/json | [状态码](/modules/03-handlers-responses/04-status/) · 201，再带上一份 `Json` 正文 |
| GET | `/plain-bytes` | 200 | text/plain | [多种返回](/modules/03-handlers-responses/07-into-response/) · 标头数组配上字节切片，自己标明内容类型 |

## 关键概念

```rust
async fn created_with_body() -> (StatusCode, &'static str) {
    (StatusCode::CREATED, "created")
}

async fn no_content() -> NoContent {
    NoContent
}

async fn redirect_permanent() -> Redirect {
    Redirect::permanent("/")
}
```

本课程中每条响应都遵守的规则：**handler 的返回值必须实现 `IntoResponse`。** 元组、`Html`、`Json`、`StatusCode`、`Redirect`、`NoContent`，以及两边都实现时的 `Result<T, E>`。

Handler 是路由命中后被调用的 `async fn`。`.route` 传入函数本身，写成 `get(handler)`，不是 `get(handler())`。本课不读请求；提取器在模块 05。

没有可修改的响应对象。返回一个值，编译器保证每条路径正好一次响应。Axum 调用这个值的 `IntoResponse`，由此决定状态、标头和正文。看函数签名，就知道客户端会收到什么。

![各种返回类型都实现 IntoResponse，经 into_response 变成 Response，再由 Hyper 写出字节](/images/modules/03/into-response.png)

包装类型（`Html`、`Json`）改的是 `Content-Type`，不改字节。元组的形状是 `(状态码, …标头, 正文)`：状态码在最前，正文在最后。

![每种内置返回类型对应的状态码、内容类型和备注。状态列的横线表示由返回值决定](/images/modules/03/built-in-return-type.png)

![按要交出的内容选择返回类型：不变的文本、会变的文本、页面、数据、新资源和无正文的成功](/images/modules/03/decision-list.png)

### 到网络上

1. Handler 返回一个值。
2. `IntoResponse` 把它变成状态、标头、正文。
3. 外层 layer 可以查看或改写，例如日志和压缩（模块 10、11）。
4. Hyper 写出状态行、标头、空行、正文。长度已知则加 `Content-Length`；长度未知的流用分块传输（模块 26）。`Date` 自动出现。

下面按返回类型往下读，每一页只比上一页多一种类型：

1. [文本](/modules/03-handlers-responses/01-text/) — 不变的 `&'static str`，和请求时拼出来的 `String`
2. [HTML](/modules/03-handlers-responses/02-html/) — `Html` 把正文标成 `text/html`
3. [JSON](/modules/03-handlers-responses/03-json/) — `Json` 序列化并标成 `application/json`
4. [状态码](/modules/03-handlers-responses/04-status/) — 元组一次给出状态和正文；`NoContent` 是 204
5. [重定向](/modules/03-handlers-responses/05-redirect/) — `Redirect` 写 `Location`；303、307、308 差在方法和缓存
6. [健康检查](/modules/03-handlers-responses/06-health/) — 进程还在就返回一小段 JSON
7. [多种返回](/modules/03-handlers-responses/07-into-response/) — 分支类型不同时，各自 `.into_response()`

## 可运行的例子

例子跟上面这七页走，页首是可点的地址。

## 试一试

```bash
BASE=http://127.0.0.1:3003

curl -si $BASE/greeting                          # dynamic String, plain text
curl -si $BASE/page                              # text/html — view in a browser too
curl -s  $BASE/user                              # JSON
curl -si $BASE/created                           # 201 + body in one response
curl -si $BASE/teapot                            # 418 + body
curl -si $BASE/no-content                        # 204, zero-length body
curl -si $BASE/old-page                          # 303 + location: /page
curl -siL $BASE/old-page                         # -L follows it (200 from /page)
curl -si $BASE/moved                             # 308
curl -s  $BASE/health                            # {"status":"ok",...}
curl -si $BASE/temporary                         # 307 (method preserved)
curl -si $BASE/json-created                      # 201 + JSON body
curl -s  "$BASE/maybe?mode=json"                 # three types, one handler
curl -s  $BASE/types                             # reference table of return types
curl -si $BASE/plain-bytes                       # bytes + explicit content-type
```

## 常见错误

- 对永远不变的正文返回 `String`。应使用 `&'static str`。差别是每次请求一次分配，还是无需分配的字节（模块 40 会测量这一点）。
- 把状态码和正文做成**两个**响应。一个元组一次就能完成。
- 本意是「什么都没发生」，却用空正文回复 200。应使用 `NoContent`（204），这样客户端才能区分「成功但没有数据」和「成功」。
- 自己用 `String` 正文去设置 `Location`。`Redirect` 会替你处理标头、状态和 URI 编码。
- URL 已经永久改变后仍返回 303。这该用 308。

- 从 `if`/`else` 分支返回不同类型。编译器会拒绝。在每个分支上调用 `.into_response()`（见 `/maybe`），或返回 `Response`。
- 原始字节忘记设置内容类型。它们默认是 `application/octet-stream`。

## 练习

1. 添加 `GET /bye`，返回 `(StatusCode::OK, &'static str)` 元组，然后再加 `HEAD /bye`（比较 `curl -I` 与 `curl -s`）。
2. 让 `/health` 包含一个值为数字 3 的 `module` 字段。
3. 串起两次重定向：`/a` → `/b` → `/page`，并用 `curl -sL` 跟随。
4. 添加 `GET /created-no-body`，只使用 `StatusCode::CREATED`，并比较两个 created 端点的 `curl -si` 输出。
5. 在 `/page` 中返回一张列出各端点的 HTML `<table>`（每个路由一行）。
