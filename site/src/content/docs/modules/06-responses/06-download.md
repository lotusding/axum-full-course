---
title: 下载
description: Content-Disposition attachment，文件名先剥掉危险字符。
sidebar:
  label: 下载
  order: 66
---

`Content-Disposition: attachment` 让浏览器另存为，而不是直接打开。文件名来自 URL，先剥掉字母、数字、点和横线以外的字符，再放进标头。

[GET /download/notes.md](http://127.0.0.1:3006/download/notes.md)

## `download`

```rust
async fn download(Path(filename): Path<String>) -> Response {
    let file_bytes = "These are the course notes for module 06.
Responses are code too: into_response() for the body,
into_response_parts() for the decorations.\n";

    // Header values cannot contain newlines or control chars. This handler
    // defends the CONTACT surface: strip anything outside classic alphanum,
    // dot or dash before the name goes on the wire.
    let safe_filename: String = filename
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '-')
        .collect();

    let disposition = format!("attachment; filename=\"{safe_filename}\"");
    let ok_disposition: Result<HeaderValue, _> = disposition.parse();

    match ok_disposition {
        Ok(value) => (
            StatusCode::OK,
            [
                (header::CONTENT_DISPOSITION, value),
                (header::CONTENT_TYPE, HeaderValue::from_static("application/octet-stream")),
            ],
            file_bytes,
        )
            .into_response(),
        // Fallback if the browser sent something header-hostile (the parse
        // above would fail): answer plain, no disposition, same status.
        Err(_) => (StatusCode::OK, Body::from(file_bytes)).into_response(),
    }
}
```

**做什么**

把一小段内存里的字节当作文件，以 `application/octet-stream` 发出，`Content-Disposition` 是 `attachment; filename="..."`。标头值不能含换行或控制字符，所以文件名先过滤，再放进去。

**为什么重要**

`inline` 是显示，`attachment` 是不要显示、另存为，并建议一个名字。加上 `application/octet-stream`，浏览器不再猜测，直接提议保存。写明 MIME 类型是为了避免嗅探。文件名来自 URL，也就是来自用户，再直接进标头。引号能撑破引号里的字符串，换行能试图注入新的标头。库会拒绝控制字符，引号之类仍要自己处理。

两层防护，都不 panic。先只留 ASCII 字母、数字、点和横线，其余删掉。再解析成 `HeaderValue`。这一步仍失败，就以同样的状态回答，只是不带 disposition。编码后的引号会被滤掉，下载仍然成功。生产环境还要用 `mime_guess`（模块 27）校验或猜测，不能原样信任。磁盘上的路径还要防斜杠翻到别的目录，也在模块 27。标头注入的攻击在模块 23。

**小技巧**

`curl -OJ` 会用服务器建议的文件名保存。把内容类型改成 `text/plain`，把 `attachment` 改成 `inline`，再在浏览器里打开。同一段字节会画在页面上，而不是另存为。看完改回去。

去掉过滤，再用带编码引号的名字请求一次。disposition 的形状会被撑破。看完把过滤放回去。
