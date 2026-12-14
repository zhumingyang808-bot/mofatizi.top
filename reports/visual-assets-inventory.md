# 魔法梯子 (mofatizi.top) 原创视觉素材清单与对账报告

> 诚实记录：在第一阶段生成 3D 玻璃魔方（`hero-cube.jpg`）与线路玻璃圆环（`card-route.jpg`）后，生图工具遇到配额与容量限制（`RESOURCE_EXHAUSTED` / `UNAVAILABLE`），因此其余卡片配图、Logo、Favicon 与 OG 分享图均采用与水晶魔方浅紫主题一致的原创矢量 SVG 实现，构建时 Astro 已自动将两张 JPG 主图转码为高压缩比 WebP（`hero-cube.*.webp` 与 `card-route.*.webp`）。

| # | 素材名称 | 本地路径 | 使用页面 | 实际生成方式 | 状态 |
|---|---|---|---|---|---|
| 1 | 首页桌面/移动水晶魔方主视觉 | `src/assets/hero-cube.jpg`（构建输出 `WebP`） | 首页 Hero | AI 3D 玻璃魔方生成 + Astro WebP 优化 | 已完成 |
| 2 | 网络线路玻璃圆环 | `src/assets/card-route.jpg`（构建输出 `WebP`） | 首页「本期精选」第 2 卡 | AI 3D 玻璃圆环生成 + Astro WebP 优化 | 已完成 |
| 3 | 套餐玻璃叠层图标 | 内联矢量 SVG（`src/pages/index.astro`） | 首页「本期精选」第 1 卡 | 原创矢量分层玻璃卡片 SVG | 已完成 |
| 4 | 客户端水晶笔记本图标 | 内联矢量 SVG（`src/pages/index.astro`） | 首页「本期精选」第 3 卡 | 原创矢量紫光笔记本 SVG | 已完成 |
| 5 | 品牌阶梯 Logo 与 Favicon | `public/favicon.svg` + `Header.astro` / `Footer.astro` | 全站页眉、页脚与标签页 | 原创矢量紫阶梯 Logo SVG | 已完成 |
| 6 | OG 分享图 | `public/og-cover.svg` | 全站 `og:image` / `twitter:image` | 原创矢量 1200×630 SVG | 已完成 |
| 7 | 其余专题/栏目/404 独立插画 | 文本/徽章与统一排版组件承接 | 栏目页与 404 页 | 暂未单独生成独立位图 | 受生图配额限制未生成独立位图 |
