# FDEhub Material 3 HTML Prototype

包含首页、知识中心、工程实践、实战案例、工具资料和专家咨询六个页面。

## 预览

在仓库根目录执行：

```bash
python3 -m http.server 4173 --directory prototype
```

打开 http://localhost:4173 。

## 技术说明

- 使用 Google Material Design 3 作为唯一设计规范。
- 使用官方 `@material/web` Web Components 与 Material Symbols。
- 不包含自建组件库，也不混用其他 UI 组件库。
- 为便于静态原型快速预览，页面通过 ESM import map 从 esm.run 加载 `@material/web@2.5.0`；正式 Next.js 工程应通过 npm 安装精确锁版依赖。
- 主题、筛选、搜索和咨询表单均为前端演示；表单不会发送或保存数据。
- 页面中的案例均标注为模拟或参考分析，不代表真实客户交付。

原型不包含 CMS、数据库、认证、真实搜索 API 或邮件服务。
