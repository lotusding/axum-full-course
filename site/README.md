# 配套讲解站

Axum 课程的 Starlight 站点。中文页面在 `/`，英文页面在 `/en/`。可运行的课程仍在仓库根目录的 `module-*` crate 里。

在 `site/` 目录执行：

```bash
npm install
npm run check
npm run dev
```

`npm run check` 对照中文页和模块 README：二级标题、练习条数、代码块。对不上就退出码非零。

`npm run dev` 和 `npm run build` 会先把各模块 README 写成 `src/content/docs/en/modules/`，这一目录不提交。

`npm run build` 把静态站生成到 `site/dist/`。
