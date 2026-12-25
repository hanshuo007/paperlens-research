# PaperLens Design System (`DESIGN.md`)

> 权威前端设计规范 · **Precision Editorial Studio（Apple × Linear × Perplexity × Connected Papers）**。
> 融合 **Apple HIG**（细腻光学层次与留白）、**Microsoft Fluent 2 / IBM Carbon**（4px 间距刻度）、**Material Design 3**（标准响应式断点）与 **Atlassian**（全站 Token 强制纪律），兼顾 *Connected Papers* 三栏图谱工作台的高效实用与 *Stripe Press / Newsreader* 的雕塑感排印精致度。

---

## 1. 视觉美学定位

- **色彩材质**：
  - 浅色：瓷白画布 `#FCFCFD` + 轻灰次级表面 `#F6F7F9` + 纯白浮层 `#FFFFFF` + 曜石深黑字色 `#0F172A` + 典雅深宝蓝主色 `#0F4C81` + 中心论文柔紫底色 `#F6F1F8` / `#6D3B7D`。
  - 图谱年份渐变色标（Pearl-to-Midnight Teal-Sapphire）：`#DBE6EA` → `#A7C5CF` → `#6292A4` → `#2A5F78` → `#10374D`。
  - 深色：深海曜石 `#0B1120` + 面板 `#111827` + 亮天蓝 `#38BDF8` + 暗石板至冰青图谱色标（`#293548` → `#7EE8FA`）。
- **字体排印**：
  - 展示标题：`Newsreader`（光学尺寸可变衬线，搭配斜体副句）
  - 正文与界面：`Inter` + `Noto Sans SC`
  - 元数据、年份、快捷键与引用数：`JetBrains Mono`（`tabular-nums`）
- **背景与层次**：极微弱建筑点阵网格 + 多层柔和弥散阴影 + 内高光按键边缘，避免粗糙扁平色块与刺眼荧光渐变。

---

## 2. Design Tokens 单一真值表（`src/styles/tokens.css`）

### 2.1 间距刻度（4px 基准，`--space-*`）
`--space-05: 2px` · `--space-1: 4px` · `--space-15: 6px` · `--space-2: 8px` · `--space-3: 12px` · `--space-4: 16px` · `--space-5: 20px` · `--space-6: 24px` · `--space-8: 32px` · `--space-10: 40px` · `--space-12: 48px` · `--space-16: 64px`

### 2.2 圆角刻度（`--radius-*`）
`--radius-none: 0px` · `--radius-xs: 4px` · `--radius-sm: 6px` · `--radius-md: 10px` · `--radius-lg: 14px` · `--radius-xl: 18px` · `--radius-pill: 9999px`

### 2.3 响应式断点（Material Design 3）
全站 `@media` **仅允许** 使用：`max-width: 1023px`、`max-width: 839px`、`max-width: 599px`。

---

## 3. 强制验收流程
1. `npm run typecheck; npm run build` 零错误通过；
2. 渲染 **桌面端 `1440×900`（浅色 + 深色）** 与 **移动端 `390×844`** 页面截图；
3. 检查零控制台错误、零横向溢出、星图曲线与节点清晰优雅。
