# FDEhub

**FDEhub — Forward Deployed Engineer Knowledge & Practice Hub**

面向前沿部署工程师（Forward Deployed Engineer, FDE）的知识、工程实践、实战案例、工具资料与专业咨询门户。

## 当前版本

- 产品文档基线：`0.3.0`（产品与生产工程文档见 `docs/`）
- 设计原型：保留 `prototype/`，首页黑金主题及明暗模式供体验验证
- 生产应用：Next.js 16 + Payload CMS 3 + PostgreSQL 工程基础已入库
- 阶段状态：Production Foundation；前台业务页面、会员/社区/咨询/订阅流程已接入 Payload API；PostgreSQL 初始迁移已生成并纳入版本控制。仍需配置生产 SMTP/S3、Upstash Redis REST 限流、文件扫描和备份恢复等上线条件后才能正式上线

## 设计与技术决策

- **唯一品牌视觉规范：** FDEhub Black & Gold Design System，以 `prototype/DESIGN_SYSTEM.md` 和 `prototype/assets/site.css` 为唯一视觉源。
- **组件交互基准：** 参考 Material 3 的交互语法与 Material Symbols；Material 3 不取代 FDEhub 品牌视觉，不允许开发时自行套用 Material 默认页面风格。
- **生产样式接入：** `src/app/prototype-design-system.css` 直接导入原型 CSS，禁止复制出第二套全局 Token。
- **图标：** Material Symbols。
- **前端：** Next.js App Router + React + TypeScript。
- **CMS：** Payload CMS。
- **数据库：** PostgreSQL。
- **存储：** S3 兼容对象存储。
- **测试：** Vitest + Playwright。
- **部署：** Docker + GitHub Actions。

技术决策详见 [ADR-001](docs/13-material-3-technical-decision.md) 和 [技术栈清单](docs/14-technology-stack.md)。

## 文档目录

| 文档 | 内容 |
|---|---|
| [01 产品简报](docs/01-product-brief.md) | 产品定位、目标用户、价值和商业路径 |
| [02 产品需求 PRD](docs/02-prd.md) | MVP 范围、用户故事、功能与非功能需求 |
| [03 信息架构](docs/03-information-architecture.md) | Sitemap、导航、内容分类 |
| [04 UI/UX 规范](docs/04-ui-ux-guidelines.md) | Material 3 视觉、主题、布局、无障碍 |
| [05 页面与交互](docs/05-page-and-interaction-spec.md) | 页面结构、交互状态、表单行为 |
| [06 技术架构](docs/06-technical-architecture.md) | 系统架构、模块边界、部署拓扑 |
| [07 CMS 与内容运营](docs/07-cms-and-editorial-operations.md) | 内容模型、审核、编辑和发布流程 |
| [08 数据模型](docs/08-data-model.md) | 核心实体、字段、关系与索引 |
| [09 API 契约](docs/09-api-contract.md) | MVP API 设计与数据示例 |
| [10 SEO/GEO 规范](docs/10-seo-geo-content-spec.md) | 搜索引擎与生成式引擎内容优化 |
| [11 QA 与发布](docs/11-qa-acceptance-and-release.md) | 验收标准、测试、部署与回滚 |
| [12 路线图与指标](docs/12-roadmap-and-metrics.md) | 阶段规划、指标、风险与待确认项 |
| [13 ADR-001 Material 3 决策](docs/13-material-3-technical-decision.md) | M3 与 Material Web 唯一设计系统决策 |
| [14 技术栈清单](docs/14-technology-stack.md) | 首版技术选型与版本策略 |
| [15 原型实现说明](docs/15-prototype-implementation.md) | 页面清单、组件映射和原型边界 |
| [16 生产工程基础](docs/16-production-foundation.md) | 工程架构、CMS/权限、API、部署与安全边界 |
| [17 设计规范与生产还原标准](docs/17-design-system-production-parity.md) | 原型唯一视觉源、页面映射、还原要求和验收门槛 |

## Phase B：课程与学习系统

课程领域模型、免费学习、学习进度同步、统一 API、数据库迁移与运营后台规范见 [`docs/phase-b/`](docs/phase-b/README.md)。Phase B 代码分支在 Phase A 后端基础分支之上开发，客户端课程页面待服务端接口稳定后实施。

## 生产应用页面

- `/` — FDEhub 首页与 FDE Delivery Loop
- `/about` — 关于 FDEhub
- `/academy`、`/engineering`、`/delivery`、`/resources` — CMS 发布内容列表与详情
- `/community`、`/community/submit` — 社区信息流、登录后投稿与内容审核
- `/consulting` — 企业合作咨询表单
- `/login`、`/register`、`/dashboard` — 会员登录、注册和个人资料工作台
- `/subscription/confirm`、`/subscription/unsubscribe` — 邮件双重确认和退订操作页
- 全站统一黑金日/夜主题、正式 FDEhub 日/夜 Logo、运行时动态 sitemap（CMS 查询缓存 1 小时）与 robots 规则

## 生产应用工程

- `src/app/` — Next.js App Router 网站与 API
- `src/collections/` — Payload 内容、会员、投稿、咨询和审计集合
- `payload.config.ts` — PostgreSQL、SMTP、S3 和 CMS 配置
- `docker-compose.yml` — 本地 PostgreSQL / Mailpit / App
- `.github/workflows/ci.yml` — 自动检查与浏览器冒烟测试

首次启动、迁移与环境变量详见 [16 生产工程基础](docs/16-production-foundation.md)。

## HTML 设计原型

原型源码位于 [`prototype/`](prototype/)；开发与构建脚本会将页面复制到 `public/prototype/`，由 Next.js 通过 `/prototype/index.html` 提供访问。包括：

- `index.html` — 首页
- `knowledge.html` — 知识中心
- `playbooks.html` — 工程实践
- `cases.html` — 实战案例
- `resources.html` — 工具资料
- `consulting.html` — 专家咨询
- `assets/site.css` — 页面布局与 M3 主题 Token 使用
- `assets/site.js` — Material Web 加载与原型交互

### 本地预览

独立预览原型时，可从仓库根目录启动静态服务器：

```bash
python3 -m http.server 4173 --directory prototype
```

浏览器访问 <http://localhost:4173>。

## 重要说明

1. HTML 原型是产品视觉与交互验证稿；其 LocalStorage 演示数据与生产 CMS/数据库完全隔离。
2. 原型内搜索、筛选、主题切换、社区发帖和咨询提交仍是浏览器演示逻辑；生产 API 在 `/api/v1` 提供独立的数据入口。
3. 根目录应用已提交 `package-lock.json`；CI 和 Docker 构建均使用 `npm ci`，依赖变更必须同步更新锁文件并通过审计。Next 16 项目当前通过 `--webpack` 使用 Payload 配置 alias，相关脚本已统一。
4. 生产 CMS 认证与会员认证采用不同 collection，角色和资源访问范围由服务端控制。
5. 不得将模拟案例伪装为真实客户案例。任何正式案例须标记授权、脱敏与来源。
6. 生产限流已接入 Upstash Redis REST，缺少配置或 Redis 不可用时写接口失败关闭；Payload 内置 API 同样启用明确的 CSRF/CORS 来源白名单。上线前仍须配置 Upstash 凭证、生产 SMTP/S3、自动化文件扫描、隐私/投稿协议、备份恢复和安全审计。
7. 初始 PostgreSQL schema migration 位于 `src/migrations/`；CI 在构建前执行 `npm run payload:migrate`。后续 Collection 字段变化需通过 `npm run payload:migrate:create` 生成新迁移并提交。

## 官方参考

- [Material Design 3](https://m3.material.io/)
- [Material Web Components](https://github.com/material-components/material-web)
- [Material Web Quick Start](https://github.com/material-components/material-web/blob/main/docs/quick-start.md)
- [Material Web Theming](https://github.com/material-components/material-web/blob/main/docs/theming/README.md)


## 原生 HarmonyOS NEXT 客户端

`apps/harmonyos` 提供基于 ArkTS / ArkUI 的原生 HarmonyOS NEXT 客户端，与 Web、iOS、Android 共用会员身份、课程、社区和学习进度 API。开发环境、API 配置、构建方式与上线前验收要求见 [`apps/harmonyos/README.md`](apps/harmonyos/README.md)。HarmonyOS 静态契约检查由 `.github/workflows/harmonyos-ci.yml` 执行；未配置 DevEco Studio / HarmonyOS SDK 的 GitHub Runner 不代表已完成 HAP 真机编译。
