---
title: 路径
description: Path 把路径段变成类型，解析失败到不了 handler。
sidebar:
  label: 路径
  order: 51
---

提取器是 handler 的参数，Axum 在函数运行前从请求里填好。这一页是 `Path`：路径段变成签名里的类型，解析失败是 400，函数不会运行。下一种是查询串，见 [查询](/modules/05-extractors/02-query/)。`HashMap` 和按字段名匹配的结构体在 [其余内置](/modules/05-extractors/08-kit/)。

[GET /products/7](http://127.0.0.1:3005/products/7) · [GET /products/abc](http://127.0.0.1:3005/products/abc) · [GET /users/7/posts/3](http://127.0.0.1:3005/users/7/posts/3)

## `product_by_id`

```rust
async fn product_by_id(Path(product_id): Path<u32>) -> String {
    format!("Path<u32> extracted: product_id = {product_id}\n")
}
```

**做什么**

把 `{product_id}` 这一段收成 `u32`。不是数字时，`Path<u32>` 的拒绝直接回 400 和解析信息，handler 不会运行。

**为什么重要**

`Path(product_id)` 把包装拆开，函数里拿到的是普通数字。在很多语言里，你收到的是文本，每个 handler 都要自己转换、自己写失败分支。这里转换写在签名上。签名说 `u32`，函数体就只能看见一个合法的 `u32`。`/products/abc` 是 400，函数一行都不会跑。类型就是校验。

**小技巧**

把 `u32` 改成 `u8`，再请求 300。300 放不进 `u8`（到 255 为止），仍是 400，函数还是没跑。看完改回去。

## `nested_params`

```rust
async fn nested_params(Path((user_id, post_id)): Path<(u32, u32)>) -> String {
    format!("Path<(u32, u32)> extracted: user_id = {user_id}, post_id = {post_id}\n")
}
```

**做什么**

`Path<(u32, u32)>` 按段、按顺序填进元组。顺序决定哪个参数是哪个。

**为什么重要**

多参数路径就是普通的 REST，例如读 `/users/7/posts/3`。元组按这一行实际有的参数个数扩展，类型也可以混用，例如 `(u32, String)`。两段都是 `u32` 时，在脑子里对调，编译器不会说话，你会把用户 3 的帖子 7 显示成另一对数字。参数多于一个、又容易对调时，用 [其余内置](/modules/05-extractors/08-kit/) 的结构体：字段名决定对应关系，顺序就不再重要。
