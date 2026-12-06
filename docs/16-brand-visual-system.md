# 16｜FDEhub 品牌视觉识别与 Material 3 主题规范

**版本：** 0.3.0  
**品牌源文件：** 项目方提供的 FDEhub 横版 Logo  
**设计系统：** Google Material Design 3（唯一设计系统）  
**实现原则：** 直接使用 M3 官方规范与 `@material/web` 组件；不建设 FDEhub 自有组件库。

## 1. 品牌定位

FDEhub 是面向 Forward Deployed Engineer 的知识、工程实践、实战案例、工具资料与专业咨询中心。

**品牌主张：** From Business Problems to Production.  
**中文表达：** 把真实业务问题，交付成可运行的技术方案。  
**品牌关键词：** 工程化、前沿、务实、可靠、开放、连接。

FDEhub 的视觉需要同时传递“工程专业度”和“行动感”：黑色建立可信、稳定和技术气质；Logo 橙色建立识别与行动焦点；暖白色保证专业知识的长时间阅读。

## 2. Logo 分析与源色提取

对上传的 Logo 位图取样，获得以下品牌基础色（像素存在抗锯齿和轻微渐变，因此将主值标准化为品牌色）：

| 颜色 | 标准值 | 用途 |
|---|---|---|
| FDE Orange | `#F79515` | Logo 橙色底牌、主 CTA、重点标记 |
| Brand Black | `#000000` | Logo 黑底、hub 字标、深色表面 |
| Brand White | `#FEFEFE` | FDE 字标、深色背景上的文字 |
| Ink | `#171717` | 正文与深色文字 |
| Warm White | `#FFFAF4` | 页面基础阅读背景 |

**重要颜色校正：** Logo 橙色 `#F79515` 与黑色文字的对比度约 9.26:1，与白色文字的对比度约 2.27:1。因此，橙色按钮必须使用深色文字，不能使用白字。深色导航和页脚使用白色 Logo 版本。

## 3. Logo 资产与使用规则

仓库品牌资产：

- `prototype/assets/fdehub-logo-light.webp`：黑色 FDE 字标 + 橙色 hub 底牌，透明背景，适用于白色/浅色表面。
- 深色背景使用该 Logo 的单色反白处理（由 CSS 实现），作为反白展示方案；不将单色版误认为彩色主 Logo。
- `prototype/assets/fdehub-symbol.svg`：小尺寸品牌图形，用于 favicon 或头像位。

使用规范：

1. 保持完整横版字标比例，不压扁、不拉伸、不旋转。
2. Logo 四周至少留出字母“h”字高约 1/4 的安全空间。
3. 优先放置在纯黑、纯白或低干扰的 M3 Surface 上。
4. 不改变 hub 橙色，不给 Logo 添加渐变描边、投影、外发光或额外装饰。
5. 彩色浅色版 Logo 不得直接放在深色背景上；深色背景使用单色反白处理。
6. 小于 120px 宽时优先使用品牌图形，不强行压缩完整字标。
7. 不可把 FDE 与 hub 拆开重新排列，也不可改写字标字体。

## 4. 品牌色与 M3 Color Roles

颜色不以散落的 HEX 直接控制页面，而是映射到 Material 3 System Color Roles。Logo 橙色是品牌种子色；为了保持 Logo 识别度，首版将 `primary` 明确映射为品牌橙色，并配置深色 `on-primary`。

### Light Scheme

| M3 角色 | 值 | 说明 |
|---|---|---|
| primary | `#F79515` | 品牌橙 |
| on-primary | `#1B1208` | 橙色表面上的深色文字 |
| primary-container | `#FFE1BD` | 浅橙容器 |
| on-primary-container | `#281400` | 浅橙容器上的深色文字 |
| secondary | `#62584C` | 暖中性深灰棕 |
| on-secondary | `#FFFFFF` | 次色表面上的文字 |
| secondary-container | `#F1E2D0` | 暖中性容器 |
| on-secondary-container | `#241A0F` | 容器文字 |
| tertiary | `#42605A` | 辅助状态色，克制使用 |
| on-tertiary | `#FFFFFF` | 辅助色上的文字 |
| tertiary-container | `#CDE9E1` | 辅助容器 |
| on-tertiary-container | `#0D211C` | 辅助容器文字 |
| surface | `#FFFAF4` | 页面主背景 |
| surface-dim | `#E9DED2` | 暗化表面 |
| surface-bright | `#FFFAF4` | 明亮表面 |
| surface-container-lowest | `#FFFFFF` | 最浅表面 |
| surface-container-low | `#FFF4E8` | 低层容器 |
| surface-container | `#F8ECDE` | 标准容器 |
| surface-container-high | `#F0E2D2` | 高层容器 |
| surface-container-highest | `#E9D9C7` | 最高层容器 |
| on-surface | `#1D1B16` | 主文字 |
| on-surface-variant | `#50483F` | 次级文字 |
| outline | `#807568` | 轮廓 |
| outline-variant | `#D4C8BA` | 弱分隔线 |
| error | `#B3261E` | 错误 |
| on-error | `#FFFFFF` | 错误表面文字 |

### Dark Scheme

| M3 角色 | 值 |
|---|---|
| primary | `#FFB86B` |
| on-primary | `#2B1700` |
| primary-container | `#6E3D00` |
| on-primary-container | `#FFE0BE` |
| secondary | `#D4C2AC` |
| on-secondary | `#392F25` |
| secondary-container | `#514333` |
| on-secondary-container | `#F1E0CD` |
| tertiary | `#B2CEC5` |
| on-tertiary | `#1C3630` |
| tertiary-container | `#334D46` |
| on-tertiary-container | `#CEE9E0` |
| surface | `#17120D` |
| surface-dim | `#17120D` |
| surface-bright | `#40372F` |
| surface-container-lowest | `#110D08` |
| surface-container-low | `#201A14` |
| surface-container | `#241E17` |
| surface-container-high | `#2F2820` |
| surface-container-highest | `#3A3229` |
| on-surface | `#F1E6D8` |
| on-surface-variant | `#D5C7B8` |
| outline | `#9D8F80` |
| outline-variant | `#51483F` |
| error | `#FFB4AB` |
| on-error | `#690005` |

以上是 FDEhub 的品牌化 M3 主题映射，不代表 Google 发布的默认 Material 配色。最终可在 Material Theme Builder 中以 `#F79515` 为 source color 生成完整方案，并由设计负责人复核色彩角色与对比度。

## 5. 颜色使用比例

推荐页面视觉占比（按整体观感，而不是像素硬性统计）：

- 暖白 / Surface：65–75%，用于知识内容、列表、文章背景。
- 黑色 / Ink：15–25%，用于 Header、Footer、重点文字和品牌锚点。
- 品牌橙：5–10%，用于 CTA、选中状态、标签强调、关键数字。
- 辅助色：低于 5%，用于状态区分和信息辅助。

禁止大面积使用高饱和橙色作为长文背景；避免同一页面同时出现多种高饱和强调色。

## 6. Typography

优先采用 M3 Type Scale：

- Display：仅用于首页品牌 Hero。
- Headline：页面 H1、重要章节标题。
- Title：卡片、导航分区和文章小节。
- Body：说明、列表、长文正文。
- Label：按钮、筛选、辅助信息和元数据。

字体建议：英文与数字采用 Roboto；中文采用 Noto Sans SC 或系统中文无衬线字体；代码采用系统等宽字体。避免过多字重，正文以 400–500 为主，标题以 600–700 为主。

## 7. Shape、Elevation 与 Motion

- Shape 直接遵循 M3 Shape Scale；按钮采用 M3 组件自身形状。
- Surface 层级优先于浓重阴影；卡片和内容块用 M3 Surface Container 与 Outline Variant 表达分组。
- Motion 采用 M3 动效原则；交互动画快速、克制，并尊重 `prefers-reduced-motion`。
- 页面布局采用 M3 Adaptive Layout 原则，断点按内容密度确定。

## 8. M3 官方组件使用

使用已存在的 `@material/web` 组件，例如：

- `md-filled-button`
- `md-outlined-button`
- `md-text-button`
- `md-icon-button`
- `md-outlined-text-field`
- `md-checkbox`
- `md-radio`
- `md-filter-chip`
- `md-assist-chip`
- `md-dialog`（如页面确实需要）

**不建立 FDEhub 组件库，不引入第二套 UI 组件体系。**

Material Web 当前处于 maintenance mode，官方 Roadmap 明确指出 Card、Search、Navigation Drawer/Bar、Banner、Snackbar、Data Table 等仍在“未构建组件”列表中。因此：

- 不写不存在的 `<md-card>`、`<md-search>`、`<md-navigation-drawer>` 等元素。
- 内容卡片使用语义化 `article` / `section` 加 M3 Surface Tokens 与官方 Card Guidelines 呈现；这只是页面结构与样式，不封装为自有可复用控件。
- 搜索采用官方 Text Field + 按钮；导航采用语义化 `nav` + M3 Layout。
- 对话反馈若无官方组件，使用语义化状态区域，不新造 Snackbar 控件。

## 9. Layout 与页面系统

### 全局壳层

- 顶部：黑色品牌 Header，使用白色 FDE Logo、浅色导航和橙色 CTA。
- 主体：暖白 Surface，内容区域宽度适中，文章阅读列更窄。
- Footer：黑色背景、白色 Logo、低对比辅助链接和版权信息。
- 移动端：导航折叠，保持搜索、咨询等高意图入口可达。

### 页面类型

- 首页：品牌 Hero + 搜索 + 知识入口 + 精选内容 + 工程生命周期 + 咨询 CTA。
- 列表页：标题、简介、搜索/筛选、内容列表、分页和空状态。
- 详情页：标题元数据、正文、TOC、来源、相关内容和反馈。
- 资源详情：版本、许可证、来源、风险、下载/外链。
- 咨询页：服务说明、流程、字段、隐私声明、成功/失败状态。
- 品牌规范页：Logo、色板、字体、M3 组件样例、主题对照。

## 10. 页面文案风格

- 标题直接说明问题或收益。
- 技术文章说明适用环境、版本、前置条件和验证方式。
- 案例必须标记真实、脱敏、模拟或参考分析，不得伪装客户交付。
- CTA 使用行动动词：浏览知识、查看实践、获取模板、提交咨询、参与贡献。
- 不使用未经证实的“行业第一”“保证上线”“保证就业”等营销承诺。

## 11. 无障碍和质量

- 文本与背景达到 WCAG AA 对比度；橙色按钮使用深色文字。
- 交互元素拥有可访问名称，键盘导航、焦点、状态和表单错误清晰。
- 200% 缩放下核心功能可用。
- Light/Dark、窄屏、宽屏、hover/focus/disabled/error 状态均需视觉回归。

## 12. 官方参考

- Material Design 3：<https://m3.material.io/>
- Material Web：<https://github.com/material-components/material-web>
- Material Web Roadmap：<https://github.com/material-components/material-web/blob/main/docs/roadmap.md>
- Material Web Quick Start：<https://github.com/material-components/material-web/blob/main/docs/quick-start.md>
- Material Web Theming：<https://github.com/material-components/material-web/blob/main/docs/theming/README.md>
