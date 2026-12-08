# FDEhub V1.0 产品与工程规格基线
版本：1.0.0｜状态：正式开发基线｜日期：2026-12-08

本目录定义 FDEhub V1.0 唯一产品规格。与旧版 docs/01-18 冲突时，以本目录为准；旧文档保留作历史与现有工程补充。品牌视觉继续以 prototype/DESIGN_SYSTEM.md、prototype/assets/site.css、日/夜 Logo 为唯一视觉源。

## 已确认的产品决策
| 项目 | V1.0 决策 |
|---|---|
| 定位 | 让工程师持续成长、建立专业身份的独立工程师文化与成长社区 |
| 一级板块 | 首页、社区、工具、我的 |
| iOS | Swift 原生 + SwiftUI |
| Android | Kotlin 原生 + Jetpack Compose（Android 官方原生开发体系） |
| PC | 沿用 Next.js 16 + React 19 + TypeScript |
| 后端 | 沿用 Payload CMS 3 + PostgreSQL + S3 兼容对象存储 |
| 课程 | 视频、图文、外部课程链接 |
| 注册 | 邮箱注册/验证；第三方登录仅预留，不在 V1.0 上线 |
| 商业模式 | 首期课程全部免费；不开发支付、订单、退款、分账 |
| 内容供给 | FDEhub 自营编辑团队 + 外部授权课程；个人/机构创作者自助入驻为后期 |
| 首页资讯 | 行业资讯 + 工程实践资讯，两者结合 |
| 视觉 | Cyberpunk Black & Gold，日间/夜间双主题，沿用现有品牌资产 |

## 文档索引
- [01 产品定义与 PRD](01-product-definition-prd.md)
- [02 功能架构、信息架构与页面路由](02-architecture-and-pages.md)
- [03 页面交互与业务流程](03-interaction-and-workflows.md)
- [04 内容体系与运营后台](04-content-and-cms.md)
- [05 UI/UX 与品牌规范](05-design-system.md)
- [06 iOS 原生开发规范](06-ios-native.md)
- [07 Android 原生开发规范](07-android-native.md)
- [08 PC Web 与后端架构](08-web-backend.md)
- [09 数据模型与 API 契约](09-data-api.md)
- [10 安全、NFR、QA 与验收](10-quality-security-acceptance.md)
- [11 AI Agent 开发规范与路线图](11-agent-workflow-roadmap.md)
- [ADR-001 原生客户端与统一后端决策](ADR-001-platform-decisions.md)
- [OpenAPI 3.1 机器可读接口契约](openapi.yaml)
- [12 后端现状审计与能力差距](12-backend-audit-and-gap-analysis.md)
- [13 统一领域模型与数据库落地](13-domain-model-implementation.md)
- [14 三端统一 API 实施契约](14-api-implementation-contract.md)
- [15 后端迁移、质量门禁与验收](15-backend-migration-and-acceptance.md)

## 权威性与变更治理
优先级：本目录已确认决策/ADR > 本目录其他规格 > 现有 prototype 设计源 > 旧 docs。若实现与规格冲突，先登记差异，不得静默覆盖。改变客户端技术、API、课程收费、一级导航或品牌 Token，必须新增 ADR 并同步受影响文档。
