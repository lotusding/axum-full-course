---
title: 元组
description: 标头和 JSON 组成元组，元组自己就是 IntoResponse。
sidebar:
  label: 元组
  order: 62
---

[手写](/modules/06-responses/01-builder/) 拼的是一份 `Response`。这里返回 `(标头, Json)`。每个元素都是 `IntoResponse` 时，元组自己就是，不必再写 impl。正文在最后。可复用的装饰是 [部件](/modules/06-responses/03-parts/)。

[GET /version/axum](http://127.0.0.1:3006/version/axum)

## `ApiPayload`

```rust
#[derive(Serialize)]
struct ApiPayload {
    served_to: String,
    payload_len: usize,
}
```

```rust
impl ApiPayload {
    /// The (parts, body) tuple this response type always produces.
    fn served(served_to: &str, payload_len: usize) -> ([(HeaderName, HeaderValue); 1], Json<ApiPayload>) {
        (
            [(
                HeaderName::from_static("x-api-version"),
                HeaderValue::from_static("v1"),
            )],
            Json(ApiPayload {
                served_to: served_to.to_string(),
                payload_len,
            }),
        )
    }
}
```

**做什么**

把 handler 的数据变成 `x-api-version` 标头加 JSON 正文。一份外壳，里面装 handler 算出来的东西。

**为什么重要**

版本号、弃用警告这类统一元数据，不必在每个 handler 里重复写标头。响应格式是代码，不是约定。

## `custom_type`

```rust
async fn custom_type(Path(name): Path<String>) -> ([(HeaderName, HeaderValue); 1], Json<ApiPayload>) {
    ApiPayload::served(&name, name.len())
}
```

**做什么**

通过上面的工厂得到 `([(headers; 1)], Json(...))` 并返回。这一对就是 (部件, 正文) 元组。

**为什么重要**

课程里每个响应都是部件加一份正文。自定义响应类型只是把其中一种组合固定下来。元组的每个元素都是 `IntoResponse` 时，不必再写 `impl IntoResponse`。`HeaderName::from_static` 和 `HeaderValue::from_static` 只接受程序里写死的文本，并检查它合法。运行时不拷贝。名字的长度会变，版本标头每次都一样，因为这一对是在一个地方拼好的。第 8 页再把这个很长的返回类型藏到一个名字后面。
