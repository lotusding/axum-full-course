---
title: 部件
description: IntoResponseParts 给响应加装饰，AppendHeaders 保留同名标头。
sidebar:
  label: 部件
  order: 63
---

元组里，正文前面的每一项都是部件。`TraceId` 实现 `IntoResponseParts`，给任何响应加上 `x-trace-id`，而且不会失败。`AppendHeaders` 保留同名标头；普通的标头数组会覆盖。`Set-Cookie` 要用前者，见 [Cookie](/modules/06-responses/04-cookie/)。

[GET /stamped](http://127.0.0.1:3006/stamped)

## `TraceId`

```rust
struct TraceId {
    id: String,
}
```

```rust
impl IntoResponseParts for TraceId {
    // IntoResponse + infallible: this decoration never fails.
    type Error = std::convert::Infallible;

    fn into_response_parts(
        self,
        mut res: axum::response::ResponseParts,
    ) -> Result<axum::response::ResponseParts, Self::Error> {
        // headers_mut: ResponseParts exposes the map for mutation; insert
        // returns the PREVIOUS value (like HashMap::insert) and is a
        // statement here — the ResponseParts itself is what we hand back.
        res.headers_mut().insert(
            HeaderName::from_static("x-trace-id"),
            HeaderValue::from_str(&self.id)
                .unwrap_or_else(|_| HeaderValue::from_static("trace-unavailable")),
        );
        Ok(res)
    }
}
```

**做什么**

实现 `IntoResponseParts`，给被装饰的响应加上一个标头。

**为什么重要**

这和 `tower-http` 的标头层（`set_header`、request id）用的是同一套工具（模块 12）。一次性的标头用标头数组或 `AppendHeaders`。装饰要复用时，写成这样的部件，例如 trace id、版本戳、缓存策略。`Error` 是 `Infallible`：非法的 trace id 会被换成 `trace-unavailable`，响应继续走，而不是拒绝。会失败的部件返回自己的错误类型，该类型必须是 `IntoResponse`。那种写法在 [自己写部件](/modules/06-responses/09-own-parts/)。

**注意**

部件从左到右执行。后一个用插入写同名标头，会盖掉前一个。`AppendHeaders` 则两份都留着。混在一起时，顺着元组读一遍，问自己最后发出去的标头是什么。

## `stamped_headers`

```rust
async fn stamped_headers() -> (
    StatusCode,
    TraceId,
    AppendHeaders<[(HeaderName, HeaderValue); 2]>,
    &'static str,
) {
    (
        StatusCode::IM_A_TEAPOT,
        TraceId { id: "trace-42".to_string() },
        AppendHeaders([
            (
                HeaderName::from_static("x-deprecation"),
                HeaderValue::from_static("sunsets in v2"),
            ),
            (
                HeaderName::from_static("x-course-module"),
                HeaderValue::from_static("06"),
            ),
        ]),
        "one body; headers: x-trace-id, 2 appended (x-deprecation, x-course-module), content-type\n",
    )
}
```

**做什么**

返回 `(StatusCode, TraceId, AppendHeaders<...>, &[u8])`：状态、自定义部件、追加的多个标头、正文。

**为什么重要**

元组读起来像一张清单，每一项加一样东西，最后是正文。`AppendHeaders` 用在需要重复标头的时候，`Set-Cookie` 是典型。自定义部件要对比 curl 的输出才看得见。只有最后一个位置是正文，其余都是部件。
