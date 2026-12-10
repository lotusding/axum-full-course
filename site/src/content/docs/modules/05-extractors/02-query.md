---
title: 查询
description: Query 把查询串收成结构体，必填字段缺了是 400。
sidebar:
  label: 查询
  order: 52
---

[路径](/modules/05-extractors/01-path/) 取的是路径段。`Query<SearchParams>` 取 `?` 后面的键。`q` 必填；可选字段写成结构体里的 `Option`，不要写 `Option<Query<T>>`（0.8.9 编译不过）。任意键和未解析的整段在 [其余内置](/modules/05-extractors/08-kit/)。

[GET /search?q=axum&page=2&sort=stars](http://127.0.0.1:3005/search?q=axum&page=2&sort=stars) · [GET /search](http://127.0.0.1:3005/search)

## `SearchParams`

```rust
#[derive(Deserialize)]
struct SearchParams {
    q: String,
    page: Option<u32>,
    sort: Option<String>,
}
```

## `search`

```rust
async fn search(Query(params): Query<SearchParams>) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "q": params.q,
        "page": params.page.unwrap_or(1),
        "sort": params.sort.unwrap_or_else(|| "relevance".to_string()),
        "note": "page/sort were optional q was required",
    }))
}
```

**做什么**

把查询串反序列化成 `SearchParams`。`q` 必填，缺了是 400。`page` 和 `sort` 是 `Option`，客户端没给就是 `None`。handler 里 `page` 默认 1，`sort` 默认 `relevance`。

**为什么重要**

身份放在路径里，选项放在查询串里。两到二十个查询参数就用一个结构体。serde 做转换：缺的键是 `None`，不认识的键被忽略，例如多一个 `color=red` 也不会失败。值会先做百分号解码，`%20` 到这里已经是空格。地址里有 `?` 和 `&`，curl 时要给整个地址加引号。模块 09 的 `garde` / validator 在同一个结构体上加规则。
