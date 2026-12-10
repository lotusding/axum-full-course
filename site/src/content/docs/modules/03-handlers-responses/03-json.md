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

真实 API 返回视图，不返回数据库行。数据库行里可能有密码哈希、内部备注、验证令牌。直接序列化那一行，以后多一列就会在没人注意时漏出去。视图是允许清单，不是禁止清单。结构体决定客户端能看见哪些字段。模块 15 的服务层从仓库填进这同一个结构体，底下的库换了，客户端看见的形状不变。忘记 `#[derive(Serialize)]` 时，编译器说 `Serialize` 这个约束没有满足。`Json` 只接受能序列化的类型。字段名默认和 Rust 字段一样，所以是 `is_admin`。客户端要 camelCase 时，serde 可以改名。序列化失败会变成 500。字符串和数字几乎不会失败；键不是文本的 map 才会。对照表里有这一行。
