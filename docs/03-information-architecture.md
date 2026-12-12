# 03｜信息架构与 Sitemap

## 1. 一级导航

FDEhub 的一级导航固定为四个入口：

1. 首页 Home：平台定位、精选内容、学习入口、社区入口和咨询 CTA。
2. 社区 Community：社区动态、会员主页、投稿、互动和内容治理。
3. 工具 Tools：知识内容、免费课程、工程实践、交付案例、工具与资源。
4. 我的 Me：登录/注册入口、个人资料、我的课程、学习记录、收藏、关注和我的投稿。

全局搜索在所有主页面可用。未登录访客在“我的”入口看到登录与邮箱注册；已登录会员进入个人工作台。咨询合作、关于、隐私政策和使用条款作为内容入口或页脚链接，不占用一级导航。

## 2. Sitemap

```text
/
├── /community
│   ├── /community/[slug]
│   ├── /community/members/[memberId]
│   ├── /community/submit
│   └── /community/members/[memberId]
├── /academy
│   ├── /academy/[slug]
│   └── /academy/courses/[courseId]
├── /engineering
│   └── /engineering/[slug]
├── /delivery
│   └── /delivery/[slug]
├── /resources
│   └── /resources/[slug]
├── /dashboard
│   ├── 个人资料
│   ├── 我的课程与学习记录
│   ├── 我的收藏与关注
│   └── 我的社区投稿
├── /consulting
├── /about
├── /login
├── /register
├── /forgot-password
├── /reset-password
├── /privacy
├── /terms
└── /admin (中文后台，受保护)
    ├── 内容与资源管理
    ├── 课程管理
    ├── 社区投稿与评论审核
    ├── 社区举报处理
    ├── 会员管理
    ├── 咨询工单与跟进记录
    └── 订阅与系统管理
```

## 3. 知识分类体系

- FDE Fundamentals：定义、职责、工作模式、能力模型。
- AI Engineering：LLM、RAG、Agent、MCP、Skills、评测。
- Full-stack Engineering：前后端、API、数据库、系统设计。
- Enterprise Integration：身份、权限、企业系统、遗留系统。
- Deployment & Infrastructure：容器、云、私有化部署、网络。
- Production Engineering：CI/CD、可观测性、可靠性、成本。
- Security & Governance：安全、隐私、数据治理、AI 治理。
- Project Delivery：需求发现、PoC、验收、采用、迭代。
- Career Development：技能路线、作品集、面试、职业发展。

分类是稳定的主题维度；标签用于跨分类描述技术栈、语言、云平台、难度和项目阶段。不要把每个关键词都建成分类。

## 4. 内容类型与导航关系

| 内容类型 | 主要入口 | 详情页重点 |
|---|---|---|
| Article | 工具 > 知识内容 | 观点、解释、教程、来源 |
| Playbook | 工具 > 工程实践 | 任务步骤、前置条件、验证、风险 |
| Case Study | 工具 > 交付案例 | 背景、方案、实施、结果、复盘、授权 |
| Resource | 工具 > 工具与资源 | 用途、版本、许可证、下载/外链 |
| Expert Profile | 社区 / 咨询合作 | 擅长领域、经历、服务范围、声明 |
| Event | 社区（后续扩展） | 时间、形式、报名、回放 |

## 5. URL 与 slug 规则

- 使用简短、稳定、可读的英文 slug；中文标题可配英文 slug。
- slug 创建后不随标题自动变化；修改时建立 301 重定向。
- URL 全小写，单词用连字符连接；避免日期、无意义 ID 和查询参数作为主要内容 URL。
- 所有内容详情提供 canonical。
- 多语言版本使用独立 locale 路径，例如 \`/en/knowledge/...\`，并建立 hreflang（上线双语后启用）。

## 6. 全站搜索体验

搜索入口常驻主导航；结果页支持内容类型、分类和标签过滤。默认按相关性排序，可选最新。结果摘要应突出命中语义，不将用户输入未经清洗地回显为 HTML。

## 7. 面包屑

首页 > 内容中心 > 分类 > 内容标题。结构化数据 BreadcrumbList 与页面实际路径一致。

## 8. 内链策略

每篇文章至少关联：所属分类、相关实践或案例（若存在）、相关资源（若存在）、作者、更新时间。避免为 SEO 人为生成大量低价值标签页。
