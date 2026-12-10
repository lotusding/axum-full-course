---
title: 流
description: Body::from_stream 一块一块发出去，不先缓冲。
sidebar:
  label: 流
  order: 70
---

前面的正文都是一次性交出去的。`Body::from_stream` 一块一块发，不先缓冲。用 `curl -N` 能看见一行一行到来。

[GET /stream](http://127.0.0.1:3006/stream)

## `stream_demo`

```rust
async fn stream_demo() -> Response {
    let chunks = stream::unfold(1u32, |step| async move {
        if step > 5 {
            return None;
        }
        tokio::time::sleep(Duration::from_millis(300)).await;
        let chunk: Result<Bytes, Infallible> = Ok(Bytes::from(format!("chunk {step} of 5\n")));
        Some((chunk, step + 1))
    });
    (
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        Body::from_stream(chunks),
    )
        .into_response()
}
```

**做什么**

`Body::from_stream` 接受任何产出 `Result<Bytes, _>` 的 `Stream`。`stream::unfold` 每一步睡 300 毫秒，再产出一块，一共五块。

**为什么重要**

没有缓冲。一次只存在一块。10 GB 的文件或一条直播，内存都是平的，像水龙头，不是水桶。模块 26–30 用它做大文件、范围请求和视频。

正文长度事先不知道，所以没有 `Content-Length`，改用分块传输，每一块自己带一个长度。状态和标头先离开。第一块发出去之后，状态已经是 200，没法再改成 500。中途坏了，连接提前结束。授权、是否存在、校验，都要在开流之前做完。

**小技巧**

`curl -N` 的大写 `N` 是不要缓冲。不加它，curl 可能攒到结束才一次显示，看不出一块一块来。服务器两次做的是同一件事，变的是客户端。练习 5 把每块写成 `data:` 加两个换行，那就是模块 25 的 SSE 的形状。
