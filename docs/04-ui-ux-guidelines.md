# 04｜UI/UX 设计规范（Material Design 3 × Cyberpunk 黑金城）

## 1. 规范决策

**MUST：FDEhub Web 产品以 Google Material Design 3（M3）作为唯一组件与交互系统；品牌视觉采用已确认的 Cyberpunk「黑金城」方向。**

- 官方设计规范：<https://m3.material.io/>
- Web 组件实现：\`@material/web\`，直接使用官方 Material Web Components。
- 不引入 shadcn/ui、Radix UI、React Aria 或其他平行 UI 组件体系。
- 不建设 FDEhub 自有组件库，不重新实现 M3 Button、Text Field、Checkbox、Dialog、Tabs 等已有组件。
- 不建设第二套组件系统或平行 Token 体系。品牌色、明暗主题和组件状态通过 M3 官方 System Tokens 与组件 Tokens 表达。
- 页面布局可使用语义化 HTML、CSS Grid/Flexbox 和 M3 规定的布局模式；这不构成自建组件库。

Material Design 3 是设计规范；\`@material/web\` 是 Web 平台的官方组件实现。实现时应优先遵循 M3 组件指南，并直接采用库中已经提供的组件。

## 2. 品牌主题与颜色

FDEhub 使用 M3 的角色化颜色系统表达已确认的 Cyberpunk「黑金城」品牌视觉，而不是把若干十六进制颜色散落在页面 CSS 中。品牌风格来自已确认的 FDEhub Logo 与原型，不使用 M3 默认紫色示例主题替代品牌设计。

- 以已确认的 FDEhub Logo 与原型品牌色为种子，通过 Material Theme Builder 生成 M3 Light / Dark 角色化主题。
- 使用 M3 颜色角色：\`primary\`、\`on-primary\`、\`primary-container\`、\`on-primary-container\`、\`secondary\`、\`tertiary\`、\`surface\`、\`surface-container\`、\`on-surface\`、\`outline\`、\`error\` 等。
- 同时提供 Light / Dark 两套主题，并按系统偏好切换；允许用户手动覆盖系统主题偏好。
- 颜色通过 \`--md-sys-color-*\` 等官方 CSS Custom Properties 落地。
- 状态不能只靠颜色表达，还应结合图标、标签或文本说明。
- 正式上线前检查主要文字、图标、控件和状态的 WCAG AA 对比度。

视觉验收必须与已确认的「黑金城」Logo 和页面原型保持一致：深色城市感、黑金品牌层次与克制的科技光效；日间主题需维持同一品牌识别，不得简单反色或退回默认紫色。不得擅自改变 Logo、品牌色关系、页面密度或已经确认的原型结构。具体颜色数值以已确认的品牌资产和设计 Token 文件为准，不在此重复发明色值。

## 3. Typography

直接采用 M3 Type Scale，不创建另一套字号命名体系：

- Display：用于极少数大型品牌展示文字。
- Headline：页面主标题和重要内容标题。
- Title：导航分区、卡片标题、内容区标题。
- Body：文章摘要、说明文字、正文。
- Label：按钮、标签、元信息和表单辅助信息。

中文字体使用系统中文字体栈；英文与数字使用清晰易读的无衬线字体。正文建议 16px 左右，长文行高应有利于连续阅读。代码和命令行使用等宽字体。字号与字重优先映射到 M3 \`--md-sys-typescale-*\` 角色。

## 4. Shape、Elevation 与 Motion

- Shape：使用 M3 Shape Scale / Shape Tokens，不创建 FDEhub 独立圆角体系。
- Elevation：遵循 M3 Elevation Level，优先通过表面层级表达信息，不滥用阴影。
- Motion：采用 M3 Motion 的时长、缓动和空间变化原则；减少无目的装饰动效。
- Focus / Hover / Pressed / Disabled：优先采用 Material Web 组件内置状态；不得用自定义状态样式覆盖官方交互语义。

如 \`@material/web\` 某项 Token 尚未实现，应遵照官方组件可配置 Token 范围，不得假设库已支持所有 M3 最新规范能力。

## 5. 组件使用规则

**MUST：优先直接使用 \`@material/web\` 提供的官方 Web Components。** 根据具体组件文档按需导入，例如：

\`\`\`ts
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/checkbox/checkbox.js';
import '@material/web/dialog/dialog.js';
import '@material/web/tabs/tabs.js';
\`\`\`

页面直接使用官方自定义元素，例如：

\`\`\`html
<md-filled-button>加入 FDEhub</md-filled-button>
<md-outlined-button>浏览资料</md-outlined-button>
<md-outlined-text-field label="搜索 FDE 资料"></md-outlined-text-field>
\`\`\`

使用原则：

1. 以当前安装版本的官方组件目录和 API 文档为准，不使用不存在或未发布的组件标签。
2. 对组件的颜色、形状、排版等调整，优先使用官方公开的 CSS Custom Properties / component tokens。
3. 图标采用 Material Symbols；不混用多套风格差异明显的图标库。
4. 对官方组件没有覆盖的内容结构，使用语义化 HTML 和普通 CSS 布局，不额外建立可复用的自定义控件库。
5. 页面中的导航、文章内容、案例资料和资源列表，应采用 M3 推荐的结构与层级；不得因为组件库未提供某个组件，就引入另一个设计体系。

## 6. 页面布局与自适应

遵循 M3 Adaptive Design：依据可用窗口宽度和内容需要选择 Compact、Medium、Expanded 等布局形态，不以设备名称作为唯一判断依据。

- Compact：单列内容，主导航收纳，筛选器转为可展开区域。
- Medium：可采用双列内容或侧边导航，保持主要任务清晰。
- Expanded：展示完整导航、内容列与可选的目录/筛选侧栏。
- 断点以实际内容布局测试确定，并集中管理，不在各页面随意定义互相冲突的断点。
- 内容最大宽度、文章阅读宽度和网格列数应服务阅读效率；避免把技术文章拉伸成过宽的文本列。

## 7. FDEhub 页面落地约束

- 全站 Header、导航、搜索、按钮、表单、筛选、对话框、提示和状态反馈统一按 M3 组件指南实现。
- 内容卡片、案例摘要、下载资源等信息块遵循 M3 Surface、Color、Shape 和 Type 规则；结构保持语义化，避免自创复杂卡片组件体系。
- 通过品牌背景、表面层次、边线与受控光效体现「黑金城」风格；不以装饰效果牺牲内容对比度、键盘焦点、加载性能或可读性。
- 文章详情需展示标题、摘要、分类、作者、发布时间、更新时间、正文目录、正文、代码块、图片说明、引用来源和相关内容。
- 咨询表单要有清楚的字段标签、帮助信息、错误反馈、提交中、成功和失败状态。
- 不使用侵入式弹窗强制订阅；不自动播放视频。

## 8. 无障碍

- 采用 Material Web 组件提供的无障碍语义与交互行为。
- 所有交互可通过键盘完成，焦点状态可见，焦点顺序合理。
- 表单标签、错误提示和说明文本应与对应字段关联。
- Dialog 等浮层须遵循焦点进入、焦点限制及关闭后焦点返回规则。
- 图片提供有意义的替代文本；装饰图片使用空 alt。
- 颜色对比达到 WCAG AA；页面缩放到 200% 时不丢失核心功能。

## 9. 设计与开发验收

- 设计稿标注引用 M3 的组件名称、Token 角色和交互状态。
- 开发 PR 应说明使用的官方 Material Web 组件，不接受私自替换为其他 UI 库。
- 对 M3 官方组件的替换、绕过或自定义实现必须先经产品负责人批准，并记录原因。
- 视觉验收覆盖 Light/Dark、Compact/Medium/Expanded、键盘导航、表单错误状态和核心页面。

## 10. 品牌文案

主标题：**把真实业务问题，交付成可运行的技术方案。**  
副标题：面向 FDE 工程师的知识、工程实践与专业咨询中心。  
英文主张：**From Business Problems to Production.**

---

## 官方参考

- Material Design 3：<https://m3.material.io/>
- Material Web Components：<https://github.com/material-components/material-web>
- Material Web Quick Start：<https://github.com/material-components/material-web/blob/main/docs/quick-start.md>
- Material Web Theming：<https://github.com/material-components/material-web/blob/main/docs/theming/README.md>
