---
title: 健康检查
description: 便宜的 JSON。进程还在就返回 200。
sidebar:
  label: 健康检查
  order: 36
---

前面的端点都在演示一种返回类型。`/health` 是给探针看的一小段 JSON：进程还在就返回 200，不查数据库。多种类型从同一个函数出去，是 [多种返回](/modules/03-handlers-responses/07-into-response/)。

[GET /health](http://127.0.0.1:3003/health)

| | 存活，本课的 `/health` | 就绪，模块 37 |
| --- | --- | --- |
| 问题 | 进程是否还在 | 现在能否处理真实请求 |
| 失败后 | 重启进程 | 停止把流量转过来 |
| 允许做的事 | 便宜的 JSON，不访问数据库 | 可以检查数据库 |

数据库抖动若被当成存活失败，编排器会反复重启健康进程。监控看两样：是不是 200，耗时多少。不是 200，或者太慢，都算失败。连续几次失败，负载均衡会把这台机器移出轮转，并叫醒人。响应里的纪元秒用来区分新回答和缓存。此处不放密钥或版本详情。探针通常不登录。

## `health`

```rust
#[derive(Serialize)]
struct HealthReport {
    status: String,
    epoch_seconds: u64,
}

async fn health() -> Json<HealthReport> {
    Json(HealthReport {
        status: "ok".to_string(),
        epoch_seconds: SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("clock before 1970")
            .as_secs(),
    })
}
```

**做什么**

进程还活着就返回 200 和一份小的 JSON。负载均衡器、Kubernetes 探针和可用性监控对它的调用比任何其他路由都多。`HealthReport` 只留一个足够小、又带类型的 `status` 字段。

**为什么重要**

两条值得照搬的约定：保持便宜，这里不碰数据库连接池或锁（模块 37 再加会看数据库的就绪检查）；保持 JSON，仪表盘才能解析。`axum::serve` 跑起来之后，这个端点有响应，就说明服务器已经起来。它是心跳，不是功能演示。

**小技巧**

监控经常发 `HEAD`，不发 `GET`。已登记的 GET 会自动应答：handler 照常跑，正文丢掉，只留状态和标头。`curl -I` 看到的就是同一组标头，没有正文。练习 1 比的就是 `curl -I` 和 `curl -s`。
