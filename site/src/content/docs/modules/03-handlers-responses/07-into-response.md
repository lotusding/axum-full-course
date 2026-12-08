---
title: 多种返回
description: 分支类型不同时用 into_response；原始字节要自己标内容类型。
sidebar:
  label: 多种返回
  order: 37
---

前面每个 handler 只返回一种类型。分支要返回不同的 `IntoResponse` 时，各自调用 `.into_response()`，汇成同一个 `Response`。

[GET /maybe?mode=json](http://127.0.0.1:3003/maybe?mode=json) · [mode=html](http://127.0.0.1:3003/maybe?mode=html) · [省略 mode](http://127.0.0.1:3003/maybe) · [GET /types](http://127.0.0.1:3003/types) · [GET /plain-bytes](http://127.0.0.1:3003/plain-bytes)

## `maybe_response`

```rust
async fn maybe_response(request: axum::extract::Request) -> Response {
    let query = request.uri().query().unwrap_or("");
    if query.contains("mode=json") {
        Json(serde_json::json!({ "mode": "json" })).into_response()
    } else if query.contains("mode=html") {
        Html("<p>mode = <b>html</b></p>").into_response()
    } else {
        "mode = text\n".into_response()
    }
}
```

**做什么**

分支产生什么值，就对它调用 `.into_response()`，函数返回 `Response`。查询串在这里手读，因为提取器是模块 05。

**为什么重要**

handler 必须返回一个类型。`if` 的分支若分别构造 `Json`、`Html` 和 `String`，那是三种类型，编译器会拒绝，直到每个分支都转成共同的 `Response`。所有分支都是同一个类型时，返回 `impl IntoResponse` 是同一件事（见下面的 `plain_bytes`）。试 `?mode=json` 和 `?mode=html`。

## `response_types`

```rust
#[derive(Serialize)]
struct TypeRow {
    returns: &'static str,
    status: u16,
    content_type: &'static str,
    note: &'static str,
}

async fn response_types() -> Json<Vec<TypeRow>> {
    Json(vec![
        TypeRow {
            returns: "&'static str / String",
            status: 200,
            content_type: "text/plain; charset=utf-8",
            note: "dynamic text -> String",
        },
        TypeRow {
            returns: "Html<T>",
            status: 200,
            content_type: "text/html; charset=utf-8",
            note: "T = &str or String",
        },
        TypeRow {
            returns: "Json<T: Serialize>",
            status: 200,
            content_type: "application/json",
            note: "serialisation failure -> 500",
        },
        TypeRow {
            returns: "StatusCode",
            status: 0,
            content_type: "(none)",
            note: "status only, empty body",
        },
        TypeRow {
            returns: "(StatusCode, T)",
            status: 0,
            content_type: "from T",
            note: "first element overrides the status",
        },
        TypeRow {
            returns: "NoContent",
            status: 204,
            content_type: "(none)",
            note: "the polite 'done, nothing to say'",
        },
        TypeRow {
            returns: "Redirect::to",
            status: 303,
            content_type: "(none)",
            note: "after a POST, go GET elsewhere",
        },
        TypeRow {
            returns: "Redirect::temporary",
            status: 307,
            content_type: "(none)",
            note: "same method, short-lived move",
        },
        TypeRow {
            returns: "Redirect::permanent",
            status: 308,
            content_type: "(none)",
            note: "same method, forever",
        },
        TypeRow {
            returns: "Vec<u8> / Bytes / &'static [u8]",
            status: 200,
            content_type: "application/octet-stream",
            note: "set your own type with a header tuple",
        },
        TypeRow {
            returns: "Result<T, E>",
            status: 0,
            content_type: "from the arm",
            note: "both arms must be IntoResponse (Module 08)",
        },
        TypeRow {
            returns: "()",
            status: 200,
            content_type: "(none)",
            note: "empty 200",
        },
    ])
}
```

**做什么**

列出本课每种返回类型，以及它会产生的响应。`TypeRow` 是这张表的一行。

**为什么重要**

这是内置返回类型的对照表。用对应端点的 `curl -si` 核对。

## `plain_bytes`

```rust
async fn plain_bytes() -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        &b"raw bytes, labelled as text\n"[..],
    )
}
```

**做什么**

返回 `impl IntoResponse`。只有一个具体类型，所以可以用这个不透明的返回类型：一个标头数组，加上一个字节切片。

**为什么重要**

字节单独返回时，默认的内容类型是 `application/octet-stream`。`[(HeaderName, &str); 1]` 是 `IntoResponseParts`（模块 06），用来标明这些字节是什么。
