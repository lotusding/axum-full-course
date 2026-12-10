---
title: JSON
description: Json 读 application/json 正文。类型不对是 415，不是 JSON 是 400，形状不对是 422。
sidebar:
  label: JSON
  order: 53
---

读正文的提取器必须是最后一个参数。`Json<UserInput>` 要求 `application/json`。缺内容类型是 415，不是 JSON 是 400，形状不对是 422。和路径、查询一起用见 [提取器顺序](/modules/05-extractors/04-order/)。

[POST /users](http://127.0.0.1:3005/users)

## `UserInput`

```rust
#[derive(Deserialize)]
struct UserInput {
    username: String,
    age: u16,
}
```

## `UserCreated`

```rust
#[derive(Serialize)]
struct UserCreated {
    created: bool,
    username: String,
    age_years: u16,
}
```

## `create_user`

```rust
async fn create_user(Json(input): Json<UserInput>) -> (StatusCode, Json<UserCreated>) {
    (
        StatusCode::CREATED,
        Json(UserCreated {
            created: true,
            username: input.username,
            age_years: input.age,
        }),
    )
}
```

**做什么**

`Json<UserInput>` 要求 `content-type: application/json`，缓冲正文，反序列化成结构体。handler 用模块 03 的元组写法回 201，正文是派生出来的视图。

**为什么重要**

这是响应课里的 `Json`，这次作为参数回来。提取器做三步：先看内容类型，再把正文读进内存，最后交给 serde。所以有三种失败。415 是标签不对。`curl -d` 默认把正文标成表单，提取器看见标签不是 JSON，根本不读正文。400 是读不懂，包括不是 JSON，以及合法 JSON 后面还有垃圾。422 是读懂了，但缺字段、字段类型不对，或数字放不进 `u16`（例如 70000）。`u16` 顺便做了 0 到 65535 的范围检查。「必须在 18 到 120 之间」这种业务规则在模块 09。Axum 默认把正文限制在大约 2 MB，怎么改这个上限也在模块 09。这三种拒绝都发生在你的代码运行之前，handler 的第一行可以信任自己拿到的是真的用户名和真的年龄。

**小技巧**

发一份完全合法的 JSON，但不要带 `content-type`。得到的是 415，不是 400。正文没问题，标签不对。`curl -d` 默认标成表单，走的就是这条。
