# 15｜Material 3 HTML 原型实现说明

## 1. 原型目标

为 FDEhub 的 MVP 提供可浏览、可点击的静态网页原型，验证信息架构、主要页面布局、内容密度和基础交互。原型直接加载官方 \`@material/web\`，不创建 FDEhub 自有 UI 组件库。

## 2. 页面清单

| 文件 | 页面 | 核心内容 |
|---|---|---|
| \`prototype/index.html\` | 首页 | 品牌介绍、全站搜索、知识入口、精选内容、工程实践、咨询入口 |
| \`prototype/knowledge.html\` | 知识中心 | 分类筛选、搜索、文章目录、学习专题 |
| \`prototype/playbooks.html\` | 工程实践 | 交付生命周期、技术 Playbooks、步骤和检查清单 |
| \`prototype/cases.html\` | 实战案例 | 案例卡片、技术标签、授权/模拟状态 |
| \`prototype/resources.html\` | 工具资料 | 模板、工具、开源项目和资源目录 |
| \`prototype/consulting.html\` | 专家咨询 | 咨询类型、服务流程、咨询意向表单 |

## 3. Material Web 组件映射

原型使用官方已发布组件，按页面需要加载：

- \`md-filled-button\`：主操作。
- \`md-outlined-button\`：次级操作。
- \`md-text-button\`：低强调操作、导航操作。
- \`md-icon-button\`：主题切换等图标操作，必须有 \`aria-label\`。
- \`md-outlined-text-field\`：搜索与表单字段。
- \`md-chip-set\` + \`md-filter-chip\`：内容筛选。
- \`md-assist-chip\`：上下文快捷入口。
- \`md-dialog\`：必要的确认/信息弹窗。
- \`md-divider\`：分组分隔。

Material Web 不提供某些产品层容器模式（例如通用内容卡片）时，页面采用语义化 \`<article>\` / \`<section>\`，使用 M3 Surface、Outline、Shape 与 Elevation Tokens 排版；这不是自建 UI 组件库。

## 4. 原型交互

- 所有顶级导航在六个 HTML 页面之间跳转。
- 搜索根据当前页面的演示内容进行本地关键词过滤或给出原型状态提示。
- 知识、案例与资料页的 Filter Chips 进行前端筛选。
- 主题按钮切换 Light / Dark M3 颜色角色。
- 咨询表单进行前端必填与邮箱格式校验，并展示演示确认；不向服务器发送数据。
- 移动端导航折叠，布局按内容宽度调整。

## 5. 视觉与无障碍

- 颜色、排版、形状采用 M3 System Tokens 与 Material Web 组件默认行为。
- 交互控件使用官方组件；所有 Icon Button 提供可访问名称。
- 正文采用语义 HTML，确保搜索引擎可直接读取内容。
- 页面支持键盘访问和移动端窄屏；动效尊重 \`prefers-reduced-motion\`。
- 原型使用 Material Web 官方 CDN import map，以便零构建预览；正式开发切换为锁定 npm 依赖并按需导入。

## 6. 本地运行

\`\`\`bash
python3 -m http.server 4173 --directory prototype
\`\`\`

访问 <http://localhost:4173>。浏览器需要联网加载 \`esm.run\`、Google Fonts。

## 7. 非生产边界

本原型没有数据库、真实 CMS、身份认证、真实搜索 API、邮件服务或咨询工单后端。它只用于讨论与视觉/交互验收，不得视为已经上线的业务功能。


品牌主色与 Logo 规则见 [16｜品牌视觉系统](16-brand-visual-system.md)。