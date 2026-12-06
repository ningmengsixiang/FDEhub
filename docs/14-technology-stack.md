# 14｜FDEhub 首版技术栈清单

- **版本：** 0.2.0 基线
- **状态：** 建议采用；非 M3 品牌与范围事项需在技术初始化时确认
- **核心原则：** 全栈 TypeScript、模块化单体、内容优先、SEO 友好；UI 严格使用 Material Design 3 与官方 Material Web Components。

## 1. 技术栈总表

| 层级 | 技术 | 首版用途 | 决策状态 |
|---|---|---|---|
| Web 框架 | Next.js App Router | SSR/SSG、路由、Metadata、SEO | 推荐确定 |
| UI 框架 | React | 页面与交互组织 | 推荐确定 |
| 语言 | TypeScript | 前后端统一类型 | 推荐确定 |
| 设计系统 | Google Material Design 3 | 颜色、排版、形状、动效、组件与布局规范 | 已确定，唯一标准 |
| Web UI 组件 | \`@material/web\` | 直接使用官方 Material Web Components | 已确定，精确版本锁定 |
| 图标 | Material Symbols | 产品图标 | 已确定 |
| 样式 | M3 System Tokens / Component Tokens + CSS | 主题与组件样式；CSS Grid/Flexbox 负责页面布局 | 推荐确定 |
| CMS | Payload CMS | 内容管理、作者、审核、发布、管理后台 | 推荐确定 |
| 数据库 | PostgreSQL | 文章、案例、资源、咨询线索、订阅 | 推荐确定 |
| 数据适配 | Payload PostgreSQL Adapter | Payload 数据持久化和迁移 | 推荐确定 |
| 富文本 | Payload Lexical Rich Text | 内容作者和编辑人员使用 | 推荐确定 |
| 对象存储 | S3 兼容存储 | 图片、附件、PDF、下载资源 | 推荐确定 |
| 表单状态/校验 | React Hook Form + Zod | 咨询与订阅业务表单校验；视觉控件仍使用 M3 | 推荐确定 |
| 搜索 | PostgreSQL Full Text Search | MVP 站内全文检索 | MVP 方案 |
| 认证与权限 | Payload Auth + RBAC | 管理端登录、角色与权限 | 推荐确定 |
| 邮件 | 事务邮件服务 / SMTP | 咨询通知、订阅确认、退订 | 服务商待定 |
| 测试 | Vitest + Playwright | 单元、集成、浏览器端到端测试 | 推荐确定 |
| 代码托管 | GitHub | 源码、PR、版本管理 | 已确定 |
| CI/CD | GitHub Actions | 检查、测试、构建、部署 | 推荐确定 |
| 容器 | Docker | 本地、预发布、生产运行环境 | 推荐确定 |
| 监控 | Sentry + OpenTelemetry | 前端/服务端异常、性能与链路观测 | 推荐确定 |

## 2. Material 3 强制约束

1. Google Material Design 3 是 FDEhub 唯一 UI 设计规范。
2. 标准 Web 控件直接使用 \`@material/web\` 官方组件，不自建 FDEhub 组件库。
3. 不引入 shadcn/ui、Radix UI、React Aria 或其他并列 UI 体系。
4. 页面布局使用语义化 HTML、CSS Grid/Flexbox；不把页面布局包装成自有组件库。
5. 使用 M3 System Tokens / Component Tokens 定义主题；不另造平行 Token 命名体系。
6. 图标使用 Material Symbols，不混用其他图标风格。
7. \`@material/web\` 锁定评估基线为 \`2.5.0\`。初始化项目时再次检查包版本与组件目录，写入精确版本和 lockfile；禁止生产构建依赖浮动 \`latest\`。
8. 仅使用锁定版本中实际存在的组件与 API。官方组件缺失时优先使用语义 HTML + M3 布局原则，不自动引入第二套 UI 库。

## 3. \`@material/web\` 的使用方式

正式 Next.js 项目使用 npm 依赖和按需导入：

\`\`\`bash
npm install --save-exact @material/web@2.5.0
\`\`\`

示意导入（应按实际用到的组件调整）：

\`\`\`ts
import '@material/web/button/filled-button.js';
import '@material/web/button/outlined-button.js';
import '@material/web/button/text-button.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/textfield/outlined-text-field.js';
import '@material/web/chips/chip-set.js';
import '@material/web/chips/filter-chip.js';
import '@material/web/dialog/dialog.js';
\`\`\`

Web Components 定义与事件处理放在合适的客户端边界。公开文章内容必须通过 SSR/SSG 输出，不能依赖组件升级后才产生正文。

## 4. 系统架构

\`\`\`text
Browser / Search Crawlers
        |
CDN + WAF + HTTPS
        |
Next.js App Router
  | Public pages: SSR / SSG
  | Material Web Components: @material/web
  | Payload Admin
        |
Application Services / Validation / Rate Limit
        |
Payload CMS + PostgreSQL Adapter
        |
PostgreSQL ---- S3 Object Storage ---- Email Provider
        |
Sentry / OpenTelemetry / Structured Logs
\`\`\`

首版采用模块化单体。内容、Playbook、案例、资源、咨询、订阅、搜索与后台权限在单一应用中分模块实现，不提前拆分微服务。

## 5. 环境与配置

- \`local\`：本地开发，使用本地或容器数据库与非生产数据。
- \`test\`：自动化测试环境。
- \`staging\`：预发布，验证数据库迁移、上传、邮件与 SEO。
- \`production\`：正式环境，管理端受保护，数据库不公开访问。

敏感配置只通过环境变量/密钥管理注入。必须提供 \`.env.example\`，不得提交凭证、个人数据或真实咨询内容。

## 6. 生产质量要求

- PR 必须执行 lint、typecheck、unit test、build 和关键 E2E。
- 所有依赖固定版本并提交 lockfile；依赖升级需记录变更并执行 UI/浏览器回归。
- 上传文件需校验大小、MIME、扩展名与权限；公开下载资源需明确许可证。
- 管理端使用 RBAC，必要时启用 MFA；咨询 API 实施速率限制与反垃圾措施。
- 日志不得记录完整咨询正文、邮箱或其他非必要个人信息。
- 数据库备份、恢复演练与迁移回滚方案进入发布检查清单。

## 7. 待确认事项

| 事项 | 当前建议 | 状态 |
|---|---|---|
| 部署平台 | Vercel 或 Docker 容器平台 | 待确认 |
| 对象存储 | AWS S3 / R2 / 阿里云 OSS 等 S3 兼容服务 | 待确认 |
| 邮件服务 | Resend / Postmark / SMTP 服务 | 待确认 |
| 分析平台 | 隐私友好型 Web Analytics | 待确认 |
| 正式域名 | FDEhub 品牌域名 | 待确认 |
| M3 品牌种子色 | 先以 M3 默认紫色主题做原型，再由品牌方确认 | 待确认 |

## 8. 官方参考

- <https://m3.material.io/>
- <https://github.com/material-components/material-web>
- <https://github.com/material-components/material-web/blob/main/docs/quick-start.md>
- <https://github.com/material-components/material-web/blob/main/docs/theming/README.md>
- <https://nextjs.org/docs>
- <https://payloadcms.com/docs>
