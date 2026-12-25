# PaperLens Design System (`DESIGN.md`)

> 权威前端设计规范 · **Celestial Obsidian & Champagne Brass Observatory（天象黑曜石与香槟黄铜星图观察室）**。
> 融合 **Apple HIG**、**Microsoft Fluent 2 / IBM Carbon**（4px 间距刻度）、**Material Design 3**（标准断点）与 **Atlassian**（全站 Token 纪律），搭配博物馆级明暗对照（Chiaroscuro）光影、镌刻黄铜星盘与跨学科典藏排印。

---

## 1. 视觉美学定位

- **默认主题（Dark — Celestial Obsidian & Champagne Brass）**：
  - 黑曜石丝绒底 `#080A0F` + 次级玄色 `#0D1017` + 烟熏玻璃 `#121620`
  - 暖古象牙主字 `#F4EFE6` + 拉丝香槟黄铜主色 `#D4B06A` / `#EBD094`
  - 天文星光年份渐变：`#4C5B70` → `#6B879E` → `#8FB4C9` → `#C7A96F` → `#EBD094`
- **浅色主题（Light — Louvre Travertine & Antique Bronze）**：
  - 卢浮洞石暖米 `#F6F3EC` + 墨褐主字 `#161412` + 古铜金 `#9A6F2E`
- **字体排印**：
  - 展示标题：`Newsreader`（光学可变衬线，配香槟斜体副句）
  - 正文界面：`Inter` + `Noto Sans SC`
  - 编号、年份与引用数：`JetBrains Mono`（`tabular-nums`）

---

## 2. Design Tokens 单一真值表（`src/styles/tokens.css`）

- 间距：`--space-05: 2px` .. `--space-16: 64px`（4px 刻度）
- 圆角：`--radius-xs: 4px` · `--radius-sm: 6px` · `--radius-md: 10px` · `--radius-lg: 14px` · `--radius-xl: 18px` · `--radius-pill: 9999px`
- 断点（Material Design 3 强制唯一）：`max-width: 1023px`、`max-width: 839px`、`max-width: 599px`

---

## 3. 强制验收流程
1. `npm run typecheck; npm run build` 零错误通过；
2. 部署至 `https://paper.dadaohuifu.cn/` 并直接对线上域名渲染 **桌面端 `1440×900`（默认深色 + 浅色）** 与 **移动端 `390×844`** 截图验收。
