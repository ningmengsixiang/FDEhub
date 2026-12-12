# 13｜V1.0 统一领域模型与数据库落地方案

## 1. 建模原则

1. 统一业务身份：三端使用同一 Member 身份；后台 Users 独立。
2. 内容与互动分离：内容实体不内嵌评论、点赞、收藏数组。
3. 内容运营与用户行为分离：编辑团队管理的内容与会员创作的帖子走不同审核策略。
4. V1.0 免费：课程实体明确免费，不建立订单、支付、退款表。
5. 可扩展但不提前建设：创作者/机构保留归属字段的扩展空间，V1.0 不开放自助入驻。
6. 可审计：关键状态变化记录 actor、action、target、reason、requestId。

## 2. 目标实体与归属

### 2.1 账号与身份

**Members（复用现有 Collection）**
- id、email（唯一，认证字段）、displayName、avatar、bio、jobTitle
- focusAreas[]、location（可选）、websiteUrl（可选）
- status：active / suspended
- emailVerified（由 Payload Auth 管理）
- termsAcceptedAt、createdAt、updatedAt

**Users（复用现有后台 Collection）**
- 仅后台编辑、审核、发布、管理员账号。
- 不作为 App 用户，不参与社区作者展示。

**DeviceSessions（新增或采用受控 Token Session Store）**
- member、deviceId、platform(web/ios/android)、refreshTokenHash、expiresAt、lastUsedAt、revokedAt
- refresh token 轮换时原子更新；检测重放时撤销对应 token family。
- 若 Payload Auth 无法安全支持原生端 token 轮换，采用独立会话表；禁止明文存储 refresh token。

### 2.2 内容与课程

**Content（复用现有）**
- 文章、资讯、专题页；保留 Lexical 富文本、封面、分类、标签、作者、审核状态、发布时间。
- 增加 articleType：industry_news / engineering_practice / editorial。
- 增加 sourceName、sourceUrl、sourcePublishedAt、attribution、licenseNote。
- 区分原创、转载、编译/整理；转载必须有授权/来源信息。
- 不再承载课程课时结构。

**Courses（新增）**
- title、slug、summary、coverImage、learningObjectives[]、difficulty、estimatedMinutes
- providerType：fdehub / partner_link；providerName、providerUrl
- instructorName、instructorBio、category、tags
- status：draft / in_review / published / archived
- publishedAt、isFeatured、free（V1.0 固定 true）
- source/rights metadata：版权方、授权范围、有效期、署名要求
- 对外详情仅返回已发布课程；外链课程必须校验 HTTPS 和目标域名策略。

**CourseSections（新增）**
- course、title、description、sortOrder、timestamps
- 章节排序唯一性可在服务层校验；删除章节前检查是否存在学习记录。

**Lessons（新增）**
- section、title、summary、sortOrder、durationSeconds
- type：video / rich_text / external_link
- videoAsset（仅 video）、richText（仅 rich_text）、externalUrl（仅 external_link）
- isPreview、status、timestamps
- 互斥字段必须在服务层校验；外链仅允许 HTTPS；视频不把永久存储地址暴露给客户端。

**Enrollments（新增）**
- member、course、enrolledAt、status：active / completed / withdrawn
- member + course 唯一；免费课程加入学习不触发支付。

**LearningProgress（新增）**
- member、lesson、positionSeconds、progressPercent、completedAt、lastClientUpdatedAt、revision
- member + lesson 唯一；百分比 0–100；完成后不可因旧设备同步而退回未完成。
- 课程总体进度按有效课时汇总计算，不将客户端传入的总进度作为可信来源。

### 2.3 社区

**CommunityPosts（复用现有）**
- author 仍关联 Members；保留 postType、title、topic、summary、body、status、publishedAt、moderationNote。
- 新增 media[]（关联 Media）、visibility（public / followers / private；V1.0 默认 public，可按产品确认缩减）、editedAt、deletedAt。
- 作者只能修改本人允许修改的草稿/退回稿；已发布内容修改应重新审核。
- moderationNote 只对作者本人和审核人员可见。

**Comments（新增）**
- targetType：community_post；targetId、author、parent（可空）、body、status、deletedAt
- V1.0 暂不开放评论嵌套超过一级回复；删除父评论时保留子评论占位或按规则软删除。
- 评论发布、删除、审核均校验帖子状态和作者权限。

**Reactions（新增）**
- member、targetType、targetId、reactionType（V1.0 like）
- 唯一约束：member + targetType + targetId + reactionType。
- 通过事务更新/重算计数；禁止重复点赞。

**Bookmarks（新增）**
- member、targetType、targetId、createdAt
- 唯一约束：member + targetType + targetId；支持课程、文章、帖子、工具。

**Follows（新增）**
- follower（Member）、followed（Member）、createdAt
- 唯一约束：follower + followed；禁止自己关注自己；封禁账号不可发起关注。

**Reports（新增）**
- reporter、targetType、targetId、reason、description、status、reviewer、reviewNote、resolvedAt
- 防止重复恶意举报；举报内容仅本人和审核人员可见。

### 2.4 工具板块

V1.0 采用可运营的独立目录，不以简单外链列表代替产品信息。

**Tools（新增，或经 ADR 决定复用 Resources）**
- name、slug、logo、summary、description、websiteUrl
- toolCategory、pricingModel、deploymentType、supportedPlatforms
- licenseStatus、securityStatus、maintenanceStatus
- scenarios[]、pros[]、cons[]、alternatives[]、relatedPlaybooks[]
- editorialStatus、publishedAt、sortOrder

**EngineeringScenarios（新增）**
- name、slug、description、workflowStage、tags、sortOrder、isActive。

**Solutions（新增）**
- title、slug、scenario、problem、prerequisites[]、steps[]、verification、risks[]、relatedTools[]、author、status。
- Playbooks 可映射为解决方案内容；迁移前不得重复创建相同内容。

**Resources（复用现有）**
- 保留模板、Skill、检查清单、技术文档、许可证审核与安全状态。
- 与 Tools、Solutions 建立关系，不复制资源文件元数据。

### 2.5 通知与审计

**Notifications（新增）**
- recipient、type、title、body、targetType、targetId、readAt、createdAt。
- V1.0 类型：post_approved、post_revision_requested、comment_reply、system_announcement。
- 通知由服务端事件触发；客户端只读和标记已读。

**AuditLogs（复用现有）**
- 保留后台审计；补充 member actor、业务 requestId、状态变更前后摘要（脱敏）、reason。
- 不记录密码、验证码、refresh token、完整个人隐私内容。

## 3. 关系简图

\`\`\`mermaid
erDiagram
  MEMBERS ||--o{ COMMUNITY_POSTS : authors
  MEMBERS ||--o{ COMMENTS : writes
  COMMUNITY_POSTS ||--o{ COMMENTS : has
  MEMBERS ||--o{ REACTIONS : reacts
  MEMBERS ||--o{ BOOKMARKS : saves
  MEMBERS ||--o{ FOLLOWS : follows
  MEMBERS ||--o{ ENROLLMENTS : enrolls
  COURSES ||--o{ COURSE_SECTIONS : contains
  COURSE_SECTIONS ||--o{ LESSONS : contains
  MEMBERS ||--o{ LEARNING_PROGRESS : tracks
  LESSONS ||--o{ LEARNING_PROGRESS : progress
  MEMBERS ||--o{ NOTIFICATIONS : receives
  TOOLS }o--o{ ENGINEERING_SCENARIOS : supports
  SOLUTIONS }o--o{ TOOLS : recommends
\`\`\`

## 4. 索引与约束

| 实体 | 必须约束/索引 |
|---|---|
| Members | email unique；status + createdAt |
| Content | slug unique；editorialStatus + publishedAt；contentType + publishedAt |
| Courses | slug unique；status + publishedAt；free 固定 true |
| CourseSections | course + sortOrder |
| Lessons | section + sortOrder；type |
| Enrollments | member + course unique；course + enrolledAt |
| LearningProgress | member + lesson unique；member + updatedAt |
| CommunityPosts | slug unique；status + publishedAt；author + createdAt |
| Comments | targetType + targetId + createdAt；parent |
| Reactions | member + targetType + targetId + reactionType unique |
| Bookmarks | member + targetType + targetId unique；member + createdAt |
| Follows | follower + followed unique；followed + createdAt |
| Notifications | recipient + readAt + createdAt |
| Tools | slug unique；editorialStatus + publishedAt |
| Reports | status + createdAt；targetType + targetId |

Payload Collection 的关系字段不一定自动满足所有复合唯一约束。复合唯一约束应通过数据库 migration 明确建立，并补充并发测试；不能只依赖前端禁用按钮。

## 5. 内容发布状态机

- 编辑人员创建草稿：draft。
- 提交审核：in_review。
- 审核退回：revision_requested。
- 审核通过：approved。
- 发布人员发布：published，写入 publishedAt。
- 下线：archived。
- CommunityPosts 会员投稿创建后直接进入 in_review；会员不可自行设置 published。
- 对外查询必须同时过滤发布状态、发布时间和可见性。

## 6. 文件与视频资产

- 图片：沿用 Media，新增文件大小、哈希、扫描状态与上传者校验。
- 视频：建立 VideoAssets（或扩展 Media 并保持清晰字段），记录 originalObjectKey、playbackManifestKey、duration、width、height、transcodeStatus、scanStatus。
- 对象存储必须私有；播放地址由服务端生成短时签名 URL。
- 不信任客户端 MIME；服务端检查文件签名、扩展名、大小、哈希和病毒扫描结果。
- 未通过扫描或转码失败的资产不得关联到已发布课程。

## 7. 迁移顺序

1. 新增字段与索引，不破坏旧 Collection。
2. 新增 Courses、CourseSections、Lessons。
3. 新增 Enrollments、LearningProgress。
4. 新增 Comments、Reactions、Bookmarks、Follows、Reports。
5. 新增 Tools、EngineeringScenarios、Solutions（先确认与 Resources/Playbooks 的复用边界）。
6. 新增 Notifications、VideoAssets。
7. 为每个 migration 提供 down 回滚策略；生产环境采用备份后迁移，不自动删除旧数据。

## 8. 不纳入 V1.0

支付、订单、退款、分账、创作者自助入驻、机构工作空间、私信、直播和第三方登录均不进入本次数据库迁移。
