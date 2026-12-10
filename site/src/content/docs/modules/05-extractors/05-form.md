---
title: 表单
description: Form 读 application/x-www-form-urlencoded。
sidebar:
  label: 表单
  order: 55
---

和 [JSON](/modules/05-extractors/03-json/) 一样读正文，内容类型是 `application/x-www-form-urlencoded`。可选字段的写法和 [查询](/modules/05-extractors/02-query/) 的结构体一样。未反序列化的原始字节在 [其余内置](/modules/05-extractors/08-kit/)。

[POST /feedback](http://127.0.0.1:3005/feedback)

## `Feedback`

```rust
#[derive(Deserialize)]
struct Feedback {
    name: String,
    rating: u8,
    comment: Option<String>,
}
```

## `feedback`

```rust
async fn feedback(form: Form<Feedback>) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "received_from": form.name,
        "rating": form.rating,
        "comment": form.comment,
        "note": "Form extractor: application/x-www-form-urlencoded",
    }))
}
```

**做什么**

`Form<Feedback>` 接受 `name=A&rating=5&comment=...`。`curl -d name=A -d rating=5` 发出去的就是这个，HTML `<form>` 以 `application/x-www-form-urlencoded` 提交的也是这个。拒绝家族和 `Json` 一样，是 415 和 422。

**为什么重要**

它看起来像查询串，但是走在正文里。没有 JavaScript 的 HTML 表单至今还是这样提交。`Form` 包着结构体，handler 里写 `form.name`，不用再拆一层。这也解释了 [JSON](/modules/05-extractors/03-json/) 为什么会拒绝 `curl -d`：curl 默认就把 `-d` 标成表单，在这里正好，在那里是错的标签。拒绝家族和 `Json` 一样，内容类型不对，或正文对不上结构体，都发生在函数运行之前。在模块 13 的 HTMX 之前，浏览器表单提交的就是这个形状。一个提取器，没有额外依赖。浏览器里的表单校验只是给用户的方便，服务器还是要自己再查一遍。
