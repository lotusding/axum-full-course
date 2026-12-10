---
title: 文本
description: &'static str 不分配，String 随请求新建。
sidebar:
  label: 文本
  order: 31
---

全章的规则是返回值实现 `IntoResponse`。这一页是两种文本：不变的 `&'static str`，和请求时拼出来的 `String`。标成 HTML 的是 [HTML](/modules/03-handlers-responses/02-html/)。

[GET /](http://127.0.0.1:3003/) · [GET /greeting](http://127.0.0.1:3003/greeting)

## `dashboard`

```rust
async fn dashboard() -> Html<&'static str> {
    Html(
        "<h1>Module 03 — handlers and responses</h1>\
         <ul>\
         <li>GET /greeting — String, built at request time</li>\
         <li>GET /page — Html static</li>\
         <li>GET /user — Json</li>\
         <li>GET /created — (201 Created, body) in a tuple</li>\
         <li>GET /teapot — (418, body) in a tuple</li>\
         <li>GET /no-content — 204 NoContent, empty body</li>\
         <li>GET /old-page — Redirect::to (303 See Other)</li>\
         <li>GET /moved — Redirect::permanent (308)</li>\
         <li>GET /health — the health check</li>\
         <li>GET /maybe?mode=json|html|text — impl IntoResponse with different branches</li>\
         <li>GET /types — every built-in return type in one table</li>\
         <li>GET /temporary — Redirect::temporary (307)</li>\
         <li>GET /json-created — (201, Json) tuple</li>\
         <li>GET /plain-bytes — Vec&lt;u8&gt; / [u8] bodies with a content type</li>\
         </ul>",
    )
}
```

**做什么**

返回一小段 HTML，链到本课的每个端点。它本身就是一个 `Html` handler。

**为什么重要**

`&'static str` 里的 HTML 在运行时不分配。字节在二进制的只读段中，响应直接从那里送出。索引页、文档页和错误页适合这样写。

## `greeting`

```rust
async fn greeting() -> String {
    let epoch = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .expect("clock before 1970")
        .as_secs();
    format!("Hello from the /greeting handler at epoch second {epoch}. Return a String when the body is dynamic.")
}
```

**做什么**

请求时拼出句子，返回 `String`。

**为什么重要**

`String` 是每次请求新分配的字节，像给这一桌现写的今日特供。`&'static str` 写在二进制的只读段里，从程序启动一直放到结束，返回它几乎不花钱，像墙上印好的菜单。`format!` 像打印，但不显示在屏幕上，而是把拼好的句子交给你。句子里用 `{}` 占位。正文真的会变时用 `String`，例如时间、计数、以后的数据库行。拿不准先用 `String`，测出问题再换成静态切片。模块 40 会测量两者。Axum 自己把这两种都标成 `text/plain; charset=utf-8`。下一页只改这个标签。
