# FDEhub 原型资产盘点与页面还原差异矩阵

**版本：** 1.0  
**盘点日期：** 2026-12-07  
**基线分支：** `main`  
**阶段：** 原型资产盘点完成；逐页视觉差异验收待执行

## 1. 本次盘点结论

本次直接检查了仓库当前 `main` 分支，不沿用旧版目录假设。

- 原型目录：`prototype/`
- 当前 HTML 原型：**16 个**
- 公共原型资产：`prototype/assets/site.css`、`prototype/assets/site.js`、日间/夜间/通用 Logo SVG
- 原型规范：`prototype/DESIGN_SYSTEM.md`
- 生产规范：`docs/17-design-system-production-parity.md`
- 生产应用：Next.js App Router，使用 Payload CMS 管理内容
- Payload 后台语言配置：仅启用简体中文 `zh`，回退语言为 `zh`
- 本文只确认代码和路由资产存在；**没有把“路由存在”误判为“视觉 1:1 已通过”**。

## 2. 原型页面清单与生产路由映射

| # | 原型文件 | 页面用途 | 当前生产路由/处理方式 | 盘点结论 |
|---:|---|---|---|---|
| 01 | `index.html` | 品牌首页 | `/` | 已有生产页面；待截图比对 |
| 02 | `knowledge.html` | FDE 学院/知识中心 | `/academy` | 已有生产页面；待截图比对 |
| 03 | `playbooks.html` | 工程实践目录 | `/engineering` | 已有生产页面；待截图比对 |
| 04 | `playbook-agent-production.html` | AI Agent 生产部署专题 | `/engineering/agent-production` 内容详情 | 有动态详情承载；需核对专题内容与原型区块 |
| 05 | `playbook-detail.html` | 工程实践详情模板 | `/engineering/[slug]` | 动态详情路由已存在；待核对正文结构 |
| 06 | `cases.html` | 交付案例目录 | `/delivery` | 已有生产页面；待截图比对 |
| 07 | `case-detail.html` | 案例详情模板 | `/delivery/[slug]` | 动态详情路由已存在；待核对正文结构 |
| 08 | `resources.html` | 工具与资源目录 | `/resources` | 已有生产页面；待截图比对 |
| 09 | `resource-detail.html` | 资源详情模板 | `/resources/[slug]` | 动态详情路由已存在；待核对正文结构 |
| 10 | `community.html` | 开发者社区 | `/community` | 已有生产页面；待截图比对 |
| 11 | `community-submit.html` | 社区投稿 | `/community/submit` | 已有生产页面；待截图比对 |
| 12 | `dashboard.html` | 个人工作台 | `/dashboard` | 已有生产页面；待核对原型模块完整度 |
| 13 | `consulting.html` | 专家咨询 | `/consulting` | 已有生产页面；待核对双栏布局 |
| 14 | `consulting-request.html` | 会员加入/资料登记 | `/register` | 已有注册页面；待核对原型内容结构 |
| 15 | `about.html` | 关于 FDEhub | `/about` | 已有生产页面；待截图比对 |
| 16 | `design-system.html` | 设计系统可视化样例 | 作为设计参考，不属于普通业务路由 | 原型资产保留；规范以 Design System 文档为准 |

### 2.1 当前路由覆盖情况

已确认存在的主要生产路由：

- `/`
- `/academy`
- `/engineering`
- `/delivery`
- `/resources`
- `/community`
- `/community/submit`
- `/dashboard`
- `/consulting`
- `/register`
- `/about`
- `/login`

详情页面由 `src/app/[section]/[slug]/page.tsx` 统一承载，当前允许的内容分区包括 academy、engineering、delivery、resources、community。

**注意：** `/login` 是生产新增的认证页面，不在 16 个原型 HTML 清单中；`design-system.html` 是视觉规范展示资产，不应与业务功能页面混为一谈。

## 3. 唯一设计源与代码现状

| 资产 | 当前文件 | 约束 |
|---|---|---|
| 设计规范说明 | `prototype/DESIGN_SYSTEM.md` | 页面、组件、间距、字体、主题和响应式的统一契约 |
| 原型全局样式 | `prototype/assets/site.css` | 全站视觉样式唯一来源 |
| 原型交互 | `prototype/assets/site.js` | 原型演示交互参考；生产功能可替换实现但不能擅自删减交互意图 |
| 生产样式入口 | `src/app/prototype-design-system.css` | 应直接导入原型样式，不建立第二套全局样式 |
| 生产专属样式 | `src/app/globals.css` | 仅允许生产专属控件与状态样式，不得重定义全局品牌体系 |
| 生产还原规范 | `docs/17-design-system-production-parity.md` | 生产页面映射、中文后台要求和视觉验收流程 |

日间/夜间主题与 Logo 资产已存在：
- `prototype/assets/fdehub-logo-day.svg`
- `prototype/assets/fdehub-logo-night.svg`
- `prototype/assets/fdehub-logo.svg`
- `prototype/assets/fdehub-symbol.svg`

## 4. 已发现的重点核查项

以下是需要在视觉验收阶段逐一核对的风险点，不代表已经判定全部存在缺陷：

1. **页面内容密度：** 生产页是否保留原型全部区块、说明文字、卡片数量和区块顺序。
2. **首页 Hero：** 城市视觉、轨道装饰、标题换行、搜索框宽度和下方内容入口是否与当前原型一致。
3. **详情页：** 三类详情模板是否分别保留原型中的元信息、正文宽度、目录、风险说明、示例和操作入口。
4. **工作台：** 是否完整呈现会员资料、指标、收藏、最近浏览、投稿和咨询等原型分区；未接入的数据必须显示诚实空状态。
5. **表单页：** 咨询、投稿、注册页面是否保留原型双栏结构、说明侧栏、字段分组、校验和成功/错误反馈。
6. **日间/夜间：** 不仅检查背景色，还需检查 Logo、文字对比度、边框、表单、按钮、悬停和焦点状态。
7. **响应式：** 导航折叠、列数变化、卡片间距、表单顺序以及 320px 宽度下的横向溢出。
8. **后台中文：** 除 Payload 中文语言包外，还要逐个检查集合名称、字段标签、选项、状态、操作按钮、验证信息和帮助文案是否中文。

## 5. 视觉差异验收矩阵

每个页面必须在相同浏览器、字体加载完成、相同缩放比例和相同主题下截图对照。

| 视口 | 分辨率 | 主题 |
|---|---:|---|
| 桌面 | 1440 × 900 | 日间、夜间 |
| 平板 | 1024 × 768 | 日间、夜间 |
| 手机 | 390 × 844 | 日间、夜间 |

逐页验收项目：

- 页头高度、Logo 尺寸和位置、导航间距、激活状态
- Hero 高度、标题字号/换行、说明宽度、按钮位置
- 主内容版心、左右留白、区块顺序和垂直间距
- 栅格列数、卡片宽高、边框、圆角、内容密度
- 表单字段尺寸、标签位置、错误/成功反馈
- 页脚结构、内容和留白
- 日间/夜间主题切换后所有组件的可读性
- 移动端菜单、卡片重排、触控尺寸和横向溢出

每页记录：原型截图、生产截图、差异描述、严重程度、责任文件、修复提交、复测结果。视觉检查结果只能标记为：

- `待检查`
- `不通过`
- `修复中`
- `复测通过`

未完成同视口截图比对前，不得标记为“1:1 通过”。

## 6. 下一步执行顺序

1. 固定本次原型文件与资源基线，后续修改需保留可追溯提交。
2. 先做首页、知识中心、工程实践、案例、资源五个核心页面的截图基线。
3. 再完成社区、投稿、咨询、注册、工作台、关于和三类详情模板。
4. 每页先恢复布局和视觉，再接入/调整真实数据；禁止为了接数据而删减原型区块。
5. 完成桌面、平板、手机的日间/夜间回归后，才允许进入缺失业务模块扩展。

## 7. 当前阶段边界

本阶段不新增产品业务模块，不重写 CMS，不更换技术栈，不重新设计品牌。只做资产盘点、差异核验、设计规范落地和页面还原。管理后台继续使用 Payload CMS，并以简体中文作为唯一后台语言。
