---
title: 04 · 路由
description: 路由表、路径参数与通配符、nest 与 merge、自定义 404 与 405，以及把服务挂成路由。
crate: module-04-routing
sidebar:
  order: 40
---

## 你会学到什么

- 路由表：`Router::new().route(...)`，一行一个方法选择器
- 方法选择器：`get`、`post`、`put`、`delete`、`head`、`options`、`any`，可以串在同一条路径上
- 路径参数 `/{id}` 和通配符 `/{*rest}`（0.8 语法；`/:id` 和 `/*rest` 会 panic）
- `nest`：把一个路由挂到前缀下，并带上它自己的子树 fallback
- `merge`：把各自建好的路由拼到一起（以及为什么要有 `reset_fallback`）
- `fallback` 做带品牌的 404，`method_not_allowed_fallback` 做带品牌的 405
- `route_service` / `nest_service`：挂上的是**服务**，不是 handler
- 用嵌套的 `/v1`、`/v2` 路由做版本
- 已登记的 GET 路径会自动处理 `HEAD`

## 前置条件

- 模块 01–03（你会写 handler、响应、`Json`、`NoContent`）

## 如何运行

```bash
cargo run -p module-04-routing
```

本模块监听 [http://127.0.0.1:3004](http://127.0.0.1:3004) （通过 `AXUM_PORT` 修改）。

## 端点

| 方法 | 路径 | 状态 | 用途 |
| --- | --- | --- | --- |
| GET | `/` | 200 | [路由表](/modules/04-routing/01-table/) · 用 HTML 列出本课的路由树 |
| GET | `/items` | 200 | [路由表](/modules/04-routing/01-table/) · 列出内存里当前的物品 |
| POST | `/items/{name}` | 201 | [路由表](/modules/04-routing/01-table/) · 从路径取名字，分配下一个 id，返回 201 |
| GET | `/items/{id}` | 200/404 | [路由表](/modules/04-routing/01-table/) · 数字则查找，其他文本按未找到返回 |
| PUT | `/items/{id}/{name}` | 200/404 | [路由表](/modules/04-routing/01-table/) · 按 id 把物品改成路径里的新名字 |
| DELETE | `/items/{id}` | 204/404 | [路由表](/modules/04-routing/01-table/) · 删掉存在的物品时返回 204 |
| GET | `/files/{*path}` | 200 | [通配符](/modules/04-routing/02-wildcard/) · `{*path}` 接住此前缀之后的整段路径 |
| GET | `/api/status`、`/api/version` | 200 | [嵌套](/modules/04-routing/03-nest/) · 函数里不写此前缀，前缀由 `nest` 加上 |
| GET | `/api/anything-else` | 404 JSON | [嵌套](/modules/04-routing/03-nest/) · 接住此前缀下没有登记的路径 |
| GET | `/admin/keys` | 200 | [合并](/modules/04-routing/04-merge/) · 路径写在被 `merge` 进来的路由自己身上 |
| GET | `/v1/hello` · `/v2/hello` | 200 | [版本](/modules/04-routing/05-version/) · 同一条内部路径，两套 handler |
| any | 未知路径 | 404 JSON | [404 与 405](/modules/04-routing/06-fallback/) · 主路由的 `fallback`，JSON 404 |
| PATCH | `/items/1` | 405 JSON | [404 与 405](/modules/04-routing/06-fallback/) · 路径已登记但方法不对，JSON 405 |
| GET | `/legacy/anything` | 200 | [服务挂载](/modules/04-routing/07-nest-service/) · `nest_service` 先剥掉前缀，再交给内层路由 |
| any | `/echo-method` | 200 | [方法选择](/modules/04-routing/08-methods/) · `any` 接受每一种方法，并回显它 |
| GET、POST | `/read-or-write` | 200（PUT → 405） | [方法选择](/modules/04-routing/08-methods/) · `on` 只接 GET 和 POST |
| GET、HEAD | `/head-demo` | 200 | [方法选择](/modules/04-routing/08-methods/) · 显式 `.head` 与自动 HEAD 的差别 |
| GET | `/typed-items/{id}` | 200 / 400 / 404 | [方法选择](/modules/04-routing/08-methods/) · `Path<u32>` 解析失败时 handler 不运行，得到 400 |
| GET | `/docs`、`/docs/` | 200 / 308 | [尾斜杠与服务](/modules/04-routing/09-trailing-slash/) · `route_with_tsr` 把另一种写法重定向过来 |
| GET | `/service` | 200 | [尾斜杠与服务](/modules/04-routing/09-trailing-slash/) · `route_service` 挂上一个手写的 `service_fn` |
| GET | `/svc/known`、`/svc/anything` | 200 | [尾斜杠与服务](/modules/04-routing/09-trailing-slash/) · 普通 handler 行，加上子树里的 `fallback_service` |

## 关键概念

```rust
Router::new()
    .route("/items/{item}", post(create).get(read).delete(remove))
    .route("/files/{*rest}", get(wildcard))
    .nest("/api", api_router)            // subtree + prefix
    .merge(admin_router)                 // bolt-on
    .fallback(not_found_json)            // branded 404
    .method_not_allowed_fallback(not_allowed_json) // branded 405

// Lesson 7-8
    .route("/echo-method", any(echo_method))                       // every method
    .route("/read-or-write", on(MethodFilter::GET.or(MethodFilter::POST), h))
    .route("/head-demo", get(get_h).head(head_h))                  // explicit HEAD
    .route_with_tsr("/docs", get(docs))                            // /docs/ -> /docs
    .route_service("/service", service_fn(my_service))             // a tower Service
    .nest("/svc", Router::new().fallback_service(service_fn(my_service)))
```

路由是 URL 和 handler 的对照表。Axum 在构造 `Router` 时检查每一次 `.route(...)`，冲突会在启动时 panic。坏掉的路由表是写程序的人弄错的，不是用户的输入，运行时没有合理的办法，只能停下来告诉你。测试和第一次手动运行就能抓住。链的先后不影响匹配；从上往下读，应当像一张目录。

请求先被切成路径段，再沿着这棵树往下走。找到一行之后才看方法。参数按名字留下，交给 `Path`。三条问题按这个顺序问：路径有没有这一行？这一行接不接受这个方法？如果都不是，是哪一份 fallback 或哪一个服务在回答？404 查路径，405 查方法，正文不像预期就查是谁在回答。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 252" role="img" aria-label="请求先切成路径段并沿树走。没有这一行是 404，方法没登记是 405，对上了才到 handler。挂上的服务会先剥掉前缀" style="width:100%;max-width:40rem;height:auto">
  <path d="M16 54 V228 M16 100 H36 M16 164 H36 M16 228 H36 M236 100 H280 M236 164 H280 M236 228 H280" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45"/>
  <g fill="currentColor"><circle cx="16" cy="36" r="5"/><circle cx="16" cy="100" r="5"/><circle cx="16" cy="164" r="5"/><circle cx="16" cy="228" r="5"/></g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="18" width="160" height="36" rx="6"/>
    <rect x="36" y="82" width="200" height="36" rx="6"/>
    <rect x="280" y="82" width="200" height="36" rx="6"/>
    <rect x="36" y="146" width="200" height="36" rx="6"/>
    <rect x="280" y="146" width="220" height="36" rx="6"/>
    <rect x="36" y="210" width="200" height="36" rx="6"/>
    <rect x="280" y="210" width="280" height="36" rx="6"/>
  </g>
  <g fill="currentColor" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" dominant-baseline="central">
    <text x="48" y="36">切成路径段</text>
    <text x="48" y="100">沿树找到一行</text>
    <text x="292" y="100">没有这一行 → 404</text>
    <text x="48" y="164">再看这一行的方法</text>
    <text x="292" y="164">方法没登记 → 405</text>
    <text x="48" y="228">方法对上了</text>
    <text x="292" y="228">handler；服务先剥掉前缀</text>
  </g>
</svg>
<figcaption>先走路，再看方法。404 查路径，405 查方法。正文不像预期，就查是哪一份 fallback 或哪一个服务在回答。</figcaption>
</figure>

- 一个路径模式对应一个 **MethodRouter**；把方法选择器串在它上面。
- Handler 和**服务**：`route` / `nest` / `fallback` 接收 handler；`route_service` / `nest_service` / `fallback_service` 接收任意 tower `Service`（`ServeDir`、代理、gRPC）。
- 只登记了 `get(..)` 时，Axum 会替你应答 `HEAD`（同样的标头，没有正文）。
- `/docs` 和 `/docs/` 是不同的路径。`route_with_tsr`（axum-extra，feature `routing`）登记其中一种，并把另一种重定向过来。
- 同一位置的参数名必须一致（本课用 `{item}`，不要在同一位置换成另一个名字）。
- 嵌套路由保留自己的 fallback；`merge` 不允许两份显式 fallback，这正是 `reset_fallback()` 的用途。

下面按操作往下读，每一页只比上一页多一种做法：

1. [路由表](/modules/04-routing/01-table/) — 一条路径一个 MethodRouter，方法选择器串在同一行
2. [通配符](/modules/04-routing/02-wildcard/) — `{*path}` 接住前缀之后的整段
3. [嵌套](/modules/04-routing/03-nest/) — `nest` 加前缀，子树自带 fallback
4. [合并](/modules/04-routing/04-merge/) — `merge` 不加前缀；两份 fallback 先 `reset_fallback`
5. [版本](/modules/04-routing/05-version/) — 同一条内部路径，两个前缀
6. [404 与 405](/modules/04-routing/06-fallback/) — 没有这一行，和这一行的方法不对
7. [服务挂载](/modules/04-routing/07-nest-service/) — `nest_service` 挂服务，前缀先被剥掉
8. [方法选择](/modules/04-routing/08-methods/) — `any`、`on`、显式 HEAD、`Path<u32>`
9. [尾斜杠与服务](/modules/04-routing/09-trailing-slash/) — `/docs` 与 `/docs/` 是两条路径；`route_service` 与 `fallback_service` 挂服务

### 路由表的习惯

这些不是规定，是让表在半夜还能读懂的习惯。

- 集合用复数名词。标识放在路径末尾。路径里不要写动词，方法才是动词。
- 筛选和排序放查询串，模块 05 来读。身份在路径里，选项在问号后面。
- 按功能拆：一个功能一个函数，返回 `Router`，在 `main` 里 `nest` 或 `merge`。handler 不写前缀，以后才能挪。
- fallback 在主路由定义一次。只有子树真的要另一种说法时，才再加一份。前缀不要套超过两层。

### 讲完这一课最常问的

- `nest` 还是 `merge`？里面写的是不带前缀的路径、你想加一个名字，用 `nest`。里面已经写了完整路径，用 `merge`。
- `.route` 的先后影响匹配吗？不影响，树不在乎顺序。影响的是好不好读，所以按目录来分组。layer 和 fallback 有自己的规则，模块 10 再讲。
- 版本放在 URL 还是标头里？两种都可以。URL 最好试，日志里也最好认。标头让地址更干净，但从浏览器试更麻烦。模块 18 再比较。
- 一定要 `route_with_tsr` 吗？文档、博客这种公开页面，顺手加一次重定向很合适。API 多数团队选定一种写法，写进文档，然后就不管了。
- 为什么是启动时 panic，而不是返回一个错误？坏路由是程序员的错误。构造时失败，测试和第一次运行就能看见。
- 两个路由能共用一个函数吗？能。同一个函数可以传给好几次 `.route`。
- handler 能知道匹配到的是哪个模式吗？能。`MatchedPath` 在模块 05 的 [请求信息](/modules/05-extractors/07-request/)。日志里记下模式，而不是每一个具体的数字。

## 可运行的例子

例子跟上面这九页走，页首是可点的地址。

## 试一试

```bash
BASE=http://127.0.0.1:3004

curl -si $BASE/                                  # the route tree
curl -si $BASE/items                             # list
curl -si -X POST $BASE/items/lantern             # 201, "created item 3"
curl -si $BASE/items/3                           # 200 "item 3 is 'lantern'"
curl -si -X PUT $BASE/items/3/lantern-of-light   # 200 rename
curl -si -X DELETE $BASE/items/3                 # 204
curl -si $BASE/items/banana                      # 404-style miss (not an id)
curl -si $BASE/files/assets/css/main.css         # 200, wildcard demo
curl -si $BASE/api/status                        # nested router
curl -si $BASE/api/wat                           # nested fallback (JSON)
curl -si $BASE/wat                               # main fallback (JSON) — different!
curl -si $BASE/admin/keys                        # merged router
curl -si $BASE/v1/hello && curl -si $BASE/v2/hello
curl -si $BASE/legacy/anything                   # nest_service
curl -si -X PATCH $BASE/items/1                  # branded 405
curl -I $BASE/items                              # automatic HEAD (empty body)
curl -si $BASE/items/                            # trailing slash = different path -> 404

curl -s -X PATCH $BASE/echo-method               # any() accepts every method
curl -s -X POST  $BASE/read-or-write             # on(GET|POST)
curl -si -X PUT  $BASE/read-or-write             # 405
curl -si $BASE/head-demo && curl -sI $BASE/head-demo   # note x-served-by differs
curl -si $BASE/typed-items/1                     # typed Path<u32>
curl -si $BASE/typed-items/abc                   # 400, handler never runs
curl -si $BASE/docs/                             # 308 -> /docs (route_with_tsr)
curl -s  $BASE/service                           # hand-written service_fn
curl -s  $BASE/svc/known && curl -s $BASE/svc/anything
```

第一行把地址放进 `BASE`。右边的注释是答案，先猜再跑。嵌套 fallback 和主 fallback 紧挨着，方便比两种说法。大写 `I` 的那一行是自动 HEAD。带尾斜杠的那一行会落到 404，因为和没有斜杠的不是同一行。用 `&&` 串起来的那两行，是两个版本先后各打一次。后半段属于方法选择和尾斜杠。某一行和注释不一致，先在代码里找原因，这种意外最值得记。

## 常见错误

- 从 0.8 之前的教程抄 `/:id` 或 `/*rest`。Axum 0.8 会在**启动时 panic**，报 "invalid route"。本课程的写法是 `/{id}`、`/{*rest}`。
- 同一位置用了两个参数名（`/users/{id}` 和 `/users/{name}`）。路由把它们看成同一个 `*` 位置，所以每个位置的名字必须一致。
- 向 `/items` 发 POST（此时还没有名字）。本模块故意把数据放在路径里；JSON 请求正文在模块 05。
- 以为 `/items/` 能匹配 `/items`。尾部斜杠是另一行；写法要一致（模块 12 的 `NormalizePathLayer` 可以把它们合成一条）。
- 合并两个都调用了 `fallback()` 的路由。构造时会 panic。对想放弃其 fallback 的那个路由调用 `.reset_fallback()`。
- 忘了 `nest` 进去的 handler 看不到前缀。handler 不要写前缀，让 `nest` 来命名。

- 写成 `.route("/docs/", ..)` 却指望 `/docs` 也能用。`route_with_tsr` 只重定向**另一种**写法，所以登记你希望用户最终落到的那一种。
- 把 `Service` 传给 `fallback`。服务要走 `fallback_service`。

## 练习

1. 添加 `GET /items/count`。对叶子路径，精确路径会压过 `/items/{item}`；试一下，看精确匹配和参数匹配的优先级。
2. 嵌套一个 `/users` 路由，带上 `GET /users/{id}` 和它自己的 fallback。
3. 添加 `GET /v0/hello`，用 301 重定向到 `/v1/hello`（重定向用模块 03 的写法）。
4. 让 `PATCH /items/1` 在方法 fallback 里返回你自己选的状态码（真实服务里仍应保持 405）。
5. 把同一个 `api_routes` 再挂到第二个前缀，例如 `nest("/v3/api", ...)`，两边都用 curl 打一次，证明 handler 看不到自己的前缀。

加练：把一份账单路由写成自己的函数，`merge` 进主路由，并决定谁的 404 会赢。
