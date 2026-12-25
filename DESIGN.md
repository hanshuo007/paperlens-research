# PaperLens Design System (`DESIGN.md`)

> 权威前端设计规范 · **Minimalist White & Apple Liquid Glass（极简纯白与液态玻璃光学系统）**。
> 以纯净大面积留白 `#FFFFFF` 为主导，借由 **Apple iOS 26 / visionOS 液态玻璃材质**（`backdrop-filter: blur(26px) saturate(185%)`、双层镜面内高光边与冰蓝微折射光斑）塑造克制、清透的高级质感；严格遵循 4px 间距刻度与 Material Design 3 响应式断点。

---

## 1. 视觉美学定位

- **默认主题（Light — Pure White & Liquid Glass）**：
  - 主导纯白底 `#FFFFFF` + 轻霜辅助 `#F5F7FA` + 曜石黑主字 `#0A0D14`
  - 唯一纯净主色：**Apple Sapphire `#0071E3`**
  - 液态玻璃光学材质：`--liquid-bg` / `--liquid-bg-strong` + `--liquid-blur: blur(26px) saturate(185%)` + 镜面高光内描边 `--liquid-shadow`
  - 冰蓝晶滴星图年份渐变：`#DCE7F5` → `#ADC9EC` → `#69A2E4` → `#2276D6` → `#004EA8`
- **深色主题（Dark — Smoked Liquid Glass）**：
  - 冷静深海夜幕 `#090C12` + 烟熏玻璃卡片 + 天蓝 `#38A1FF`
- **字体排印**：`Newsreader` 展示衬线（配冰蓝斜体副句）+ `Inter` / `Noto Sans SC` 界面正文 + `JetBrains Mono`（`tabular-nums`）。

---

## 2. Design Tokens 与断点纪律
- 间距刻度：`--space-05: 2px` .. `--space-16: 64px`（4px 基准）
- 圆角刻度：`--radius-xs: 4px` · `--radius-sm: 6px` · `--radius-md: 10px` · `--radius-lg: 14px` · `--radius-xl: 18px` · `--radius-pill: 9999px`
- 唯一允许的 `@media` 断点：`max-width: 1023px`、`max-width: 839px`、`max-width: 599px`。

---

## 3. 验收标准
1. `npm run typecheck; npm run build` 零错误通过；
2. 直接在线上域名 `https://paper.dadaohuifu.cn/` 完成桌面端 `1440×900`（默认纯白液态玻璃 + 深色烟熏玻璃）与移动端 `390×844` 截图验收。
