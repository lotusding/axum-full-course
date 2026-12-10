---
title: 手写
description: 用 Response::builder 按状态、标头、正文拼一份响应。
sidebar:
  label: 手写
  order: 61
---

模块 03 交出去的是 `Json`、`Html` 这些助手。这一页不用它们，用 `Response::builder` 按状态、标头、正文拼一份 `Response`。下一种是 [元组](/modules/06-responses/02-tuple/)。

[GET /built](http://127.0.0.1:3006/built)

## `hand_built`

```rust
async fn hand_built() -> Response {
    Response::builder()
        .status(StatusCode::ACCEPTED)
        .header(header::CONTENT_TYPE, "text/plain; charset=utf-8")
        .header("x-built-by", "response::builder in an axum handler")
        .body(Body::from(
            "This response never used any helper: raw builder, raw body.\n",
        ))
        .expect("valid status and headers cannot fail before the server runs")
}
```

**做什么**

按块拼响应：先状态，再标头，然后 `Body::from`，最后交回 `Response`。

**为什么重要**

这就是 `IntoResponse` 类型最后展开成的样子。见过一次，其余的都像是便利写法。builder 可能失败：标头名或值不合法，这一步就完不成。这里的值是写死的文本，所以用 `.expect()`。非法字节在构造时失败，不是到了线上才失败。坏标头根本不会被发出去。

**小技巧**

日常几乎都用元组。三种情况才自己用 builder：要精确控制不常见的标头，要自己提供流（这一章最后一页，以及模块 26），或者在写更底层的东西（模块 44 的服务内部）。模块 08 处理真正的错误。
