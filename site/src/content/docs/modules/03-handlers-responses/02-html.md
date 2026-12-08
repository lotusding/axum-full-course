---
title: HTML
description: Html<T> 把正文标成 text/html，浏览器才会渲染。
sidebar:
  label: HTML
  order: 32
---

[文本](/modules/03-handlers-responses/01-text/) 的正文是 `text/plain`。`Html` 不改字节，只把 `Content-Type` 标成 `text/html`，浏览器才会渲染。

[GET /page](http://127.0.0.1:3003/page)

## `html_page`

```rust
async fn html_page() -> Html<&'static str> {
    Html(
        "<!doctype html>\
         <html lang=\"en\">\
         <head><meta charset=\"utf-8\"><title>Module 03</title>\
         <style>body{font-family:system-ui;max-width:640px;margin:2rem auto;color:#333}</style></head>\
         <body>\
         <h1>Served by Axum, rendered by your browser</h1>\
         <p>This whole page is a <code>&'static str</code> wrapped in <code>Html</code>.</p>\
         <p>Clicking below leaves this page, hits <code>/old-page</code>, and the server answers <code>303 See Other</code> with <code>location: /page</code> — your browser quietly goes there.</p>\
         <p><a href=\"old-page\">follow the redirect</a></p>\
         </body></html>",
    )
}
```

**做什么**

返回 `Html<&'static str>`。包装器设置 `Content-Type: text/html; charset=utf-8`，浏览器才会把它画成页面。

**为什么重要**

`Html<T>`、`Json<T>` 和 `String` 的差别只是声明的内容类型。一个小包装同时给出标头和正文。Axum 没有内置模板，Askama 和 Minijinja 在模块 13。模块 06 用 `IntoResponseParts` 把这个模式推广开。
