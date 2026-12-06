# 13｜ADR-001：Material Design 3 作为唯一 UI 设计系统

- **状态：** Accepted
- **版本：** FDEhub 0.2.0
- **决策日期：** 2026-12-06

## 背景

FDEhub 需要一套成熟、一致、可直接用于 Web 项目开发的视觉与交互规范。产品方明确要求直接使用 Google Material Design 3，不建设独立的 FDEhub 组件库。

## 决策

1. 唯一设计规范为 <https://m3.material.io/>。
2. Web 组件直接使用 \`@material/web\` 官方组件。
3. 不采用 shadcn/ui、Radix UI、React Aria 或其他并列 UI 体系。
4. 不创建 FDEhub 组件库，不包装成自有组件 API。
5. 使用 M3 官方 System Tokens / Component Tokens 与 Material Symbols。
6. 页面结构使用语义化 HTML 和标准 CSS 布局能力；不将普通布局样式扩展为另一套组件系统。

## 技术实现约束

- 依赖版本写入 lockfile；禁止生产构建使用浮动 \`latest\`。
- 组件按需导入，示例以官方文档的具体模块路径为准。
- Next.js 中 Material Web 的自定义元素定义和事件处理放置在适当的客户端边界。
- 首版采用 SSR/SSG 输出公开内容；交互组件定义不能阻断 SEO 正文输出。
- UI 验收必须覆盖桌面/移动、Light/Dark、键盘操作、焦点、错误状态和加载状态。
- 官方组件缺失的能力先使用语义 HTML 和 M3 布局模式，未经批准不得引入第二套组件库。

## 已知限制与风险

Material Web 仓库 README / Roadmap 将项目标注为 maintenance mode，未规划常规新增组件和功能；官方 GitHub Releases 页面当前列出的版本为 v2.5.0（2026-07-14）。因此：

- 技术验证阶段需确认 MVP 所需组件在锁定版本中实际存在。
- 对 roadmap 中未实现的组件不得假设其存在，也不得直接使用未经发布的标签。
- 版本升级需要执行构建、主题、交互、浏览器和无障碍回归。
- 此风险应纳入依赖治理，但不改变 M3 作为唯一设计系统的决定。

## 验收标准

- [ ] 页面中无 shadcn/ui、Radix UI、React Aria 等第二套 UI 组件依赖。
- [ ] 所有标准交互控件直接使用可用的 Material Web 官方组件。
- [ ] 主题采用 M3 tokens，未创建另一套平行设计 token 命名体系。
- [ ] Light/Dark、响应式与键盘无障碍测试通过。
- [ ] 所有实际使用的 Material Web 组件均有版本和官方文档依据。
