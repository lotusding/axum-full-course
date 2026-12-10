---
title: 可选
description: Option 表示没有这份数据，Result 把拒绝收成值。
sidebar:
  label: 可选
  order: 56
---

失败的提取器本来到不了 handler。这里换成两档更宽的写法。`Option<T>` 表示可以不出现，不表示解析错误可以原谅。`Query` 没有这个 impl，可空字段写在 [查询](/modules/05-extractors/02-query/) 的结构体里。`Result` 把拒绝变成一个值。三档里选最严的那一档：普通提取器让失败停掉请求；`Option` 允许没有，坏了仍是错；`Result` 让你看见为什么失败，再自己决定。

[GET /theme](http://127.0.0.1:3005/theme) · [GET /theme/dark](http://127.0.0.1:3005/theme/dark) · [POST /optional-json](http://127.0.0.1:3005/optional-json) · [POST /strict-json](http://127.0.0.1:3005/strict-json)

同一个 handler 挂在两行上：

```rust
        .route("/theme", get(theme_prefs))
        .route("/theme/{name}", get(theme_prefs))
```

## `theme_prefs`

```rust
async fn theme_prefs(path: Option<Path<String>>) -> Json<serde_json::Value> {
    match path {
        Some(Path(name)) => Json(serde_json::json!({
            "chosen_theme": name,
            "note": "the path segment existed — Some",
        })),
        None => Json(serde_json::json!({
            "chosen_theme": "default",
            "note": "route row had no params — Option<Path> was None",
        })),
    }
}
```

**做什么**

`Option<Path<String>>` 在这一行没有路径参数时是 `None`（`/theme`），段存在时是 `Some`（`/theme/{name}`）。

**为什么重要**

这是 0.8 里写「这个参数可以不出现」的办法。同一个 handler 挂在两行上，读起来仍然清楚。`Query` 还没有可选提取器，所以这一课用 `Path` 来演示。0.8.9 里 `Path` 确实实现了 `OptionalFromRequestParts`。可选说的是没有这段，不是解析失败。这里的段是 `String`，所以 `4x` 也算成功。

## `Greeting`

```rust
#[derive(Deserialize)]
struct Greeting {
    message: String,
}
```

## `optional_json`

```rust
async fn optional_json(body: Option<Json<Greeting>>) -> String {
    match body {
        Some(Json(greeting)) => format!("you said: {}\n", greeting.message),
        None => "no body sent — Option<Json> was None, so no rejection\n".to_string(),
    }
}
```

**做什么**

`Option<Json<Greeting>>` 在没有 JSON 内容类型时是 `None`。内容类型是 JSON、正文却坏了或是空的，仍然是 400。可选表示没出现，不是可以原谅错误。

**为什么重要**

0.8 的 `OptionalFromRequest` 让 `Option<Json<T>>` 还是普通的 Rust。适合「界面可能发、也可能不发」的端点，以及 PATCH 式的部分更新（模块 18）。更早的 Axum 会把所有错误都吞成 `None`，真的 bug 被藏起来。0.8 故意拿掉了这个行为。坏正文就是坏正文，哪怕这个正文是可选的。带了 JSON 内容类型再发送坏正文，仍是 400。`Option` 只有在这份东西真的不存在时才是 `None`。

## `strict_json`

```rust
async fn strict_json(body: Result<Json<Greeting>, JsonRejection>) -> (StatusCode, String) {
    match body {
        Ok(Json(greeting)) => (StatusCode::OK, format!("strict ok: {}\n", greeting.message)),
        Err(rejection) => (
            StatusCode::UNPROCESSABLE_ENTITY,
            format!("rejection made into a value: {rejection}\n"),
        ),
    }
}
```

**做什么**

`Result<Json<Greeting>, JsonRejection>` 让 handler 看见具体的拒绝（不支持的媒体类型、语法错误、数据错误），并且每次都回一个一致的 422。

**为什么重要**

`Result` 把拒绝变成值，可以决定、记录或再发出去，也可以计数，或翻译成自己的错误格式。内置的语法错误本来是 400。这里一律回 422，因为选择权到了 handler 手里。一般形状是 `Result<T, E>`，其中 `T: FromRequest`，`E: From<T::Rejection>`。这里的 `JsonRejection` 来自 `axum::extract::rejection`。模块 08 用这个办法把每个 handler 的拒绝收成一种应用错误，整个 API 用一个声音说话。
