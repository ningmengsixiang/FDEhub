# 04｜UI/UX 规范：Material Design 3 + FDEhub 品牌主题

## 1. 唯一设计系统

FDEhub 直接采用 Google Material Design 3（M3）作为唯一设计规范，Web 端在组件已实现的范围内直接使用官方 `@material/web`。

- 不自建 FDEhub UI 组件库。
- 不并用 shadcn/ui、Radix UI、React Aria 或其他 UI 组件体系。
- 使用 M3 System Tokens / Component Tokens 和 Material Symbols。
- 组件库没有提供的交互组件，不得伪造 `md-*` 标签；使用语义化 HTML 和 M3 布局规范解决，不建设平行组件库。

Material Web 目前处于 maintenance mode，官方 Roadmap 将 Card、Search、Navigation Drawer/Bar、Snackbar、Banner、Data Table 等列为尚未构建的组件。因此，搜索使用 M3 Text Field + Button；导航使用语义化 `nav`；内容卡片使用 `article` / `section` 结合 M3 Surface、Shape、Outline Tokens，不引入自建可复用控件库。

## 2. FDEhub 品牌视觉

品牌源文件为项目方提供的 FDEhub Logo。视觉原则：**黑为骨架、橙为强调、暖白为阅读底色**。

- 品牌橙：`#F79515`
- 品牌黑：`#000000`
- 品牌白：`#FEFEFE`
- 页面暖白：`#FFFAF4`
- 正文墨色：`#1D1B16`

品牌橙用于主 CTA、选中态和关键标记；黑色用于品牌识别、标题、代码和深色区域；暖白用于长文阅读。避免大面积高饱和橙背景。

## 3. M3 Color Roles

品牌色映射为 M3 角色，完整 Light / Dark 色值见 [品牌视觉规范](16-brand-visual-system.md)。

### Light
- `primary #F79515` / `on-primary #1B1208`
- `primary-container #FFE1BD` / `on-primary-container #281400`
- `secondary #62584C` / `on-secondary #FFFFFF`
- `secondary-container #F1E2D0`
- `tertiary #42605A`
- `surface #FFFAF4`
- `surface-container-low #FFF4E8`
- `surface-container #F8ECDE`
- `on-surface #1D1B16`
- `on-surface-variant #50483F`
- `outline #807568`

### Dark
- `primary #FFB86B` / `on-primary #2B1700`
- `primary-container #6E3D00` / `on-primary-container #FFE0BE`
- `secondary #D4C2AC`
- `tertiary #B2CEC5`
- `surface #17120D`
- `surface-container #241E17`
- `on-surface #F1E6D8`
- `on-surface-variant #D5C7B8`

**对比度要求：** #F79515 与白色文字对比度约 2.27:1，与近黑文字约 9.26:1。因此，橙色主按钮必须使用深色文字；不允许白字橙底作为常规按钮。

## 4. Logo 规范

- 浅色背景使用黑色 FDE 字标 + 橙色 hub 底牌的彩色 Logo。
- 深色背景使用白色单色反白版本；当前 HTML 原型通过 CSS 反白处理预览，不改变源 Logo 位图。
- Logo 保持横版原始比例，不拉伸、不裁切、不加描边或阴影。
- 完整字标优先用于 Header、Footer 和品牌介绍页；小尺寸场景使用 favicon / 品牌图形。
- Logo 安全留白至少为字母 h 字高的 1/4。
- 不改变橙色色值，不拆分或重排 FDE 与 hub。

## 5. Typography

直接遵循 M3 Type Scale：Display、Headline、Title、Body、Label。英文/数字使用 Roboto；中文使用 Noto Sans SC 或系统中文无衬线字体；代码使用等宽字体。正文建议 16px 左右并保证充分行高。不要为每个页面另建一套字号系统。

## 6. Shape / Elevation / Motion

- Shape 使用 M3 Shape Scale。
- Elevation 采用 M3 Elevation Levels；优先使用 Surface 层级而非重阴影。
- Motion 遵循 M3 动效原则，克制、快速，并支持 `prefers-reduced-motion`。
- Hover、Focus、Pressed、Disabled 等状态优先使用官方 M3 组件内置行为。

## 7. 官方组件使用

常用官方组件（以锁定版本实际存在为准）：

- `md-filled-button` / `md-outlined-button` / `md-text-button`
- `md-icon-button`
- `md-outlined-text-field`
- `md-checkbox` / `md-radio`
- `md-chip-set` / `md-filter-chip` / `md-assist-chip`
- `md-dialog`（仅在确有需求时）

不使用未实现组件名，不创建自定义 `md-*` 标签。组件不足时采用语义化 HTML 和 M3 Tokens / 布局原则。

## 8. 页面体验要求

- Header：品牌 Logo、七个一级入口、主题切换、咨询 CTA；移动端收纳导航。
- 首页：品牌定位、全站搜索、核心内容入口、精选知识、工程生命周期、案例、资源和咨询 CTA。
- 列表：分类/标签筛选、搜索、分页、空状态与清除筛选。
- 详情：面包屑、标题元信息、目录、正文、代码、来源和相关内容。
- 资源：来源、版本、许可证、维护状态、安全说明和下载/外链。
- 咨询：字段标签、帮助说明、校验、提交中、成功/失败、隐私告知。
- 社区：投稿说明、活动入口、贡献原则和联系方式。
- 品牌规范页：Logo、色板、M3 色彩角色、字体和官方组件示例。

## 9. 响应式布局

按 M3 Adaptive Design 原则，以实际可用窗口和内容需要决定布局：

- Compact：单列、移动端导航折叠、筛选转为可展开入口。
- Medium：适当双列、保留主要操作。
- Expanded：完整主导航、内容列表与可选侧栏目录。
- 文章正文保持适合阅读的最大宽度；宽屏不应无限拉伸正文。

## 10. Accessibility

- 核心操作支持键盘完成，焦点清晰可见。
- 图片提供准确 alt；装饰图使用空 alt。
- 表单字段有标签、说明、错误关联和状态反馈。
- 文本与背景对比度达到 WCAG AA；状态不只依靠颜色区分。
- 200% 缩放下核心功能不丢失。

## 11. 官方参考

- <https://m3.material.io/>
- <https://github.com/material-components/material-web>
- <https://github.com/material-components/material-web/blob/main/docs/roadmap.md>
- <https://github.com/material-components/material-web/blob/main/docs/quick-start.md>
- <https://github.com/material-components/material-web/blob/main/docs/theming/README.md>
