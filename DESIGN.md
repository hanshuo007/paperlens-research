# PaperLens Design System (`DESIGN.md`)

> 权威前端设计规范 · **Archival Folio & Swiss Typographic Gallery（宣纸印本与瑞士排印画廊）**。
> 融合 **Apple HIG**（内容至上、克制留白、触控底线）、**Microsoft Fluent 2 / IBM Carbon**（4px 间距刻度）、**Material Design 3**（标准响应式断点）与 **Atlassian**（全站 Token 强制纪律），彻底摒弃廉价 SaaS 圆角卡片与荧光渐变。

---

## 1. 视觉美学定位

- **灵感来源**：*Stripe Press*、*The Paris Review*、*Aesop*、*Are.na* 与古典学术印本版式。
- **材质与色彩**：
  - 浅色 **Cotton Rag Folio（宣纸印本）**：`#F3EFE6` 宣纸暖底 + `#161513` 凸版炭黑墨色 + 唯一克制点缀 **朱砂红 `#B5331F`**（< 3% 面积）与 **普鲁士灰蓝 `#1F3A52`**（科学图版）。
  - 深色 **Inkstone Nocturne（墨砚夜读）**：`#121110` 墨砚温黑 + `#EDE7DC` 羊皮纸浅字 + **陶土朱砂 `#E05A43`**。
- **结构语言**：以 **1px 连续发丝线（Hairline Rules）** 与 **0px–2px 锐利建筑棱角** 替代圆角阴影卡片与胶囊按钮堆砌。
- **字体排印**：衬线体 **`Cormorant Garamond` + `Noto Serif SC`** 承担标题、论文题名、罗马数字节次（`I`–`V`）；无衬线 `Inter` 承担说明正文；`JetBrains Mono` 承担索引编号、DOI、年份与引用数（启用 `tabular-nums`）。

---

## 2. Design Tokens 单一真值表（`src/styles/tokens.css`）

### 2.1 间距刻度（4px 基准，`--space-*`）
`--space-05: 2px` · `--space-1: 4px` · `--space-15: 6px` · `--space-2: 8px` · `--space-3: 12px` · `--space-4: 16px` · `--space-5: 20px` · `--space-6: 24px` · `--space-8: 32px` · `--space-10: 40px` · `--space-12: 48px` · `--space-16: 64px`

### 2.2 锐利圆角刻度（`--radius-*`）
`--radius-none: 0px` · `--radius-xs: 2px` · `--radius-sm: 2px` · `--radius-md: 2px` · `--radius-lg: 4px` · `--radius-xl: 4px` · `--radius-pill: 2px`

### 2.3 控件标准高度（`--control-*`）
`--control-sm: 32px` · `--control-md: 36px` · `--control-lg: 44px` · `--control-search: 62px`（移动端 52px）

### 2.4 响应式断点（Material Design 3）
全站 `@media` **仅允许** 使用：`max-width: 1023px`、`max-width: 839px`、`max-width: 599px`。

---

## 3. 强制验收流程
1. `npm run typecheck; npm run build` 零错误通过；
2. 渲染 **桌面端 `1440×900`（浅色 + 深色）** 与 **移动端 `390×844`** 页面截图；
3. 检查零横向溢出、移动端卡片文字零裁切、发丝线精确对齐、字体反差清晰优雅。
