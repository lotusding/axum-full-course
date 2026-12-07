---
title: 01 · 介绍与启动
description: Axum 是什么，它与 Tokio、Hyper、Tower 的关系，以及使用 axum::serve 编写的第一个服务器。
crate: module-01-intro
sidebar:
  order: 10
---

## 你会学到什么

- Axum 是什么，以及它与 Tokio、Hyper、Tower 的关系
- 使用 `axum::serve` 和 `#[tokio::main]` 编写的第一个服务器
- 纯文本响应与带类型的 JSON 响应
- 从环境变量读取配置（端口）
- 编辑时自动重载（使用 `bacon`）

## 前置条件

- Rust 1.80+（使用 [rustup](https://rustup.rs) 安装）
- 终端中可用 `curl`

不假定已具备 HTTP 或 async 背景。模块 02 会补上这部分。

## 如何运行

```bash
cargo run -p module-01-intro
```

本模块监听 [http://127.0.0.1:3001](http://127.0.0.1:3001) （通过 `AXUM_PORT` 修改）。

编辑时可自动重载：

```bash
cargo install --locked bacon
bacon run -- -p module-01-intro
```

`--` 之后的内容会直接传给 `cargo run`，因此 `-p module-01-intro` 用于选择模块。希望命令更短时，进入模块目录后直接运行 `bacon run`：

```bash
cd module-01-intro
bacon run
```

## 端点

| 方法 | 路径 | 响应 | 用途 |
| --- | --- | --- | --- |
| GET | `/` | 200 · text/plain | 返回 `&'static str`，自动标成 `text/plain` |
| GET | `/text` | 200 · text/plain | 多行纯文本，方便用 `curl -i` 看响应头 |
| GET | `/json` | 200 · application/json | serde 序列化结构体，`Json` 标成 `application/json` |
| GET | `/port` | 200 · text/plain | 报告当前端口，以及怎样用 `AXUM_PORT` 改掉 |
| GET | `/now` | 200 · text/plain | 返回当前纪元秒，用来手测保存后是否重载 |

## 关键概念

整门课程可以装进这五行：

```rust
#[tokio::main]
async fn main() {
    let app = Router::new().route("/", get(root));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3001").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
```

- `#[tokio::main]`：启动驱动一切的异步运行时（async runtime）。
- `Router::new().route(...)`：将「方法 + 路径」映射到 handler。
- `TcpListener::bind`：端口来自这里。
- `axum::serve`：持续接受连接的请求循环。

## 可运行的例子

- HelloWorld — `/`
- PlainText — `/text`
- JsonHello — `/json`
- PortFromEnv — `/port`
- ReloadCheck — `/now`

## 试一试

```bash
curl -s http://127.0.0.1:3001/
curl -si http://127.0.0.1:3001/text
curl -s http://127.0.0.1:3001/json
curl -s http://127.0.0.1:3001/port
AXUM_PORT=4011 cargo run -p module-01-intro &   # then:
curl -s http://127.0.0.1:4011/port
curl -s http://127.0.0.1:3001/now
```

使用 `bacon run -- -p module-01-intro` 时，修改 `/now` 中的文本并保存。服务器会重新构建并重启，响应随之变化，无需再手动操作。

## 常见错误

- 遵循 0.7 之前的教程并调用 `axum::Server::bind`。该类型已经移除。请使用 `axum::serve(listener, app)`（就是这个形式）。
- 忘记 `#[tokio::main]`。此时 `main` 无法 await 监听器，或者二进制文件在绑定后立即退出。
- `:3001` 已有进程占用。每个课程模块都有自己的端口（3000 + 模块号），另一个模块可能仍在运行。
- 使用旧示例中的路径语法 `/:id`。在 Axum 0.8 中，这会在启动时 **panic**。本课程一律使用 `/{id}`（模块 04）。
- 为 axum 设置 `default-features = false` 却未列出 feature。`tokio`、`json` 等都是默认 feature，本课程假定它们处于开启状态。
- 写成 `bacon -p module-01-intro run`。bacon 会把 `-p` 读成自己的选项，因此 Cargo 收不到它。请把 Cargo 的参数放在 `--` 之后：`bacon run -- -p module-01-intro`。

## 练习

1. 添加 `GET /bye`，返回一段简短的 `&'static str` 告别语。
2. 添加 `GET /json-me`，返回一个关于你自己、包含三个字段的 JSON 结构体。
3. 使用 `AXUM_PORT=4011` 运行本模块，并访问 `/port`。
4. 安装 `bacon`，修改 `/now` 的文本，观察自动重启后的更新。
