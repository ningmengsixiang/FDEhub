# 06｜技术架构与技术栈（Material 3 直用方案）

## 1. 架构目标

以低运维成本交付内容门户，同时保证 SEO、内容治理、安全和后续演进能力。首版采用模块化单体，不提前拆分微服务。前端统一 TypeScript；UI 直接使用 Material Design 3 / Material Web Components，不建设 FDEhub 自有 UI 组件库。

## 2. 技术栈基线

| 层 | 技术 | 首版用途 / 约束 |
|---|---|---|
| Web 框架 | Next.js App Router | 页面路由、服务端渲染、静态生成、SEO |
| 前端框架 | React | 页面组织与交互；与 Web Components 集成 |
| 开发语言 | TypeScript | 前后端统一类型 |
| 设计系统 | Google Material Design 3 | 唯一 UI/UX 设计规范 |
| Web UI 组件 | \`@material/web\`（锁定经过验证的版本，当前基线评估 v2.5.0） | 直接使用 Material Web 官方组件，不自建组件库 |
| 主题 | M3 System Tokens / Component Tokens | Light/Dark、颜色、排版、形状及组件主题 |
| 图标 | Material Symbols | 统一图标体系 |
| 页面布局 | 原生 HTML + CSS Grid/Flexbox | 语义化页面结构与自适应布局；不引入另一套 UI 组件体系 |
| CMS | Payload CMS | 文章、专题、案例、资源、咨询线索与管理端 |
| 数据库 | PostgreSQL | 核心业务数据 |
| CMS 数据适配 | Payload PostgreSQL Adapter | 由 Payload 管理其数据模型与迁移；避免另建 ORM 直接改写 CMS 内部表 |
| 内容编辑器 | Payload Lexical Rich Text | 内容作者和编辑人员使用 |
| 文件存储 | S3 兼容对象存储 | 图片、PDF、资源下载；启用访问控制与文件校验 |
| 表单 | React Hook Form + Zod（仅用于业务表单状态与验证） | 咨询申请、订阅；表单控件仍使用 M3 组件 |
| 搜索 | PostgreSQL Full Text Search | MVP 站内检索；后续按规模评估独立搜索服务 |
| 身份认证 | Payload Auth + RBAC | 管理端认证、角色权限；按需启用 MFA |
| 邮件 | 事务邮件服务 / SMTP | 订阅确认、咨询通知、退订 |
| 测试 | Vitest + Playwright | 单元、集成和端到端测试 |
| 代码管理 | GitHub + GitHub Actions | 代码审查、CI、自动发布 |
| 部署 | Docker + 托管 Web / 容器平台 | local / staging / production 环境隔离 |
| 监控 | Sentry + OpenTelemetry | 前端错误、服务端异常、链路与性能监控 |

版本策略：除已明确的设计系统与材料组件包外，其他框架和依赖在项目初始化时选用当时受支持的稳定版本并写入 lockfile；升级必须通过 CI、视觉回归和浏览器测试。

## 3. Material 3 实现策略（强制）

1. Material Design 3 是唯一设计标准；\`@material/web\` 是 Web 端官方组件实现。
2. 直接使用 \`@material/web\` 的官方 Web Components，不使用 shadcn/ui、Radix UI、React Aria 或其他并列 UI 体系。
3. 不建设 FDEhub 自定义组件库，不对官方组件进行二次封装以形成另一套 API。
4. 颜色、排版、Shape、Elevation 和组件样式通过 M3 官方 Tokens / Component Tokens 配置。
5. 通过按需导入具体组件模块控制客户端包体，不在服务端入口无条件导入所有组件。
6. Next.js 中涉及自定义元素注册和事件交互的代码放在合适的 Client Component 边界；公开内容页仍优先使用 SSR/SSG，以保留 SEO 能力。
7. 只使用当前安装版本实际存在的组件与 API。组件缺失时先采用语义化 HTML + M3 布局原则，不自动引入其他 UI 库或新造可复用控件。

### Material Web 版本与维护风险

Material Web 官方仓库将 \`@material/web\` 标注为 maintenance mode，当前没有新增组件或新功能的常规开发计划；官方 Releases 页面目前列出的最新版本为 v2.5.0（2026-07-14）。因此本项目可以按用户决定直接采用 Material 3 / \`@material/web\`，但必须：

- 锁定经过项目验证的精确版本，不使用 \`latest\` 浮动版本。
- 在技术验证阶段逐项核对所需组件是否真实存在、是否满足 SSR/浏览器要求。
- 将官方库未覆盖的组件能力列为明确限制，不把未发布能力写入需求承诺。
- 升级前执行组件交互、主题、无障碍和视觉回归。

此风险不改变“直接使用 M3、不自建组件库”的产品决策，只影响组件范围和依赖升级策略。

## 4. 逻辑架构

\`\`\`text
Browser / Search Crawlers
        |
CDN + WAF + HTTPS
        |
Next.js App Router
  | Public Pages (SSR / SSG)
  | Material 3 Web Components (@material/web)
  | Admin (Payload CMS)
        |
Application Services / Validation / Rate Limit
        |
Payload CMS + Payload PostgreSQL Adapter
        |
PostgreSQL ---- S3 Object Storage ---- Email Provider
        |
Logs / Metrics / Error Tracking / Analytics
\`\`\`

## 5. 模块边界

- **Content Module：** 文章、分类、标签、作者、发布状态、修订。
- **Playbook Module：** 结构化步骤、前置条件、验证、风险和版本。
- **Case Module：** 行业、场景、技术栈、案例类型、授权和脱敏状态。
- **Resource Module：** 资源元数据、许可证、链接、文件和维护状态。
- **Inquiry Module：** 咨询线索、状态、负责人、内部备注、通知。
- **Subscription Module：** 邮箱、确认令牌哈希、订阅状态、退订记录。
- **Admin Module：** Payload 认证、RBAC、操作审计、系统配置。
- **Search Module：** 内容索引、筛选、排序、搜索日志聚合。

模块间通过服务层接口协作，不直接跨模块写表。所有输入在服务端验证。

## 6. 渲染与缓存策略

- 首页、分类页、公开文章详情优先静态生成或按需再验证。
- 咨询结果、管理后台、用户私有数据使用动态渲染并禁止公共缓存。
- 发布、更新、归档时触发相关页面缓存再验证。
- CDN 缓存公开图片和静态资产；不要缓存含个人信息的响应。
- Material Web 组件初始化不得阻断主要内容的服务端输出；检查首屏布局偏移与组件定义前后的可读性。

## 7. 环境

- \`local\`：本地开发，使用非生产数据。
- \`test\`：自动化测试。
- \`staging\`：预发布，验证迁移、邮件和上传流程。
- \`production\`：正式环境，限制访问管理端和数据库。

配置通过环境变量注入；提供 \`.env.example\`，不得提交真实凭证。

## 8. 可观测性

- 结构化日志：request_id、route、status、duration、actor_id（如适用）。
- 错误追踪：前端异常、API 5xx、任务失败。
- 监控：响应时间、错误率、数据库连接、存储使用、邮件发送失败。
- 告警：管理端认证异常、持续 5xx、备份失败、资源存储异常。
- 日志过滤敏感字段；表单正文默认不进入普通应用日志。

## 9. 安全控制

HTTPS、HSTS、CSP、CSRF 防护、服务端输入校验、参数化 SQL、上传隔离、MIME 检查、速率限制、管理端 MFA、RBAC、审计日志、依赖漏洞扫描、密钥轮换、备份加密。具体控制按部署环境进行安全评审。

## 10. CI/CD

Pull Request → lint/typecheck/unit tests → build → dependency/security checks → preview → approval → migration dry-run → production deploy → smoke tests → cache revalidation。生产数据库迁移必须可审查，并准备回滚或前向修复方案。

## 11. 扩展原则

优先通过模块化、事件和稳定 API 扩展；达到明确的吞吐、团队自治或隔离要求后，再拆出搜索、通知、社区或用户服务。不要为“未来可能”提前引入复杂微服务。

## 12. 官方技术参考

- Material Design 3：<https://m3.material.io/>
- Material Web Components：<https://github.com/material-components/material-web>
- Material Web Quick Start：<https://github.com/material-components/material-web/blob/main/docs/quick-start.md>
- Material Web Theming：<https://github.com/material-components/material-web/blob/main/docs/theming/README.md>
- Material Web Roadmap：<https://github.com/material-components/material-web/blob/main/docs/roadmap.md>
