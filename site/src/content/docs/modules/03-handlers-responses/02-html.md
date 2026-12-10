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

浏览器相信信封上的标签，不相信信里的内容。同样的字节标成 `text/plain`，尖括号会当文字印出来。`Html` 只把 `Content-Type` 改成 `text/html; charset=utf-8`。字符集告诉客户端怎么把字节变成文字，古吉拉特语、印地语和 emoji 都靠它。这个字符集不用手写，`String`、`Html` 和 `Json` 都会带上。`Html<T>`、`Json<T>` 和 `String` 的差别只是声明的内容类型。模块 06 用 `IntoResponseParts` 把「一个包装同时给出标头和正文」推广开。

**小技巧**

字符串行尾的 `\` 表示续行，并吃掉下一行开头的空格。源码可以缩进，发出去仍是一行。想看见标签的作用，把 `Html` 拿掉，直接返回那段字符串，刷新浏览器，尖括号会当文字印出来。看完放回去。

**注意**

Axum 没有内置模板。小页面写成字符串就可以。Askama、Minijinja 和 Mod 在模块 13。不要把用户输入直接拼进 HTML。访客写一个 script 标签，就会在别人的浏览器里执行。模板会转义，模块 23 讲攻击和防御。今天这些页面是静态的。
