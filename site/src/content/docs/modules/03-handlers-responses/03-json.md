---
title: JSON
description: Json<T> 序列化视图结构体，并标上 application/json。
sidebar:
  label: JSON
  order: 33
---

[HTML](/modules/03-handlers-responses/02-html/) 标的是页面。`Json` 标的是数据：序列化结构体，并标上 `application/json`。

[GET /user](http://127.0.0.1:3003/user)

## `json_user`

```rust
#[derive(Serialize)]
struct UserView {
    id: u64,
    username: String,
    is_admin: bool,
}

async fn json_user() -> Json<UserView> {
    Json(UserView {
        id: 1,
        username: "aarambh-dev-hub".to_string(),
        is_admin: false,
    })
}
```

**做什么**

序列化带类型的视图结构体，交给 `Json`。`Json` 给响应标上 `application/json`。`UserView` 就是这份带类型的正文，和模块 02 的结构体是同一个模式。

**为什么重要**

真实 API 返回视图，不返回数据库行。结构体决定客户端能看见哪些字段。模块 15 的服务层会从仓库填进这同一个结构体，客户端看见的形状保持不变。
