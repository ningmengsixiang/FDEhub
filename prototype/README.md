# FDEhub HTML Interactive Prototype

FDEhub 的前端静态原型，采用黑金赛博朋克视觉方向，并使用 Material 3 / Material Web Components 作为交互组件基础。

## 页面结构

- `index.html`：首页与内容分发入口
- `knowledge.html`：FDE 学院 / 知识专题
- `playbooks.html`：工程实践目录
- `playbook-agent-production.html`：企业级 AI Agent 部署实战文章
- `cases.html`：实战案例
- `resources.html`：工具与资料
- `community.html`：开发者社区
- `consulting.html`：专家咨询与合作机会
- `consulting-request.html`：社区加入与资料登记演示
- `about.html`：关于 FDEhub

## 本地预览

在仓库根目录执行：

```bash
python3 -m http.server 4173 --directory prototype
```

然后打开 http://localhost:4173 。

## 设计与交互

- 全站共享 `assets/site.css` 与 `assets/site.js`。
- 统一使用 FDEhub 日间版 / 夜间版 Logo；首页与二级页面均支持主题切换。
- 视觉方向为深色基底、橙金强调、克制的边框高光与卡片层次；亮色主题使用暖白与低饱和金橙。
- 导航、移动端菜单、知识筛选、关键词过滤、资料说明展开、咨询表单和加入社区表单均包含前端演示交互。
- 使用 Material Web Components 与 Material Symbols；静态原型通过 ESM import map 加载 `@material/web@2.5.0`。正式工程应通过包管理器安装并锁定依赖版本。

## 原型边界

- 表单仅在浏览器本地执行演示校验，不会发送或保存个人信息。
- 原型不包含真实账户认证、数据库、CMS、搜索 API、社区消息服务或邮件服务。
- 案例内容为示例/参考内容，不代表真实客户交付记录。
- 外部字体与 Material Web 组件依赖运行时网络连接。
