---
title: 方法选择
description: any 接受全部方法，on 接受一组，显式 head 可以不构造正文，Path<u32> 解析失败是 400。
sidebar:
  label: 方法选择
  order: 48
---

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 428" role="img" aria-label="方法选择：四条各自独立的路径" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 46 V324 M16 108 H47 M16 180 H47 M16 252 H47 M16 324 H47 M52 334 V396 M52 396 H83" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="52" cy="108" r="5"/><circle cx="52" cy="180" r="5"/><circle cx="52" cy="252" r="5"/><circle cx="52" cy="324" r="5"/><circle cx="88" cy="396" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="36" height="28" rx="6"/>
    <rect x="72" y="94" width="123" height="28" rx="6"/>
    <rect x="400" y="94" width="48" height="28" rx="6"/>
    <rect x="72" y="166" width="141" height="28" rx="6"/>
    <rect x="400" y="166" width="48" height="28" rx="6"/>
    <rect x="456" y="166" width="56" height="28" rx="6"/>
    <rect x="72" y="238" width="105" height="28" rx="6"/>
    <rect x="400" y="238" width="48" height="28" rx="6"/>
    <rect x="456" y="238" width="56" height="28" rx="6"/>
    <rect x="72" y="310" width="123" height="28" rx="6"/>
    <rect x="108" y="382" width="60" height="28" rx="6"/>
    <rect x="400" y="382" width="48" height="28" rx="6"/>
  </g>
  <g fill="currentColor" dominant-baseline="central">
    <text x="48" y="36" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">/</text>
    <text x="84" y="108" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">echo-method</text>
    <text x="412" y="108" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">ANY</text>
    <text x="84" y="180" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">read-or-write</text>
    <text x="412" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="468" y="180" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">POST</text>
    <text x="84" y="252" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">head-demo</text>
    <text x="412" y="252" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
    <text x="468" y="252" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">HEAD</text>
    <text x="84" y="324" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">typed-items</text>
    <text x="120" y="396" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">{id}</text>
    <text x="412" y="396" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">GET</text>
  </g>
</svg>
<figcaption>四枝各自是一行。<code>GET</code> 和 <code>POST</code> 在同一个节点上；<code>{id}</code> 才往下多一段。</figcaption>
</figure>

[路由表](/modules/04-routing/01-table/) 用 `get`、`post`、`put`、`delete` 各选一个方法。这里是另外四种：`any` 接受全部方法，`on` 接受一组，显式 `.head` 不必去构造正文，`Path<u32>` 解析失败时函数不会运行。

[PATCH /echo-method](http://127.0.0.1:3004/echo-method) · [POST /read-or-write](http://127.0.0.1:3004/read-or-write) · [GET /head-demo](http://127.0.0.1:3004/head-demo) · [GET /typed-items/1](http://127.0.0.1:3004/typed-items/1) · [GET /typed-items/abc](http://127.0.0.1:3004/typed-items/abc)

```rust
        .route("/echo-method", any(echo_method))
        .route(
            "/read-or-write",
            on(MethodFilter::GET.or(MethodFilter::POST), read_or_write),
        )
        .route("/head-demo", get(head_demo_get).head(head_demo_head))
        .route("/typed-items/{id}", get(typed_item))
```

| | 谁执行 | 正文 |
| --- | --- | --- |
| 只登记 `get` | Axum 跑 GET handler，再丢掉正文 | 没有 |
| 显式 `.head` | HEAD handler | 不要构造 |

## `echo_method`

```rust
async fn echo_method(method: Method) -> String {
    format!("this row accepts any method; you sent {method}\n")
}
```

**做什么**

用 `Method` 提取器说出到来的是哪一种方法。

**为什么重要**

`get` / `post` / `put` / `patch` / `delete` / `head` / `options` / `trace` / `connect` 是单方法的简写。`any` 是「全部」，适合代理、webhook 和兜底调试。

## `read_or_write`

```rust
async fn read_or_write(method: Method) -> String {
    format!("served by one handler for GET and POST; method = {method}\n")
}
```

**做什么**

`MethodFilter::GET.or(MethodFilter::POST)` 组成这一行接受的方法集合。

**为什么重要**

两个方法真的做同一件事时，`on` 不用把函数写两遍。其他方法仍然是 405。GET 和 POST 该做不同的事时，写成两个 handler，再把 `get` 和 `post` 串起来。共用一个函数、里面按方法分支，很快会缠住。`on` 给一对做同样的事的方法，不给各干各的。

## `head_demo_get`

```rust
async fn head_demo_get() -> (StatusCode, [(&'static str, &'static str); 1], &'static str) {
    (
        StatusCode::OK,
        [("x-served-by", "GET handler")],
        "a body that HEAD never sees\n",
    )
}
```

**做什么**

这一行同时登记了 `.head(...)`。只登记 `get` 时，Axum 会自己跑 GET handler，再丢掉正文，状态和标头保留。

**为什么重要**

只登记 `get` 时，Axum 跑 GET handler 再丢掉正文。handler 很便宜时这样刚好。若 GET 要生成一份很大的报告，为了 HEAD 再跑一遍再丢掉，就是浪费。显式 `.head(...)` 只给标头，不去构造正文。比较 `curl -si` 和 `curl -sI`，`x-served-by` 不同，这个标头证明到底是谁跑了。

## `head_demo_head`

```rust
async fn head_demo_head() -> (StatusCode, [(&'static str, &'static str); 1]) {
    (StatusCode::OK, [("x-served-by", "explicit HEAD handler")])
}
```

**做什么**

显式的 HEAD handler。只给出状态和 `x-served-by`，没有正文。

## `typed_item`

```rust
async fn typed_item(Path(id): Path<u32>) -> (StatusCode, String) {
    match item_store().lock().expect("store lock is fine").get(&id) {
        Some(name) => (StatusCode::OK, format!("typed item {id} is '{name}'\n")),
        None => (StatusCode::NOT_FOUND, format!("no item {id}\n")),
    }
}
```

**做什么**

`Path<u32>` 解析路径段。`abc` 到不了这个函数，Axum 回答 400。

**为什么重要**

`Path<u32>` 在函数开始前就把这一段解析成数字，函数里看不到原来的文本。不是数字时 handler 不会运行，回答 400。路由表那一页手写解析时，不是数字也回答 404，那是当时的选择。400 是说送来的不像样，404 是说格式对、但没有这个东西。例如一个不存在的数字仍是 404。模块 05 讲这些拒绝响应怎么来，以及怎么换成自己的回答。
