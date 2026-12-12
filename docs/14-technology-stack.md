# 14｜FDEhub V1.0 技术栈与实现基线

- **版本：** 0.2.0 基线
- **状态：** Web 平台基础已实施；生产基础设施供应商与原生客户端技术选型仍待执行和验收
- **核心原则：** 全栈 TypeScript、模块化单体、内容优先、SEO 友好；UI 严格使用 Material Design 3 与官方 Material Web Components。

## 1. 技术栈总表

| 层级 | 技术 | 首版用途 | 决策状态 |
|---|---|---|---|
| Web 框架 | Next.js App Router | SSR/SSG、路由、Metadata、SEO | 已实施 |
| iOS 客户端 | 原生 iOS 应用 | V1.0 客户端；通过统一 REST API 使用会员、课程、社区与资料能力 | 产品范围已确认；技术实现与设备验收待完成 |
| Android 客户端 | 原生 Android 应用 | V1.0 客户端；通过统一 REST API 使用会员、课程、社区与资料能力 | 产品范围已确认；技术实现与设备验收待完成 |
| UI 框架 | React | 页面与交互组织 | 已实施 |
| 语言 | TypeScript | 前后端统一类型 | 已实施 |
| 设计系统 | Google Material Design 3 | 颜色、排版、形状、动效、组件与布局规范；以品牌 Token 实现黑金城主题 | 已确定，唯一标准 |
| Web UI 组件 | \`@material/web\` | 直接使用官方 Material Web Components | 已确定，精确版本锁定 |
| 图标 | Material Symbols | 产品图标 | 已确定 |
| 样式 | M3 System Tokens / Component Tokens + CSS | 主题与组件样式；CSS Grid/Flexbox 负责页面布局 | 推荐确定 |
| CMS | Payload CMS | 内容管理、作者、审核、发布、中文管理后台 | 已实施 |
| 数据库 | PostgreSQL | 文章、案例、资源、咨询线索、会员、课程、社区与订阅数据 | 已实施，生产实例待配置 |
| 数据适配 | Payload PostgreSQL Adapter | Payload 数据持久化和迁移 | 推荐确定 |
| 富文本 | Payload Lexical Rich Text | 内容作者和编辑人员使用 | 推荐确定 |
| 对象存储 | S3 兼容存储 | 图片、附件、PDF、下载资源 | 推荐确定 |
| 表单状态/校验 | React Hook Form + Zod | 咨询与订阅业务表单校验；视觉控件仍使用 M3 | 推荐确定 |
| 搜索 | PostgreSQL Full Text Search | MVP 站内全文检索 | MVP 方案 |
| 认证与权限 | Payload Auth + RBAC | 中文管理端角色权限；会员邮箱认证与会话 | 已实施，真实邮件投递待验收 |
| 邮件 | Payload Nodemailer Adapter + SMTP | 会员验证、密码找回、咨询通知、订阅确认与退订 | 适配器已实施，生产服务商待配置 |
| 测试 | Vitest + Playwright | 单元、集成、浏览器端到端测试 | 已实施，CI 运行中 |
| 代码托管 | GitHub | 源码、PR、版本管理 | 已确定 |
| CI/CD | GitHub Actions | 依赖审计、OpenAPI 校验、迁移、Lint、类型检查、测试和容器构建 | CI 已实施；生产部署流水线待配置 |
| 容器 | Docker | 本地、预发布、生产运行环境 | 推荐确定 |
| 监控 | Sentry + OpenTelemetry（目标方案） | 前端/服务端异常、性能与链路观测 | 待生产接入 |

## 1.1 原生移动端接入

- V1.0 原生 iOS 和 Android 是正式发布目标，不是后续可选项目。
- iOS 推荐 Swift + SwiftUI；Android 推荐 Kotlin + Jetpack Compose。两端使用统一 `/api/v1`，共用会员认证、课程进度和社区业务数据。
- 移动端认证使用 JWT Authorization Header；令牌必须通过 Keychain / Android Keystore 保护，不依赖浏览器 Cookie。
- API 契约、令牌生命周期和验收要求见 [原生移动端接入规范](mobile/01-native-client-api-contract.md)。
- 当前仓库还没有原生客户端工程，移动端技术栈、SDK 版本、CI、签名和商店发布需独立建立并验收；不得将 Web CI 通过视为原生客户端通过。
- 运行探针区分 liveness 与 readiness：`GET /api/v1/health` 表示进程存活；`GET /api/v1/ready` 通过 Payload 对 PostgreSQL 现有集合执行查询，验证数据库可连接且核心 Schema 已就绪。Docker Compose 的 app healthcheck 使用 readiness。

## 2. Material 3 与黑金城品牌主题强制约束

1. Google Material Design 3 是 FDEhub Web 唯一 UI 设计与组件规范；已确认的 Cyberpunk「黑金城」是品牌视觉方向，不替代 M3 组件和无障碍规则。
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
Browser / Search Crawlers / Native iOS / Native Android
        |
CDN + WAF + HTTPS
        |
Next.js App Router
  | Public pages: SSR / SSG
  | Material Web Components: @material/web
  | Payload Admin
Native iOS App + Native Android App -> Shared Versioned API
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
| M3 品牌种子色 | 使用已确认的 FDEhub Logo 与「黑金城」原型品牌色生成 Light / Dark Token，不使用默认紫色示例主题 | 已确认方向；精确 Token 以品牌资产为准 |

## 8. 官方参考

- <https://m3.material.io/>
- <https://github.com/material-components/material-web>
- <https://github.com/material-components/material-web/blob/main/docs/quick-start.md>
- <https://github.com/material-components/material-web/blob/main/docs/theming/README.md>
- <https://nextjs.org/docs>
- <https://payloadcms.com/docs>
