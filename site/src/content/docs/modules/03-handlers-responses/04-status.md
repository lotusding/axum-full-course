---
title: 状态码
description: (StatusCode, T) 一次给出状态和正文；NoContent 是 204。
sidebar:
  label: 状态码
  order: 34
---

前面几页的成功都是 200。元组 `(StatusCode, T)` 把别的状态和正文一次交出。没有正文的成功是 `NoContent`（204）。下一步要改地址时用 [重定向](/modules/03-handlers-responses/05-redirect/)。

[GET /created](http://127.0.0.1:3003/created) · [GET /teapot](http://127.0.0.1:3003/teapot) · [GET /no-content](http://127.0.0.1:3003/no-content) · [GET /json-created](http://127.0.0.1:3003/json-created)

## `created_with_body`

```rust
async fn created_with_body() -> (StatusCode, &'static str) {
    (
        StatusCode::CREATED,
        "Created (201). This body is the second part of a response tuple.",
    )
}
```

**做什么**

返回 `(StatusCode::CREATED, &'static str)`。元组加上状态 201，并送出正文，不需要包装结构体。

**为什么重要**

对 `(StatusCode, T)`，Axum 保证第一个元素决定状态行，其余部分构成正文。只有 `StatusCode::CREATED`、没有正文也合法，那是模块 02 的写法。带上正文对客户端更有用。

## `teapot_with_body`

```rust
async fn teapot_with_body() -> (StatusCode, &'static str) {
    (
        StatusCode::IM_A_TEAPOT,
        "The teapot regrets that it cannot brew coffee (HTTP 418).",
    )
}
```

**做什么**

返回 418，这次带正文。

## `no_content`

```rust
async fn no_content() -> NoContent {
    NoContent
}
```

**做什么**

返回 `NoContent`（`axum::response::NoContent` 这个标记类型），得到 204，`content-length` 为 0。

**为什么重要**

204 是正式的确认：做完了，没有东西要送回。DELETE 成功、试运行，以及答案就是沉默的请求，都该用这个状态，而不是 200 加一个空字符串。

## `json_created`

```rust
async fn json_created() -> (StatusCode, Json<UserView>) {
    (
        StatusCode::CREATED,
        Json(UserView {
            id: 2,
            username: "new-user".to_string(),
            is_admin: false,
        }),
    )
}
```

**做什么**

返回 `(StatusCode::CREATED, Json<UserView>)`。状态不是 200，正文是带类型的 JSON。

**为什么重要**

这是「POST 已经创建，这是新资源」的真实形状。`Location` 标头在模块 06 再加上。
