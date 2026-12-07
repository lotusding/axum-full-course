---
title: 02 · Rust 与 HTTP 基础
description: async、trait、HTTP 请求的构成，以及方法、状态码和 REST。
crate: module-02-rust-http-essentials
sidebar:
  order: 20
---

## 你会学到什么

- `async fn`、`.await` 与 Tokio 运行时：handler 等待时实际发生了什么
- trait 与泛型：`IntoResponse`、`FromRequest` 和 `Handler` 所基于的两个概念
- 闭包与 `move`：每个 `tokio::spawn` 和每个 `.layer(from_fn(..))` 的形态
- 用 `Arc` + `Mutex` 在任务之间共享数据
- `serde`：结构体与 JSON 的来回转换
- `Result` 与 `?` 运算符：把错误当作值
- HTTP 结构：请求行、URL、标头、正文（拆开一个真实请求）
- 方法、状态码，以及一张 REST 图（资源 + 动词 + 状态）
- 逐个说明 `curl` 的参数（并给出对应的 httpie）

## 前置条件

- 已完成模块 01
- 基本的 Rust 语法（结构体、枚举、`match`）

## 如何运行

```bash
cargo run -p module-02-rust-http-essentials
```

本模块监听 [http://127.0.0.1:3002](http://127.0.0.1:3002) （通过 `AXUM_PORT` 修改）。

## 端点

| 方法 | 路径 | 状态 | 课 |
| --- | --- | --- | --- |
| GET | `/` | 200 | 列出各课端点，每条一行说明 |
| GET | `/async-basics` | 200 | 1 · 暂停 200 ms，但不挡住服务器 |
| GET | `/serde-roundtrip` | 200 | 2 · 解析固定 JSON，改完再打印回去 |
| GET | `/counter` | 200 | 3 · 一次请求、三个任务、同一个计数器 |
| GET | `/status/created` · `bad-request` · `teapot` · `rate-limited` · `server-error` · `maintenance` | 201 / 400 / 418 / 429 / 500 / 503 | 4 · 201 已创建、400 无法解析、418 茶壶、429 请求过多、500 内部错误、503 暂不可用 |
| POST | `/only-post` | 200（GET → 405） | 5 · 只登记 POST，其他方法由 Axum 回 405 |
| GET | `/maybe-fail` | 200 / 503 | 6 · 偶数 200，奇数用 `?` 提前返回 503 |
| GET | `/traits-generics` | 200 | 7 · 跑一遍泛型、`impl Trait` 和 `dyn Trait` |
| GET | `/closures` | 200 | 8 · `Fn`、`FnMut`，以及 `move` 之后再 `spawn` |
| ANY | `/anatomy` | 200 | 9 · 回显你发来的请求行、标头和正文 |
| GET | `/rest-map` | 200 | 10 · 把资源、动词、状态码表成 JSON |
| GET | `/curl-cheatsheet` | 200 | 10 · 本课用到的 curl 参数，并给出 httpie 对应写法 |

## 关键概念

```rust
// A trait is a promise; a generic function accepts anything that keeps it.
trait Describe { fn describe(&self) -> String; }
fn describe_all<T: Describe>(items: &[T]) -> Vec<String> { /* .. */ }

// `?` returns early with the error, converting it with `From`.
fn coin_flip(nanos: u32) -> Result<&'static str, StatusCode> { /* .. */ }
async fn maybe_fail() -> Result<String, StatusCode> {
    let verdict = coin_flip(nanos)?;
    Ok(format!("..{verdict}"))
}
```

- `.await` 是**挂起点**（suspension point），不是休眠：与此同时，线程会去处理其他请求。
- 派生出的任务比 handler 活得更久，因此它必须**拥有**自己要用的数据 → `move`。
- Axum 的 `Handler`、`IntoResponse` 和 `FromRequest` 都是普通 trait。一旦 trait 和泛型变得平常，这个框架就不再像魔法。
- 请求只是一段文本：`METHOD /path?query HTTP/1.1`，若干标头行，一个空行，以及可选的正文。
- **安全**方法从不改动数据；**幂等**方法可以安全地重试。

## 可运行的例子

- AsyncBasics — `/async-basics`
- SerdeRoundtrip — `/serde-roundtrip`
- ArcMutexCounter — `/counter`
- StatusTour — `/status/*`
- MethodsAndResult — `/only-post`、`/maybe-fail`
- TraitsGenericsClosures — `/traits-generics`、`/closures`
- HttpAnatomy — `/anatomy`、`/rest-map`、`/curl-cheatsheet`

## 试一试

```bash
BASE=http://127.0.0.1:3002

curl -s  $BASE/async-basics               # ~200 ms, runtime stays free
curl -s  $BASE/serde-roundtrip            # parsed + re-served JSON
curl -s  $BASE/counter                    # always exactly 3000
curl -si $BASE/status/teapot              # 418
curl -si $BASE/only-post                  # 405 + Allow header
curl -si -X POST $BASE/only-post          # 200
curl -s  $BASE/maybe-fail                 # run it a few times: 200 or 503
curl -s  $BASE/traits-generics
curl -s  $BASE/closures

# Anatomy: compare what you SENT (curl -v) with what the server SAW.
curl -s -X POST -H 'x-demo: 1' -d 'hello' "$BASE/anatomy?lesson=9"
curl -v -X POST -d 'hello' $BASE/anatomy 2>&1 | head -20

curl -s $BASE/rest-map
curl -s $BASE/curl-cheatsheet
```

## 常见错误

- 在 handler 中使用 `std::thread::sleep`。这会阻塞工作线程。请使用 `tokio::time::sleep(..).await`。
- 跨 `.await` 持有 `std::sync::Mutex` 的 guard。几纳秒尚可，遇到 I/O 则有风险（模块 07 会展示 tokio 的锁）。
- 派生任务时忘记 `move`，得到 “borrowed value does not live long enough”。
- 以为 `POST` 是幂等的。重试 POST 可能创建两个资源。
- 把动词放进 URL（`/createBook`），而不是放进方法（`POST /books`）。

## 练习

1. 为第三种类型添加 `Describe` 的 impl，并在 `/traits-generics` 中打印它。
2. 把 `/counter` 改成 8 个 worker × 5,000 次递增。最终结果是否仍然精确？
3. 添加 `GET /status/gone`，返回 `410 Gone`。
4. 向 `/anatomy` 发送带有三个自定义标头的请求，并在输出中找到它们。
5. 把 `/counter` 中的 `Mutex<u64>` 换成 `AtomicU64`（模块 07 会正式做这件事）。
