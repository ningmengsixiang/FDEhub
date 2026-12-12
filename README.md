# FDEhub

**FDEhub — Forward Deployed Engineer Knowledge & Practice Hub**

面向工程师持续成长、建立专业身份的独立工程师文化与成长社区。

## 当前产品基线

- **正式产品规格：** [FDEhub V1.0 产品与工程规格](docs/v1.0/README.md)（2026-12-08）
- **用户端四大板块：** 首页、社区、工具、我的
- **移动端：** iOS 原生 Swift + SwiftUI；Android 原生 Kotlin + Jetpack Compose
- **PC Web：** Next.js 16 + React 19 + TypeScript
- **后端：** Payload CMS 3 + PostgreSQL + S3 兼容对象存储
- **课程：** 视频、图文、外部课程链接；V1.0 全部免费，不做支付
- **认证：** 邮箱注册/验证；第三方登录仅预留
- **内容供给：** 平台自营编辑团队 + 外部授权课程；创作者自助入驻为后期
- **品牌视觉：** Cyberpunk Black & Gold，日间/夜间双主题

V1.0 规格目录是当前产品需求、三端架构、数据/API 契约、测试验收和 AI Agent 开发的统一基线。旧版 `docs/01-18` 保留为历史资料和既有工程补充；发生冲突时以 `docs/v1.0/` 及其 ADR 为准。

## 现有工程与设计源

- **唯一品牌视觉源：** `prototype/DESIGN_SYSTEM.md`、`prototype/assets/site.css`、FDEhub 日/夜 Logo。
- **PC Web：** Next.js App Router、React、TypeScript。
- **CMS：** Payload CMS 3。
- **数据库：** PostgreSQL。
- **存储：** S3 兼容对象存储。
- **测试：** Vitest + Playwright。
- **部署：** Docker + GitHub Actions。
- **原型：** `prototype/`；保留既有 HTML 页面，按 V1.0 信息架构进行映射，不得未经确认删除。

## 文档入口

- [V1.0 文档总目录](docs/v1.0/README.md)
- [产品定义与 PRD](docs/v1.0/01-product-definition-prd.md)
- [功能架构、信息架构与页面路由](docs/v1.0/02-architecture-and-pages.md)
- [页面交互与业务流程](docs/v1.0/03-interaction-and-workflows.md)
- [内容体系与中文运营后台](docs/v1.0/04-content-and-cms.md)
- [UI/UX 与品牌规范](docs/v1.0/05-design-system.md)
- [iOS 原生开发规范](docs/v1.0/06-ios-native.md)
- [Android 原生开发规范](docs/v1.0/07-android-native.md)
- [PC Web 与后端架构](docs/v1.0/08-web-backend.md)
- [数据模型与 API 契约](docs/v1.0/09-data-api.md)
- [安全、NFR、QA 与验收](docs/v1.0/10-quality-security-acceptance.md)
- [AI Agent 开发规范与路线图](docs/v1.0/11-agent-workflow-roadmap.md)

## 原型预览

从仓库根目录启动：

```bash
python3 -m http.server 4173 --directory prototype
```

访问 `http://localhost:4173`。原型中的浏览器本地演示数据不等同于生产数据。

## 重要说明

1. 本次 V1.0 规格更新只新增和整理产品/工程文档，不代表原生 App 已经实现或已通过构建测试。
2. iOS、Android 需分别建立原生工程，并依据统一 OpenAPI 契约接入后端。
3. 新增 Payload Collection 或字段后，必须生成、审查并提交数据库迁移。
4. 生产上线前仍需完成 SMTP、S3、进程外限流、文件扫描、隐私/投稿协议、备份恢复和安全审计。
