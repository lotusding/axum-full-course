---
title: 提取器顺序
description: 读正文的提取器必须是最后一个参数。
sidebar:
  label: 提取器顺序
  order: 54
---

参数从左到右提取。[JSON](/modules/05-extractors/03-json/) 读的是正文，所以 `Path`、`Query` 在前，`Json` 在最后。编译器拒绝把读正文的提取器放在前面。

[POST /orders/88?priority=high](http://127.0.0.1:3005/orders/88?priority=high)

## `OrderLine`

```rust
#[derive(Deserialize)]
struct OrderLine {
    sku: String,
    quantity: u32,
}
```

## `OrderPriority`

```rust
#[derive(Deserialize)]
struct OrderPriority {
    priority: Option<String>,
}
```

## `add_order_line`

```rust
async fn add_order_line(
    Path(order_id): Path<u32>,
    Query(priority): Query<OrderPriority>,
    Json(line): Json<OrderLine>,
) -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "order_id": order_id,
        "priority": priority.priority.unwrap_or_else(|| "normal".to_string()),
        "sku": line.sku,
        "quantity": line.quantity,
        "note": "three extractors: Path then Query then Json (body)",
    }))
}
```

**做什么**

按声明的顺序读路径参数、查询、JSON 正文。编译器拒绝任何没放在最后的读正文提取器。

**为什么重要**

一个 handler 可以要任意多个提取器。真实端点多半就是路径、查询、正文这三个。`Path` 和 `Query` 只借用 parts，不动正文。`Json` 消耗整份请求，跑完就没有东西留给别人，所以读正文的只能有一个，而且必须在最后。把它放到前面，编译器拒绝，错误信息说的是 `Handler` trait 没有实现。信息很长，原因就这一句。模块 39 的 `debug_handler` 会把它变得好读。提取器按顺序是检查站，第一个失败就停，后面的不再运行。路径不是数字时，查询和正文都不会被看。查询里没有 `priority` 时，结构体的 `Option` 是 `None`，handler 里默认成 `normal`。

**小技巧**

把 `Json` 挪到第一个参数。编译器拒绝。从错误信息最上面读，它说的是 `Handler` trait 没有实现。看完放回去。
