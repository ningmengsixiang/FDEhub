# 14｜FDEhub 首版技术栈清单

- **版本：** 0.3.0
- **设计系统：** Google Material Design 3（唯一）
- **品牌视觉：** FDEhub Logo + M3 主题角色映射
- **核心原则：** 全栈 TypeScript、模块化单体、内容优先、SEO 友好；不自建 UI 组件库。

## 1. 技术栈

| 层级 | 技术 | 用途 |
|---|---|---|
| Web 框架 | Next.js App Router | SSR/SSG、路由、Metadata、SEO |
| UI 框架 | React | 页面和交互组织 |
| 语言 | TypeScript | 前后端类型安全 |
| 设计系统 | Google Material Design 3 | 唯一视觉、布局、组件和交互规范 |
| Web 组件 | `@material/web` | 直接使用官方 Material Web Components |
| 图标 | Material Symbols | 图标系统 |
| 主题 | M3 System Tokens / Component Tokens | 品牌橙、暖白、深色主题及组件主题 |
| 样式 | CSS + M3 Tokens | 页面布局使用标准 CSS Grid/Flexbox |
| CMS | Payload CMS | 内容、作者、分类、审核、发布和后台 |
| 数据库 | PostgreSQL | 内容与业务数据 |
| 数据适配 | Payload PostgreSQL Adapter | Payload 持久化和迁移 |
| 富文本 | Payload Lexical Rich Text | 内容编辑 |
| 对象存储 | S3 兼容服务 | 图片、PDF、附件和下载资源 |
| 表单校验 | React Hook Form + Zod | 业务表单状态与验证；表单控件仍使用 M3 |
| 搜索 | PostgreSQL Full Text Search | MVP 站内全文搜索 |
| 认证 | Payload Auth + RBAC | 管理端认证和权限 |
| 邮件 | 事务邮件服务 / SMTP | 咨询通知、订阅确认和退订 |
| 测试 | Vitest + Playwright | 单元、集成与浏览器 E2E |
| 代码托管 | GitHub | 版本控制、PR、Review |
| CI/CD | GitHub Actions | 自动检查、构建和部署 |
| 容器 | Docker | 环境一致性 |
| 监控 | Sentry + OpenTelemetry | 异常、性能和链路监控 |

## 2. UI 实现约束（强制）

1. Google Material Design 3 是唯一设计系统。
2. 直接使用 `@material/web` 官方组件，不自建 FDEhub UI 组件库。
3. 不引入 shadcn/ui、Radix UI、React Aria 或其他并列 UI 组件体系。
4. Material Web 不存在的组件不能写成虚构标签；使用语义化 HTML + M3 Tokens / 页面布局指南。
5. 通过官方 CSS custom properties 配置 M3 颜色和组件主题；不创建平行 Token 命名体系。
6. 图标统一 Material Symbols。
7. 组件按需导入，锁定依赖精确版本并提交 lockfile。
8. 使用 Next.js 合适的 Client Component 边界加载 Web Components；公开内容必须保留 SSR/SSG 能力。

## 3. Material Web 版本与维护风险

Material Web 当前在官方仓库被标记为 maintenance mode，待新维护者；官方 Roadmap 说明暂无新组件/新功能开发计划。官方 Releases 列表目前包含 v2.5.0（2026-07-14）。

因此，项目坚持直接使用 M3 与 `@material/web`，但技术初始化时必须：

- 核对目标组件在锁定版本中真实存在。
- 精确锁定依赖，不使用浮动 `latest`。
- 对依赖升级做构建、主题、组件交互和无障碍回归。
- 对不存在的 Card、Search、Navigation Drawer/Bar、Snackbar 等，不创建伪造 Material 标签；采用 M3 指南下的语义结构与现有官方控件组合。

## 4. 品牌资产与主题

- 原始 Logo 由项目方提供，保存在 `prototype/assets/`。
- 源橙色 `#F79515` 映射为 Light Scheme 的 `primary`。
- 橙色按钮的文字色为深色 `on-primary`，不能采用白字。
- 页面基础色为暖白 `#FFFAF4`；品牌黑用于字标、深色区域与主要文字。
- Light/Dark M3 角色映射详见 `docs/16-brand-visual-system.md`。
- 主题色通过 M3 System Tokens 实施，禁止在页面内散落重复 HEX 值。

## 5. 系统架构

```text
Browser / Search Crawlers
        |
CDN + WAF + HTTPS
        |
Next.js App Router
  | Public Pages: SSR / SSG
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
```

首版采用模块化单体，按 Content、Playbook、Case、Resource、Inquiry、Subscription、Search、Admin 分域，不提前拆分微服务。

## 6. 环境与质量门禁

- `local` / `test` / `staging` / `production` 环境隔离。
- 密钥通过环境变量或密钥管理服务注入；仓库只提交 `.env.example`。
- PR 执行 lint、typecheck、unit test、build 和关键 E2E。
- 管理端使用 RBAC，必要时启用 MFA；公开表单实施服务端校验与速率限制。
- 上传文件校验 MIME、扩展名、大小、权限和扫描状态。
- 日志不得记录完整咨询正文、密钥、令牌和非必要个人信息。
- 数据库备份和恢复演练进入上线门禁。

## 7. 待确认事项

| 事项 | 当前建议 | 状态 |
|---|---|---|
| 部署平台 | Vercel 或 Docker 容器平台 | 待确认 |
| 对象存储 | AWS S3 / Cloudflare R2 / 阿里云 OSS | 待确认 |
| 邮件服务 | Resend / Postmark / SMTP | 待确认 |
| 域名 | FDEhub 品牌域名 | 待确认 |
| 分析平台 | 隐私友好型 Web Analytics | 待确认 |
| M3 主题 | 以 Logo 橙 #F79515 生成品牌色方案 | 已定义，需视觉验收 |

## 8. 官方参考

- <https://m3.material.io/>
- <https://github.com/material-components/material-web>
- <https://github.com/material-components/material-web/blob/main/docs/roadmap.md>
- <https://github.com/material-components/material-web/blob/main/docs/quick-start.md>
- <https://github.com/material-components/material-web/blob/main/docs/theming/README.md>
- <https://nextjs.org/docs>
- <https://payloadcms.com/docs>
