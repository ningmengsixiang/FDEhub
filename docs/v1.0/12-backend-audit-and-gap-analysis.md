# 12｜后端现状审计与能力差距分析

版本：1.0.0｜审计基线：2026-12-08｜审计对象：仓库 main 分支当前实现

> 本文区分“代码已存在”“文档规划”“建议新增”。除非在当前代码中找到 Collection、Route、Hook 或 Migration 实现，否则不得将能力标记为已实现。

## 1. 审计结论

**结论：保留现有 Payload CMS + PostgreSQL 后端底座，扩展为三端统一业务 API；不建议重写后端。** 当前仓库已经有内容运营、会员注册与资料、社区投稿审核、工程资源和案例管理等能力，但尚不是完整的 FDEhub V1.0 移动社区后端。

| 层面 | 当前代码证据 | 判断 |
|---|---|---|
| Web 框架 | Next.js 16、React 19、TypeScript | 已存在 |
| CMS/API | Payload CMS 3.94.x | 已存在 |
| 数据库 | PostgreSQL Adapter、迁移目录 | 已存在 |
| 文件存储 | Payload S3 插件按环境变量启用；本地 Docker 使用卷 | 基础能力存在，生产配置未证实 |
| 内容管理 | Content、Playbooks、Cases、Resources | 已存在 |
| 会员账号 | Members Auth、邮箱验证、资料字段 | 已存在 |
| 后台账号 | Users Auth、后台角色 | 已存在 |
| 社区 | CommunityPosts 投稿、审核、公开列表/投稿接口 | 部分存在 |
| 课程/课时 | 未发现 Course、CourseSection、Lesson 集合 | 缺失 |
| 学习记录 | 未发现 Enrollment、LearningProgress 集合 | 缺失 |
| 评论/点赞/收藏/关注 | 未发现对应集合与完整 API | 缺失 |
| 工具目录 | Resources 可承载部分资源；未发现独立 Tool/Scenario/Solution 模型 | 部分存在，领域模型缺失 |
| 通知 | 未发现 Notification 集合与通知 API | 缺失 |
| 原生客户端会话 | 未发现 V1 自定义登录/刷新/设备会话完整 API | 需要专项设计与验证 |

## 2. 当前实现清单

### 2.1 Payload Collections

| Collection | 当前用途 | 对 V1.0 的处理 |
|---|---|---|
| Users | 后台工作人员账号、角色 | 保留，不与会员账号混用 |
| Members | 社区会员、邮箱验证、个人资料、账号状态 | 保留并扩展公开资料字段 |
| Content | 文章、动态资讯、专题页 | 保留；增加资讯细分类型和来源信息 |
| Playbooks | 工程实践指南 | 保留；可作为工具解决方案内容来源 |
| Cases | 交付案例，含授权和脱敏状态 | 保留 |
| Resources | 工程资源、Skill、模板、工具资源 | 保留；与独立工具目录建立关联 |
| CommunityPosts | 会员投稿、审核状态、正文 | 保留；补充互动与媒体关联 |
| Categories / Tags | 分类与标签 | 保留，增加跨领域使用规则 |
| Media | 图片/PDF/文本媒体 | 保留；补充视频资产与安全处理 |
| Inquiries / InquiryNotes | 商务咨询及跟进 | 保留，属于官网线索业务 |
| Subscribers | 邮件订阅 | 保留 |
| AuditLogs | 操作审计 | 保留并补充业务审计事件 |

### 2.2 当前 API 路由（已核实的代码）

- \`GET /api/v1/content\`：支持类型、关键词、分页，读取已发布资讯/文章。
- \`GET /api/v1/community/posts\`：读取公开投稿及当前会员自己的投稿。
- \`POST /api/v1/community/posts\`：校验会员身份、投稿字段、Origin、请求体大小与频率限制。
- \`POST /api/v1/members/register\`：邮箱注册，服务端校验同意条款，依赖 SMTP 发送验证邮件。
- \`GET/PATCH /api/v1/members/me\`：当前会员资料读取和更新。
- \`GET /api/v1/health\`：健康检查。
- 另有 cases、playbooks、resources、inquiries、subscriptions、admin 等 API 目录；具体端点以源码为准。

注意：Payload 自带 REST/GraphQL 能力不等于已经完成原生客户端契约。iOS/Android 不应直接依赖 CMS 内部 Collection 结构；所有对外能力必须通过受控的 /api/v1 业务接口。

## 3. 主要差距

### P0｜进入原生 App 开发前必须完成

1. **账号与会话契约**：确认 Payload Members Auth 与 iOS/Android 的登录、登出、设备会话、刷新、撤销策略。不能假设浏览器 Cookie 会话天然适用于原生客户端。
2. **课程领域模型**：增加 Course、CourseSection、Lesson、Enrollment、LearningProgress；明确视频、图文、外链三类课时的字段互斥校验。
3. **社区互动模型**：增加 Comment、Reaction、Bookmark、Follow；定义删除、审核、幂等、计数和隐私策略。
4. **统一公开 API**：为首页聚合、课程、课时、学习进度、工具目录、社区信息流提供稳定 API。
5. **媒体上传**：视频 MIME、大小、转码/播放、签名 URL、恶意文件扫描不能只靠 Media 字段配置。
6. **接口一致性**：现有接口错误结构与目标 OpenAPI 需统一；请求 ID、分页、时间格式、字段命名必须一致。

### P1｜V1.0 上线前完成

- 工具、工程场景、解决方案独立建模或确定复用 Resources/Playbooks 的映射。
- 通知中心（评论回复、审核结果、系统通知）。
- 全局搜索和内容推荐的基础规则。
- 举报、屏蔽、内容审核队列与用户封禁策略。
- 会员公开主页、专业方向、个人内容列表。
- S3 生产环境配置、对象访问权限、备份与恢复演练。

### P2｜后续版本

- 个人创作者/机构创作者入驻与组织权限。
- 第三方登录。
- 课程付费、订单、退款、分账（V1.0 明确不做）。
- 私信、群组、直播等未确认社交能力。

## 4. 关键实现风险与修正建议

| 风险 | 说明 | 修正要求 |
|---|---|---|
| CMS 与业务 API 混用 | 原生客户端直接访问 Payload 集合会暴露内部字段与权限细节 | 原生客户端只调用 /api/v1 业务 API |
| 用户身份混淆 | Users 是后台员工，Members 是社区会员 | 两个认证域继续分离；API 响应使用统一 Member DTO，不暴露后台 Users |
| 课程误用 Content | Content 当前仅 article/news/page | 新增独立课程实体，不把课程塞入富文本文章 |
| 社区投稿能力不足 | 现有帖子没有评论、互动、关注等领域模型 | 按互动关系表设计，所有关系加唯一约束 |
| 视频支持不足 | Media 当前 MIME 白名单没有视频类型 | 单独建设视频上传、处理、播放与安全策略 |
| 认证实现不一致 | 当前会员接口使用 Payload Auth；原生端 token/refresh 尚未核实 | 先做 iOS/Android 认证 Spike，再锁定方案 |
| 开发环境配置风险 | Compose 中包含本地开发口令，不能用于生产 | 生产密钥通过部署 Secret 注入；启动时强校验 |

## 5. 后端扩展原则

- 不重写 Payload CMS；Payload 负责内容运营、后台管理、基础持久化。
- 在 Next.js Route Handlers / Server 层提供统一业务 API，业务规则集中在可测试的 service 层。
- 会员端 API、后台管理 API、公开内容 API 分层。
- Collection Access 是最后一道授权边界；服务层仍需验证业务权限。
- 所有新增 Collection 必须同时提交字段定义、访问控制、索引/唯一约束、迁移、测试和 OpenAPI 更新。
- 对外 DTO 不直接透传 Payload Doc；禁止把密码、认证 token、内部审核备注、后台字段返回给普通会员。

## 6. 审计边界

本次为静态仓库代码审计，不连接生产数据库、不读取真实用户数据、不验证 SMTP/S3 运行态，也未执行构建或测试。因此，“生产可用”“迁移成功”“安全扫描已运行”等结论均未作出。下一步须在开发环境执行迁移、接口测试、认证验证和对象存储验证。
