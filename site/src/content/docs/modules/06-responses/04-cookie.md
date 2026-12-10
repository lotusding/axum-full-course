---
title: Cookie
description: 手写 Set-Cookie 的线上格式。
sidebar:
  label: Cookie
  order: 64
---

[部件](/modules/06-responses/03-parts/) 里的 `AppendHeaders` 用来叠同名标头。这一页用手写 `Set-Cookie` 的线上格式。签名和隐私在模块 21 的 CookieJar。

[GET /cookies](http://127.0.0.1:3006/cookies)

## `etched_cookie`

```rust
async fn etched_cookie() -> (AppendHeaders<[(HeaderName, HeaderValue); 1]>, &'static str) {
    (
        AppendHeaders([(
            header::SET_COOKIE,
            // The name=value pair is all a cookie IS; attributes configure it.
            HeaderValue::from_static("visitor=yes; Path=/; Max-Age=86400; HttpOnly"),
        )]),
        "handed you a cookie named 'visitor'. curl -si shows Set-Cookie;\n\
         your browser would store it; curl saves to a jar file with -c.\n",
    )
}
```

**做什么**

写出原始的 `Set-Cookie: visitor=...; Path=/; Max-Age=..`。浏览器会把这对值保留一天。

**为什么重要**

在模块 21 用 axum-extra 的 CookieJar 加上签名和隐私之前，cookie 只是一个标头。`visitor=yes` 是名字和值。分号后面是给浏览器的设置。`Path=/` 表示这个站的每一页都带上。`Max-Age=86400` 是 86400 秒，正好一天。`HttpOnly` 表示页面上的 JavaScript 读不到它。多条 `Set-Cookie` 用 `AppendHeaders` 叠上去。普通标头数组会用后一条盖掉前一条，最后只剩一份。练习 6 就是发出两份。

浏览器存下来，以后在请求标头 `Cookie` 里送回来。出去是 `Set-Cookie`，回来是 `Cookie`。今天用模块 05 的 `HeaderMap` 就能读。curl 默认不记 cookie。`-c` 加一个文件名会存下来，`-b` 再送回去。

**注意**

这条 cookie 是明文，谁都能照着打一条。适合学习，不适合登录。模块 21 再加上签名和私密。真正的会话还要 `Secure` 和 `SameSite`。

**小技巧**

把 `AppendHeaders` 换成普通标头数组，再加第二条 `Set-Cookie`，`curl -si` 只能看见一条。换回去，两条都在。看完放回去。
