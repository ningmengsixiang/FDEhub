# FDEhub 设计规范与生产还原标准

**版本：** 1.0  
**生效日期：** 2026-12-07  
**适用范围：** 全部 FDEhub Web 页面、未来模块及品牌相关页面

## 1. 总原则：先还原，再扩展

原型是生产页面的唯一视觉基准。当前阶段要让既有页面结构、内容区块、视觉样式、主题和交互与原型一致。未经产品明确决定，不得删除区块、缩短页面、替换布局或重新设计。业务能力尚未接入时，用诚实的空状态替代假数据，但不能因此把整页改成简单卡片列表。

## 2. 唯一设计源

| 文件 | 职责 |
|---|---|
| `prototype/DESIGN_SYSTEM.md` | 规范说明与组件契约 |
| `prototype/assets/site.css` | 颜色、字体、布局、组件、日夜主题和响应式的唯一样式源 |
| `prototype/assets/site.js` | 原型演示交互 |
| `src/app/prototype-design-system.css` | 生产样式入口，直接导入原型 CSS |
| `src/app/globals.css` | 生产专属表单和数据状态，不得重定义全局设计 |
| `prototype/design-system.html` | 视觉规范展示和走查参考 |

禁止复制一份 Token、另写页头/页脚/卡片样式，或者在 `globals.css` 建立第二套全局体系。所有全局视觉修改先落在 prototype 设计源，再由生产页面继承。

## 3. 品牌与主题 Token

### 夜间主题

| 语义 | Token | 数值 |
|---|---|---|
| 页面背景 | `--fde-bg` | `#08090B` |
| 一级表面 | `--fde-surface-1` | `#101114` |
| 二级表面 | `--fde-surface-2` | `#17181B` |
| 三级表面 | `--fde-surface-3` | `#202125` |
| 标准描边 | `--fde-line` | `#2B2C30` |
| 强调描边 | `--fde-line-strong` | `#51483F` |
| 品牌强调色 | `--fde-accent` | `#FF9500` |
| 次强调色 | `--fde-accent-soft` | `#FFB86B` |
| 主文字 | `--fde-text` | `#F3F3F5` |
| 次级文字 | `--fde-text-secondary` | `#B7B7BF` |
| 弱化文字 | `--fde-text-muted` | `#85858E` |

### 日间主题

| 语义 | Token | 数值 |
|---|---|---|
| 页面背景 | `--fde-bg` | `#F5F1EA` |
| 一级表面 | `--fde-surface-1` | `#F0E8DE` |
| 二级表面 | `--fde-surface-2` | `#FFFDF9` |
| 三级表面 | `--fde-surface-3` | `#F2EAE0` |
| 标准描边 | `--fde-line` | `#DDD1C4` |
| 强调描边 | `--fde-line-strong` | `#BFB2A4` |
| 品牌强调色 | `--fde-accent` | `#B65D00` |
| 次强调色 | `--fde-accent-soft` | `#9D4D00` |
| 主文字 | `--fde-text` | `#201B16` |
| 次级文字 | `--fde-text-secondary` | `#655B50` |
| 弱化文字 | `--fde-text-muted` | `#81766B` |

字体：英文 Roboto，中文 Noto Sans SC。版心 1440 px；左右留白桌面 64 px、平板 36 px、手机 28 px；基础间距 8 px；页头桌面 72 px / 手机 62 px；卡片圆角 16 px、面板 18 px、控件 10 px。

## 4. 生产路由与原型映射

| 生产路由 | 原型页面 | 必须还原的结构 |
|---|---|---|
| `/` | `prototype/index.html` | 首页 Hero/搜索、六个产品入口、精选内容、最新动态、工作台、四阶段交付闭环、加入 Banner |
| `/academy` | `prototype/knowledge.html` | Hero、搜索、分类筛选、精选知识网格、CTA |
| `/engineering` | `prototype/playbooks.html` | Hero、交付生命周期、搜索筛选、实践指南网格、CTA |
| `/delivery` | `prototype/cases.html` | Hero、案例搜索筛选、案例卡片、案例说明、CTA |
| `/resources` | `prototype/resources.html` | Hero、资源搜索筛选、资源网格、CTA |
| `/community` | `prototype/community.html` | 社区介绍卡、话题、动态列表、CTA |
| `/consulting` | `prototype/consulting.html` | Hero、双栏咨询介绍与申请表 |
| `/community/submit` | `prototype/community-submit.html` | 面包屑 Hero、投稿规范、双栏投稿表单 |
| `/register` | `prototype/consulting-request.html` | 会员 Hero、价值说明与会员申请表 |
| `/dashboard` | `prototype/dashboard.html` | 工作台 Hero、会员资料、指标、收藏/浏览/投稿/咨询区 |
| `/about` | `prototype/about.html` | 关于 Hero、使命、原则、交付闭环、CTA |
| 详情路由 | `case-detail.html` / `playbook-detail.html` / `resource-detail.html` | 详情页头、元信息、正文、风险说明与返回入口 |
| `/login` | 会员表单模板 | 与注册页一致的页头、表单、主题和响应式规范 |

原型与生产的数据来源可以不同，但页面信息层级、区块数量和顺序、主要列结构、视觉比例及交互意图必须一致。

## 5. 组件要求

- 页头固定使用 `.cyber-header`：品牌 Logo、主导航、激活状态、主题切换、工作台和加入入口。
- 首页使用 `.cyber-hero` 和原型城市/轨道装饰，不允许降级为普通标题加文字。
- 二级页使用 `.page-hero`、`.wrap`、`.section`，保留 eyebrow、标题、说明和面包屑层级。
- 内容卡片复用 `.content-card`，按原型对应页面选择两列、三列或四列，不得把所有页面强制统一成一种列表。
- 双栏表单页保留说明侧栏和表单卡片，表单需要真实验证、加载、成功和错误状态。
- 页脚统一使用 `.cyber-footer`，保持原型 Logo、导航和社交链接布局。
- 生产专属控件必须支持日间与夜间主题，并遵守字体、圆角、间距及颜色 Token。
- 尚未接入的工作台数据必须明确标注“尚未接入”，不可显示虚构收藏数、浏览数或活动记录。

## 6. 中文管理后台

Payload 后台只启用简体中文语言包，默认回退语言为 `zh`。Collection 名称、导航分组、字段名称、枚举选项、审核状态和主要帮助说明均使用中文。内部字段名、API 值、数据库字段和 URL slug 可保留英文，避免破坏兼容性。中文化不得改变原有 RBAC、审核、隐私和安全规则。

后台验收要检查登录、集合导航、数据列表、创建、编辑、搜索筛选、审核、媒体上传和错误提示。后台操作人员不应被迫理解英文业务字段。

## 7. 视觉验收标准

原型和生产必须使用同一浏览器引擎、相同字体加载、视口、设备缩放和主题截图。

| 设备 | 视口 |
|---|---:|
| 桌面 | 1440 × 900 |
| 平板 | 1024 × 768 |
| 手机 | 390 × 844 |

每页逐项比对页头和 Logo、导航间距、Hero 高度与标题换行、版心、区块顺序、列数、卡片尺寸与留白、表单控件、按钮对齐、页脚和移动端菜单。日间与夜间都必须检查，手机端不得产生横向滚动。

**颜色相似不等于一比一。** 页面结构、尺寸、间距、信息密度或交互明显不同，均视为未通过。任何视觉偏差必须在变更说明里注明，并取得产品确认。

## 8. 开发与验收流程

1. 开发前先查看对应原型 HTML 和本规范。
2. 按原型恢复完整区块和布局，再接入 CMS/API 数据。
3. 优先复用原型 CSS 类和组件，不要为单页创造新的通用样式体系。
4. 新业务逻辑可以替换演示交互，但不能无声删除原型已有操作。
5. 自定义生产样式限定在专属组件，不得覆盖全局品牌规范。
6. 完成桌面、平板、手机以及日间、夜间走查。
7. 跑 lint、typecheck、单元测试和 Playwright 浏览器测试。
8. 新模块另行排期；当前阶段不能用扩展模块替代现有页面还原。

## 9. 当前阶段范围

本阶段只聚焦三个目标：既有原型页面的一比一还原、唯一设计规范的固化、管理后台中文化。收藏体系、行为分析、项目协作、完整 CRM 等后续业务能力不在本阶段扩展范围内。