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

对 `(StatusCode, T)`，Axum 保证第一个元素决定状态行，其余部分构成正文。状态必须在前，正文在后。对调的话编译器不认，因为 Axum 只知道怎么从「状态开头」的元组造响应。顺着读是「用 201 带上这段话」，倒过来编译器不认。只有 `StatusCode::CREATED`、没有正文也合法，那是模块 02 的写法，但只给一个数字，客户端得猜发生了什么。带上正文更清楚。单独的 `Json` 是 200。元组的第一项会盖掉正文类型自己的状态，所以 `(StatusCode::CREATED, Json(...))` 是 201。这是 POST 创建资源最常见的形状，客户端马上知道新的 id，不必再请求一次。模块 06 再在中间加上 `Location`。顺序始终是：状态，然后标头，最后正文。

**小技巧**

只返回 `StatusCode::CREATED`，不带那句话，再用 `curl -si` 和现在的输出比。一边是一个数字，一边是一句说明。练习 4 做的就是这个比较。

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

**为什么重要**

状态和模块 02 的 418 相同，这次多一句说明。只有数字时，客户端得猜；带上正文，茶壶是在说明它不能煮咖啡。

## `no_content`

```rust
async fn no_content() -> NoContent {
    NoContent
}
```

**做什么**

返回 `NoContent`（`axum::response::NoContent` 这个标记类型），得到 204，`content-length` 为 0。

**为什么重要**

204 是正式的确认：做完了，没有东西要送回。DELETE 成功、试运行，以及答案就是沉默的请求，都该用这个状态，而不是 200 加一个空字符串。浏览器应用在 200 之后常调用 `response.json()`，空正文会解析失败。204 告诉客户端：成功，并且不要等正文。在浏览器里打开它，页面不会跳走，因为没有东西可显示。监控也能区分「成功而且有数据」和「成功但无话可说」。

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
