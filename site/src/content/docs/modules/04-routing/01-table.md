---
title: 路由表
description: 一条路径一个 MethodRouter，方法选择器串在同一行上。
sidebar:
  label: 路由表
  order: 41
---

一条路径一个 MethodRouter。这一页把 `post`、`get`、`delete` 串在同一行：集合是 `/items`，单件是带 `{item}` 的那一行。下一种路径是 [通配符](/modules/04-routing/02-wildcard/)。

<figure>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 280" role="img" aria-label="路由表：路径往下分叉，方法写在节点旁边" style="width:100%;max-width:40rem;height:auto">
  <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45">
    <path d="M16 46 V108 H47"/>
    <path d="M52 118 V180 H83"/>
    <path d="M88 190 V252 H119"/>
  </g>
  <g fill="currentColor">
    <circle cx="16" cy="36" r="5"/>
    <circle cx="52" cy="108" r="5"/>
    <circle cx="88" cy="180" r="5"/>
    <circle cx="124" cy="252" r="5"/>
  </g>
  <g fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.35">
    <rect x="36" y="22" width="40" height="28" rx="6"/>
    <rect x="72" y="94" width="72" height="28" rx="6"/>
    <rect x="108" y="166" width="84" height="28" rx="6"/>
    <rect x="144" y="238" width="84" height="28" rx="6"/>
    <rect x="340" y="22" width="52" height="28" rx="6"/>
    <rect x="340" y="94" width="52" height="28" rx="6"/>
    <rect x="340" y="166" width="58" height="28" rx="6"/>
    <rect x="406" y="166" width="52" height="28" rx="6"/>
    <rect x="466" y="166" width="78" height="28" rx="6"/>
    <rect x="340" y="238" width="52" height="28" rx="6"/>
  </g>
  <g fill="currentColor" font-size="15" dominant-baseline="central">
    <g font-family="ui-monospace, SFMono-Regular, Menlo, monospace">
      <text x="48" y="36">/</text>
      <text x="86" y="108">items</text>
      <text x="120" y="180">{item}</text>
      <text x="156" y="252">{name}</text>
    </g>
    <g font-family="ui-sans-serif, system-ui, sans-serif" font-size="13">
      <text x="352" y="36">GET</text>
      <text x="352" y="108">GET</text>
      <text x="350" y="180">POST</text>
      <text x="418" y="180">GET</text>
      <text x="476" y="180">DELETE</text>
      <text x="354" y="252">PUT</text>
    </g>
  </g>
</svg>
<figcaption>往下多一段路径，才是新的一行。右边的方法挂在同一个节点上，<code>post</code>、<code>get</code>、<code>delete</code> 不是三条路径。</figcaption>
</figure>

[GET /](http://127.0.0.1:3004/) · [GET /items](http://127.0.0.1:3004/items) · [POST /items/lantern](http://127.0.0.1:3004/items/lantern) · [GET /items/3](http://127.0.0.1:3004/items/3) · [PUT /items/3/lantern-of-light](http://127.0.0.1:3004/items/3/lantern-of-light) · [DELETE /items/3](http://127.0.0.1:3004/items/3)

```rust
        .route("/", get(dashboard))
        // BOTH selectors on one path register one MethodRouter for the row;
        // `post` creates by name-in-path, `get` reads by numeric id.
        .route("/items", get(list_items))
        .route(
            "/items/{item}",
            post(create_item).get(read_item).delete(delete_item),
        )
        // Two path params in one row (id and new name): Lesson 2 material.
        .route("/items/{item}/{name}", put(rename_item))
```

## `item_store`

```rust
fn item_store() -> &'static Mutex<HashMap<u32, String>> {
    static ITEMS: std::sync::OnceLock<Mutex<HashMap<u32, String>>> = std::sync::OnceLock::new();
    ITEMS.get_or_init(|| {
        Mutex::new(HashMap::from([
            (1_u32, "ring".to_string()),
            (2, "amulet".to_string()),
        ]))
    })
}
```

**做什么**

在 `static` 里放一把 `Mutex<HashMap<u32, String>>`，`OnceLock` 在第一次使用时放进两件物品。

**为什么重要**

`static` 活得和程序一样久，请求之间还记得这些物品。`Mutex` 把修改排成一列（模块 02 第 3 课）。模块 07 会换成 `State`，模块 14 换成数据库连接池；handler 可以保持原样。本模块故意把物品数据放在 URL 里，请求正文要等模块 05 的提取器。

## `dashboard`

```rust
async fn dashboard() -> Html<&'static str> {
    Html(
        "<h1>Module 04 — Routing</h1>\
         <ul>\
         <li>CRUD: GET /items &middot; POST /items/{name} &middot; GET|DELETE /items/{id} &middot; PUT /items/{id}/{name}</li>\
         <li>Wildcard: GET /files/{*path} — try /files/assets/css/main.css</li>\
         <li>Nest: GET /api/status — and GET /api/anything-else hits the nested fallback</li>\
         <li>Merge: GET /admin/keys (merge adds routes, no prefix; reset_fallback demo)</li>\
         <li>Versioning: GET /v1/hello vs GET /v2/hello</li>\
         <li>Service mount: GET /legacy/anything</li>\
         <li>Fallbacks: any unknown path — and PATCH /items/1 for the 405 one</li>\
         <li>any(): ANY /echo-method &middot; on(): GET|POST /read-or-write &middot; HEAD: /head-demo &middot; typed: /typed-items/{id}</li>\
         <li>Trailing slash: /docs and /docs/ &middot; services: /service, /svc/known, /svc/anything</li>\
         </ul>",
    )
}
```

**做什么**

返回一段 HTML，列出本课的路由。

## `list_items`

```rust
async fn list_items() -> String {
    let pairs: Vec<String> = item_store()
        .lock()
        .expect("store lock is fine")
        .iter()
        .map(|(id, name)| format!("{id}: {name}"))
        .collect();
    format!("items now: [{}]", pairs.join(", "))
}
```

**做什么**

锁住存储，把 id 和名字抄出来，放锁，再拼成一行。

**为什么重要**

`/items` 是集合那一行；下面带参数的是单件那一行。不要握着 `Mutex` 去组装整份响应。

## `create_item`

```rust
async fn create_item(Path(name): Path<String>) -> (StatusCode, String) {
    let mut store = item_store().lock().expect("store lock is fine");
    let next_id = store.keys().max().copied().unwrap_or(0) + 1;
    let inserted = store.insert(next_id, name.clone());
    drop(store);
    match inserted {
        None => (
            StatusCode::CREATED,
            format!("created item {next_id}: '{name}'\n"),
        ),
        // Unreachable with fresh ids, but keep the door open for reuse bugs.
        Some(old) => (
            StatusCode::CONFLICT,
            format!("id {next_id} already held '{old}'\n"),
        ),
    }
}
```

**做什么**

从路径取名字（正文解析留到模块 05），分配下一个空闲 id，存进去，回答 201。

**为什么重要**

`post(...).get(...).delete(...)` 把多个方法选择器串到同一行：一个路径模式一个 MethodRouter。已登记的方法也会自动应答 HEAD。`Path(name)` 两边的括号把包装拆开，拿到的是普通字符串。下一个 id 是现有最大 id 加一。`insert` 返回 `None` 才是新建。那条 `CONFLICT` 用全新 id 时走不到，留着是为了以后 id 被重用。

**注意**

同一路径模式只登记一次。把方法串在同一行，不要把同一条路径写三次。写三次的话，启动时会 panic。没串上的方法，例如 PATCH，自动是 405，并带上 `Allow`。

**小技巧**

对集合那一行发 `HEAD`（`curl -I`）。状态和标头还在，正文没有，而这里没有写 HEAD handler。Axum 对每个带 `get` 的行都会这样：跑 GET handler，再丢掉正文。显式接管是 [方法选择](/modules/04-routing/08-methods/)。

把这一行的花括号改成旧教程里的冒号，服务器会立刻 panic，报 invalid route。这就是过时教程的那种崩溃。看完把花括号放回去。

练习 1 在旁边加一条精确路径。字面段比参数段更具体，精确路径会赢，带数字的请求仍走参数这一行。同一位置的名字必须一致：改名这一行若把第一段改成别的名字，而其他行仍用 `item`，启动时也会 panic。一个位置只留一个名字。

## `read_item`

```rust
async fn read_item(Path(item): Path<String>) -> (StatusCode, String) {
    match item.parse::<u32>() {
        Ok(id) => match item_store().lock().expect("store lock is fine").get(&id) {
            Some(name) => (StatusCode::OK, format!("item {id} is '{name}'\n")),
            None => (StatusCode::NOT_FOUND, format!("no item {id}\n")),
        },
        Err(_) => (
            StatusCode::NOT_FOUND,
            format!("'{item}' is not an item id (numbers only)\n"),
        ),
    }
}
```

**做什么**

自己解析这一段：数字就去查，其他文本按未找到回答，例如 `banana`。

**为什么重要**

解析留在明处。数字不存在是 404，不是数字也是 404，这是这里的选择。模块 05 的 `Path<u32>` 会代劳，不是数字的请求到不了函数里，回答 400。格式不对用 400，格式对但没有这个东西用 404。

## `rename_item`

```rust
async fn rename_item(Path((item, name)): Path<(String, String)>) -> (StatusCode, String) {
    match item.parse::<u32>() {
        Ok(id) => {
            let old = item_store()
                .lock()
                .expect("store lock is fine")
                .insert(id, name.clone());
            match old {
                Some(_) => (StatusCode::OK, format!("item {id} renamed to '{name}'\n")),
                None => (StatusCode::NOT_FOUND, format!("no item {id} to rename\n")),
            }
        }
        Err(_) => (
            StatusCode::NOT_FOUND,
            format!("'{item}' is not an item id (numbers only)\n"),
        ),
    }
}
```

**做什么**

按 id 把物品改成路径里的新名字。id 不是数字，或库里没有这个 id，都是 404。

## `delete_item`

```rust
async fn delete_item(Path(item): Path<String>) -> (StatusCode, NoContent) {
    let removed = match item.parse::<u32>() {
        Ok(id) => item_store().lock().expect("store lock is fine").remove(&id),
        Err(_) => None,
    };
    if removed.is_some() {
        (StatusCode::NO_CONTENT, NoContent)
    } else {
        (StatusCode::NOT_FOUND, NoContent)
    }
}
```

**做什么**

id 能解析并且存在时删掉它。元组的第一项给出 204 或 404，`NoContent` 给出空正文。

**为什么重要**

和别的 CRUD handler 一样，用状态区分命中和未命中。成功的那一种是「做完了，没什么要说」。
