# FDEhub

**FDEhub — Forward Deployed Engineer Knowledge & Practice Hub**

面向前沿部署工程师（Forward Deployed Engineer, FDE）的知识、工程实践、实战案例、工具资料与专业咨询门户。

## 当前项目基线

- 产品文档：V0.3.0（产品与品牌视觉规范）
- UI 设计系统：**Google Material Design 3**
- Web 组件：**官方 `@material/web`**
- 品牌主色：**FDE Orange `#F79515`**
- 品牌图形：项目方提供的 FDEhub Logo
- 前端原型：多页面 HTML + CSS + JavaScript，可独立浏览

## 设计原则

- 直接使用 Material 3 和官方 Material Web Components。
- 不自建 FDEhub UI 组件库，不混用其他 UI 组件体系。
- Logo 的橙、黑、白是品牌基础；暖白作为长文阅读背景。
- 橙色主按钮使用深色文字，以满足对比度要求。
- Material Web 尚未实现的组件，不使用虚构标签；用语义化 HTML 和 M3 页面指南。

## 技术栈建议

Next.js App Router + React + TypeScript + `@material/web` + Payload CMS + PostgreSQL + S3 + Vitest + Playwright + Docker + GitHub Actions。

技术细节见 [14｜技术栈](docs/14-technology-stack.md)，品牌色彩和 Logo 规范见 [16｜品牌视觉系统](docs/16-brand-visual-system.md)。

## 文档

- [01 产品简报](docs/01-product-brief.md)
- [02 产品需求 PRD](docs/02-prd.md)
- [03 信息架构](docs/03-information-architecture.md)
- [04 Material 3 UI/UX 规范](docs/04-ui-ux-guidelines.md)
- [05 页面与交互规格](docs/05-page-and-interaction-spec.md)
- [06 技术架构](docs/06-technical-architecture.md)
- [07 CMS 与内容运营](docs/07-cms-and-editorial-operations.md)
- [08 数据模型](docs/08-data-model.md)
- [09 API 契约](docs/09-api-contract.md)
- [10 SEO/GEO 规范](docs/10-seo-geo-content-spec.md)
- [11 测试验收与发布](docs/11-qa-acceptance-and-release.md)
- [12 路线图与指标](docs/12-roadmap-and-metrics.md)
- [13 ADR-001：Material 3 决策](docs/13-material-3-technical-decision.md)
- [14 技术栈清单](docs/14-technology-stack.md)
- [15 HTML 原型实现说明](docs/15-prototype-implementation.md)
- [16 品牌视觉识别系统](docs/16-brand-visual-system.md)

## HTML 原型

在仓库根目录运行：

```bash
python3 -m http.server 4173 --directory prototype
```

打开 <http://localhost:4173>。

页面清单见 [prototype/README.md](prototype/README.md)。原型尚未连接生产 CMS、数据库、搜索 API、邮件服务和咨询工单。

## 官方规范

- [Material Design 3](https://m3.material.io/)
- [Material Web Components](https://github.com/material-components/material-web)
- [Material Web Roadmap](https://github.com/material-components/material-web/blob/main/docs/roadmap.md)
