# PaperLens Design System (`DESIGN.md`)

> 权威前端设计规范 · **Connected Papers × Distill Visual Research System（可视化图谱工作台与现代学术精读系统）**。
> 融合 **Apple HIG**（内容至上、清晰留白、触控底线）、**Microsoft Fluent 2 / IBM Carbon**（4px 间距刻度）、**Material Design 3**（标准响应式断点）与 **Atlassian**（全站 Token 强制纪律），直接对标 *Connected Papers* 的三栏图谱工作台与 *Distill.pub* 的清爽现代排印。

---

## 1. 视觉美学定位

- **标杆参考**：*Connected Papers*（纯白极简搜索首页、全视口三栏力导向关系星图工作台、年份渐变色标）、*Distill.pub*（清爽无边框长文精读与交互原理图版）。
- **材质与色彩**：
  - 浅色（默认）：纯白画布 `#FFFFFF` + 轻灰次级表面 `#F8FAFC` + 深炭字色 `#111827` + 唯一主品牌色 **深海蓝 `#004C7A`** + 中心论文柔紫底色 **`#F4EEF6` / `#6B3A78`**。
  - 图谱年份渐变色标（Connected Papers Sage-to-Deep-Teal）：`#DCE4E3`（早期）→ `#B4C9C9` → `#7DA2A3` → `#46787A` → `#174A4D`（最新）。
  - 深色（`:root[data-theme='dark']`）：深海石板 `#0F172A` + 面板 `#162033` + 亮天蓝 `#38BDF8` + 暗青至浅青图谱色标（`#334155` → `#5EEAD4`）。
- **字体排印**：全站统一现代学术无衬线 **`Inter` + `Noto Sans SC`**；代码、DOI、引用量、年份使用 **`JetBrains Mono`** 并启用 `tabular-nums`。

---

## 2. Design Tokens 单一真值表（`src/styles/tokens.css`）

### 2.1 间距刻度（4px 基准，`--space-*`）
`--space-05: 2px` · `--space-1: 4px` · `--space-15: 6px` · `--space-2: 8px` · `--space-3: 12px` · `--space-4: 16px` · `--space-5: 20px` · `--space-6: 24px` · `--space-8: 32px` · `--space-10: 40px` · `--space-12: 48px` · `--space-16: 64px`

### 2.2 圆角刻度（`--radius-*`）
`--radius-none: 0px` · `--radius-xs: 4px` · `--radius-sm: 6px` · `--radius-md: 8px` · `--radius-lg: 12px` · `--radius-xl: 16px` · `--radius-pill: 9999px`

### 2.3 控件与布局标准尺寸
`--control-sm: 32px` · `--control-md: 36px` · `--control-lg: 44px` · `--control-search: 50px` · `--nav-h: 56px` · `--subbar-h: 44px` · `--max-w: 1160px`

### 2.4 响应式断点（Material Design 3）
全站 `@media` **仅允许** 使用：`max-width: 1023px`、`max-width: 839px`、`max-width: 599px`。

---

## 3. 强制验收流程
1. `npm run typecheck; npm run build` 零错误通过；
2. 渲染 **桌面端 `1440×900`（浅色 + 深色）** 与 **移动端 `390×844`** 页面截图（覆盖首页、检索列表、三栏星图工作台、深度精读页与实时 Crossref 文献）；
3. 检查零控制台错误、零横向溢出、星图节点无重叠、文字清晰对比达标。
