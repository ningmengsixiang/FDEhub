# FDEhub HTML Interactive Prototype

FDEhub 静态前端原型，采用黑金赛博朋克视觉方向，基于 Material Web Components 构建演示交互。

## 页面目录

- `index.html`：品牌首页与内容入口
- `knowledge.html`：FDE 学院 / 知识专题
- `playbooks.html`：工程实践目录
- `playbook-agent-production.html`：企业级 AI Agent 部署实战指南
- `playbook-detail.html?id=...`：RAG、企业集成、项目发现、可观测性、AI 安全等实践详情
- `cases.html`：交付案例列表
- `case-detail.html?id=...`：动态案例详情（4 个模拟案例）
- `resources.html`：工具与资源目录
- `resource-detail.html?id=...`：资源详情、复制与 Markdown 示例下载（6 个资源）
- `community.html`：开发者社区与本地演示动态
- `community-submit.html`：社区内容发布流程
- `dashboard.html`：个人工作台（收藏、最近浏览、个人资料、我的发布与咨询意向）
- `consulting.html`：专家咨询与合作意向
- `consulting-request.html`：加入社区与个人资料登记
- `about.html`：关于 FDEhub
- `design-system.html`：视觉标准、色彩、字体、组件和交互示例
- `DESIGN_SYSTEM.md`：FDEhub 全站设计系统与页面创建规范
- `templates/page-template.html`：新增二级页面的统一起始模板

## 本地预览

在仓库根目录运行：

```bash
python3 -m http.server 4173 --directory prototype
```

访问 http://localhost:4173 。

## 已实现的原型交互

- 首页包含 FDE 四阶段交付路径：发现业务问题、设计解决方案、构建并交付、运营与持续改进。
- 全站日间 / 夜间主题切换，并记住当前浏览器的主题偏好。
- 所有板块共享首页的导航壳层、页脚、页面 Hero、内容宽度、卡片、按钮与主题令牌。
- 设计规范页提供品牌色板复制、字体层级对照和组件示例。
- 桌面与移动端导航。
- 知识与资源列表的关键词筛选、分类筛选。
- 内容收藏、最近浏览记录和个人工作台。
- 案例动态详情页，按查询参数切换案例内容。
- 资源动态详情页，提供示例内容复制与 Markdown 下载。
- 社区内容本地发布，社区动态和工作台同步显示。
- 社区加入资料的本地演示填写与预填，并保存在当前浏览器。
- 咨询表单前端校验、意向记录与工作台查看。

## 本地数据与生产边界

- 收藏、最近浏览、社区发布、个人资料和咨询意向保存在当前浏览器的 `localStorage`；清理浏览器站点数据会清除这些演示记录。
- 不提供真实账户认证、跨设备同步、云端数据库、CMS、搜索 API、邮件发送、社区审核或真实文件仓库。
- 表单与发布功能仅用于原型演示，不会把数据发送到服务器。
- 资源详情下载为浏览器生成的示例 Markdown，不代表正式发布的授权资源包。
- 案例为模拟 / 参考内容，不代表真实客户项目和实际经营数据。
- Google Fonts 与 Material Web 组件使用外部网络资源。正式产品应使用锁定版本的依赖包，并接入后端鉴权、权限、审计和内容审核。
