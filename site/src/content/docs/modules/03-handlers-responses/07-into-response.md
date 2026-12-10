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

handler 必须返回一个类型。`if` 的分支若分别构造 `Json`、`Html` 和 `String`，那是三种类型。编译器报类型不匹配，因为它在编译期就要知道返回值的确切形状。每个分支都调用 `.into_response()`，就放进同一个 `Response`。所有分支都是同一个类型时，不必调用它，返回 `impl IntoResponse` 即可，编译器知道具体类型，你不用把很长的类型写出来（见下面的 `plain_bytes`）。`json!` 适合临时响应、测试和原型，代码里几乎可以按纸上的样子写，还能嵌 Rust 变量。要长期稳定、很多客户端依赖的响应，用真正的结构体，编译器才会检查。

**小技巧**

页首带问号的地址，在 shell 里要加引号。`?` 和 `&` 对 shell 有特殊含义。`curl -s` 看正文，加上 `i` 看标头，内容类型会在 `application/json`、`text/html`、`text/plain` 之间变。去掉某一个 `.into_response()`，从错误信息最上面读。它会指出撞上的是哪两种类型。读得懂这句，后面换返回类型就不怕了。看完放回去。

**注意**

查询串在这里是手读的，只因提取器在模块 05。真实项目不要用字符串包含来判断查询。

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

这是内置返回类型的对照表。用对应端点的 `curl -si` 核对。状态列写 0，表示由你返回的值决定，类型本身不选。包装类型加标签，元组加状态或标头，重定向加 `Location`，其余就是带默认标签的字节。空元组 `()` 也是合法响应：一份空的 200。`Result` 的两条臂都必须是 `IntoResponse`，模块 08 再展开。看懂这张表之后，新的返回类型只是往同一个漏斗里再加一个标签、一个状态或一个标头。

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

字节单独返回时，默认的内容类型是 `application/octet-stream`，意思是某种未知的二进制。`[(HeaderName, &str); 1]` 是 `IntoResponseParts`（模块 06），用来标明这些字节是什么。

**小技巧**

删掉这个标头数组，只返回字节，再用 `curl -si` 看。内容类型会变成 `application/octet-stream`。用浏览器打开，它会下载成文件，而不是显示那句话。看完把标头放回去。
