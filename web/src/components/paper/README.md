# Paper（纸感）设计规范

控制台与公开站点的默认视觉语言。本文是重构时的统一依据：新页面、改页面都按这里来。

## 1. 基调

- **纸与墨**：米白纸张底（`bg-background`），墨色文字（`text-foreground`），陶土色（`primary`）作为唯一强调色，克制使用。
- **编辑式排版**：标题用衬线体（`font-heading`，由 `--font-display` 驱动），正文与表格保持无衬线以保证密集信息可读。
- **用细线分隔，少用卡片**：一个故事性的区块（图表、排行、列表）用 `<PaperSection>`：衬线小标题加下方细线。自成一体的小部件（表单、弹窗内容、独立设置组）才用 `<Card>`。
- **语义色只用 token**：`success`（橄榄）/ `warning`（赭黄）/ `destructive`（酒红）/ `info`（墨蓝）/ `chart-1…5`。**禁止** Tailwind 调色板颜色（`bg-blue-500`、`text-emerald-600`…）、`dark:` 颜色覆盖以及十六进制颜色；深色模式由 token 自动处理。

## 2. 组件

| 组件 | 用途 |
| --- | --- |
| `SectionPageLayout`（`@/components/layout`） | 页面骨架：日期栏 + 衬线标题 + 强调线 + 可选 `.Description` + 右侧 `.Actions` |
| `PaperSection`（`@/components/paper`） | 页内区块：`eyebrow` / `title` / `description` / `actions` |
| `Ledger` + `LedgerItem` | 关键数字：顶部墨线、竖线分隔、衬线数字，替代一排 KPI 卡片 |
| `PaperSparkline` | 迷你走势线，挂载时“描线”出现 |
| `PaperList` + `PaperListItem` | 细线分隔的行列表；传 `render={<Link …/>}` 变为可点击行（悬停纸色底 + 箭头前滑） |
| `Card`（`@/components/ui/card`） | 纸面卡片，自带纸面阴影与悬停上浮；不需要上浮时加 `data-card-hover='false'` |

## 3. 图标

- 统一使用 **Phosphor**（`@phosphor-icons/react`），全局默认 `duotone`（双色）。
- 箭头、勾叉、加减、省略号、旋转加载等“字形”图标从 `@/components/glyph-icons` 引入（已固定为 `bold`，避免双色把三角形填实）。
- 厂商 Logo 继续用 `@lobehub/icons`。

## 4. 动效

- 所有按钮已由 `Button` 与全局 `<InkRipple />` 统一处理：悬停上浮、按下回弹、点击墨滴、图标微动，**不要**在调用处重复加按钮动画。
- 页面级入场可给容器加 `paper-stagger`（子元素依次浮现）；强调线用 `paper-title-rule`。
- 一切动画都必须在 `prefers-reduced-motion: reduce` 下关闭（`motion-reduce:` 或放进 `@media (prefers-reduced-motion: no-preference)`）。

## 5. 排版尺度

- 页面标题：`SectionPageLayout` 已处理，不要在页面内再放一个 h1/h2 大标题。
- 区块标题：`font-heading text-lg font-bold`（`PaperSection` 已处理）。
- 小标签 / 眉题：`text-[11px] tracking-[0.22em] uppercase text-primary`。
- 数字：`font-heading tabular-nums`；金额、额度继续用 `@/lib/currency` 与 `@/lib/format` 的格式化函数。
