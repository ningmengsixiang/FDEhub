# FDEhub

**FDEhub — Forward Deployed Engineer Knowledge & Practice Hub**

面向前沿部署工程师（Forward Deployed Engineer, FDE）的知识、工程实践、实战案例、工具资料与专业咨询门户。

## 当前版本

- 产品文档基线：`0.2.0`（已归档至 `docs/`）
- 设计原型：Material Design 3 / Material Web Components
- 状态：产品与设计基线，HTML 为静态交互原型，尚未连接生产 CMS/API

## 设计与技术决策

- **唯一设计系统：** Google Material Design 3，<https://m3.material.io/>
- **Web 组件：** 官方 `@material/web`，直接使用 Material Web Components，不自建 FDEhub UI 组件库，不并用其他 UI 组件体系。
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

## HTML 设计原型

原型位于 [`prototype/`](prototype/)，包括：

- `index.html` — 首页
- `knowledge.html` — 知识中心
- `playbooks.html` — 工程实践
- `cases.html` — 实战案例
- `resources.html` — 工具资料
- `consulting.html` — 专家咨询
- `assets/site.css` — 页面布局与 M3 主题 Token 使用
- `assets/site.js` — Material Web 加载与原型交互

### 本地预览

原型从仓库根目录启动静态服务器：

```bash
python3 -m http.server 4173 --directory prototype
```

浏览器访问 <http://localhost:4173>。

## 重要说明

1. HTML 原型是产品视觉与交互验证稿，不是已完成的生产应用。
2. 搜索、筛选、主题切换和咨询提交为前端演示逻辑；咨询内容不会实际发送或保存。
3. 生产环境应使用 npm 安装并锁定 `@material/web` 精确版本，按实际使用的组件按需导入；原型使用官方文档推荐的 `esm.run` import map 以便快速预览。
4. `@material/web` 当前处于 maintenance mode。该限制已纳入 ADR 与依赖治理，不改变直接采用 Material 3 的决策。
5. 不得将模拟案例伪装为真实客户案例。任何正式案例须标记授权、脱敏与来源。

## 官方参考

- [Material Design 3](https://m3.material.io/)
- [Material Web Components](https://github.com/material-components/material-web)
- [Material Web Quick Start](https://github.com/material-components/material-web/blob/main/docs/quick-start.md)
- [Material Web Theming](https://github.com/material-components/material-web/blob/main/docs/theming/README.md)
