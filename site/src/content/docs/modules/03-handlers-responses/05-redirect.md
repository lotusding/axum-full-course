---
title: 重定向
description: 303 改为 GET，307 与 308 保留方法。
sidebar:
  label: 重定向
  order: 35
---

[状态码](/modules/03-handlers-responses/04-status/) 用元组自己写状态。`Redirect` 负责写 `Location`。303、307、308 差在方法和缓存。

[GET /old-page](http://127.0.0.1:3003/old-page) · [GET /moved](http://127.0.0.1:3003/moved) · [GET /temporary](http://127.0.0.1:3003/temporary)

正文为空。`Location` 指出去处，站内用相对路径。浏览器自动跟随；`curl` 需要 `-L`。

| | 303 `Redirect::to` | 307 `Redirect::temporary` | 308 `Redirect::permanent` |
| --- | --- | --- | --- |
| 方法 | 改为 GET | 保持 | 保持 |
| 用途 | 处理完表单 | 短暂改道 | 地址永久更换 |
| 缓存 | 不记住 | 不记住 | 浏览器长期记住 |

301 与 302 不保证 POST 会不会被改成 GET。实验用 307。308 被浏览器记住之后，它不再询问服务器。`Location` 不能来自未校验的用户输入（模块 23）。

## `redirect_see_other`

```rust
async fn redirect_see_other() -> Redirect {
    Redirect::to("/page")
}
```

**做什么**

返回 `Redirect::to("/page")`，即 303 See Other，`location` 指向 `/page`。

**为什么重要**

303 明确说：这一步已经完成，接下来做一次普通 GET。这是表单提交之后的正确跳转。浏览器刷新时不会再次 POST（post-redirect-get，模块 13）。正文故意为空。重定向说去哪里，不说内容是什么。

## `redirect_permanent`

```rust
async fn redirect_permanent() -> Redirect {
    Redirect::permanent("/")
}
```

**做什么**

返回 `Redirect::permanent("/")`，即 308，并带上 `location`。方法保持不变。

**为什么重要**

308 和它的临时对应 307 明确保留 HTTP 方法和正文。301 和 302 把方法语义留给了历史，浏览器有时把 POST 改成 GET，有时又不改。307 和 308 去掉这个猜测。浏览器会把永久重定向记很久。发错了再改回来，有的浏览器再也不问服务器。实验时用 307，或开无痕窗口。`Location` 可以是 `/page` 这样的相对路径，客户端按刚才的地址自己补全；也可以是带协议和主机的完整地址。Axum 原样交出，不改写。相对路径换域名仍然有效。搜索引擎会把排名转到新地址。

- 地址变了：308，`permanent`
- 表单之后：303，`to`
- 短暂、会反复改道：307，`temporary`

用 `curl -i` 和 `-L` 核对这三种。不加 `-L` 时，curl 停在 303，只看见 `Location`。

**小技巧**

浏览器按 F12 打开网络面板，勾上 Preserve log 和 Disable cache。点 HTML 页上那条链接，列表里先是 303，再是 200。点第一条，响应标头里的 `Location` 就是浏览器跟着走的地址。没有 Preserve log，页面一变，第一条就没了。

把这里的 `Redirect::to` 改成 `Redirect::permanent`，在浏览器里点一次，再改回去。地址往往还是被带走。无痕窗口才能躲开。实验先用 307，确定了再换成 308。

## `redirect_temporary`

```rust
async fn redirect_temporary() -> Redirect {
    Redirect::temporary("/page")
}
```

**做什么**

返回 `Redirect::temporary("/page")`，即 307 Temporary Redirect。

**为什么重要**

与 303 不同，307 让客户端用同样的方法和正文再请求一次。适合「这个端点暂时由别处提供」。
