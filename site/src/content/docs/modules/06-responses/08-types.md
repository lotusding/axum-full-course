---
title: 自己写响应
description: impl IntoResponse，写出 Created、ApiEnvelope 和 Csv。
sidebar:
  label: 自己写响应
  order: 68
---

[内置](/modules/06-responses/07-kit/) 的元组已经能拼状态和标头。这一页把「201、`Location`、JSON」收成 `Created<T>`，再写统一外壳 `ApiEnvelope<T>`，以及 Axum 没有的 `Csv`。做法都是：结构体，`impl IntoResponse`，里面再调 `.into_response()`。

[GET /items/9](http://127.0.0.1:3006/items/9) · [GET /envelope](http://127.0.0.1:3006/envelope) · [GET /report.csv](http://127.0.0.1:3006/report.csv)

## `Created`

```rust
struct Created<T> {
    location: String,
    body: T,
}
```

```rust
impl<T: Serialize> IntoResponse for Created<T> {
    fn into_response(self) -> Response {
        // `HeaderValue::from_str` can fail (control characters), so handle it
        // instead of unwrapping: a bad location is OUR bug -> 500.
        match HeaderValue::from_str(&self.location) {
            Ok(location) => {
                (StatusCode::CREATED, [(header::LOCATION, location)], Json(self.body)).into_response()
            }
            Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "invalid Location header").into_response(),
        }
    }
}
```

**做什么**

对任何可序列化的正文 `T` 泛型。`HeaderValue::from_str` 可能因为控制字符失败，所以要处理，不要 `unwrap`。坏的 `Location` 是我们自己的 bug，回 500。

**为什么重要**

`T: Serialize` 就是 `Json<T>` 需要的约束，所以这个包装可以保持泛型。

## `create_with_location`

```rust
async fn create_with_location(Path(id): Path<u32>) -> Created<ApiPayload> {
    Created {
        location: format!("/items/{id}"),
        body: ApiPayload { served_to: format!("item-{id}"), payload_len: 0 },
    }
}
```

**做什么**

返回自定义的 `Created<T>`。

**为什么重要**

REST 里，创建资源回答 201，并用 `Location` 标头指出新资源。状态说已创建，`Location` 说在这里，正文可以带上新资源本身。收成一个类型之后，handler 不会漏掉其中一半。这里用 GET 只是为了 curl 方便。真正创建资源是 POST。坏的 `Location` 是我们自己的 bug，所以是 500，而且不 panic。来自别处的文本变成标头时，不要 `unwrap`。

## `ApiEnvelope`

```rust
struct ApiEnvelope<T> {
    data: T,
}
```

```rust
#[derive(Serialize)]
struct Meta {
    module: u8,
    api_version: &'static str,
}
```

```rust
#[derive(Serialize)]
struct EnvelopeBody<T> {
    data: T,
    meta: Meta,
}
```

```rust
impl<T: Serialize> IntoResponse for ApiEnvelope<T> {
    fn into_response(self) -> Response {
        let body = EnvelopeBody { data: self.data, meta: Meta { module: 6, api_version: "v1" } };
        ([("x-api-version", "v1")], Json(body)).into_response()
    }
}
```

**做什么**

包住任何载荷，并加上 API 版本标头。

**为什么重要**

客户端只解析一种形状。版本走了两次：标头里一份，`meta` 里一份。handler 返回的是 `ApiEnvelope`，发出去的 JSON 用另一个结构体 `EnvelopeBody` 来描述。返回的类型和线上的 JSON 是两回事，分开之后可以只改其中一边。模块 18 的分页就建在这个想法上。handler 的最后一步是套上这种类型，审代码的人可以当清单来读。模块 08 的应用错误也是这一个配方：`impl IntoResponse`。

## `envelope_demo`

```rust
async fn envelope_demo() -> ApiEnvelope<Vec<&'static str>> {
    ApiEnvelope { data: vec!["extractors", "responses", "state"] }
}
```

**做什么**

用这个信封返回三个主题名。

## `Csv`

```rust
struct Csv(Vec<Vec<String>>);
```

```rust
impl IntoResponse for Csv {
    fn into_response(self) -> Response {
        let text: String = self
            .0
            .iter()
            .map(|row| row.join(","))
            .collect::<Vec<_>>()
            .join("\n");
        (
            [
                (header::CONTENT_TYPE, "text/csv; charset=utf-8"),
                (header::CONTENT_DISPOSITION, "attachment; filename=\"report.csv\""),
            ],
            text + "\n",
        )
            .into_response()
    }
}
```

**做什么**

用逗号把行拼起来，并标上 `text/csv`。

**为什么重要**

Axum 没有的格式都是这一个模式：序列化，设置内容类型。XML、YAML、MessagePack 也一样。这一版用逗号接单元格、用换行接行，末尾再加一个换行。单元格里若有逗号、引号或换行，真正的 CSV 必须加引号，这里没做。生产环境用 `csv` crate。练习 4 用同样的模式写 XML。

## `csv_report`

```rust
async fn csv_report() -> Csv {
    Csv(vec![
        vec!["module".into(), "topic".into()],
        vec!["5".into(), "extractors".into()],
        vec!["6".into(), "responses".into()],
    ])
}
```

**做什么**

返回 `Csv`，三行模块和主题。
