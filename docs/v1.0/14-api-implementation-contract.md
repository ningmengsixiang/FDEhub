# 14｜三端统一 API 实施契约

## 1. 架构边界

- iOS（Swift/SwiftUI）、Android（Kotlin/Jetpack Compose）、PC Web（Next.js）均调用同一业务 API。
- Payload Admin REST 仅供后台/服务端管理，不作为移动端公开契约。
- 路由层负责协议、认证解析、输入校验、响应编码；Service 层承载业务规则；Payload Collection Access 负责数据级授权；数据库约束负责并发一致性。
- 任何端不得自行推导权限、审核状态或学习完成状态。

## 2. 通用约定

| 项 | 约定 |
|---|---|
| Base URL | \`/api/v1\` |
| Content-Type | \`application/json; charset=utf-8\` |
| 时间 | UTC ISO 8601，客户端本地化显示 |
| ID | 不透明字符串；客户端不得依赖 Payload 内部 ID 类型 |
| 分页 | \`page\` 从 1 开始；\`pageSize\` 默认 20，最大 50 |
| 排序 | 仅开放白名单 sort 字段 |
| 搜索 | q 最大 100 字符，服务端限流 |
| 幂等 | 创建/互动写接口支持 Idempotency-Key 或天然幂等 PUT/DELETE |
| 请求追踪 | X-Request-ID；服务端无效时生成新 ID |
| 版本 | 破坏性变更升主版本或新路径，不静默改变字段语义 |

### 成功响应

\`\`\`json
{
  "data": {},
  "meta": {
    "requestId": "req_xxx",
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 0,
      "totalPages": 0,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
\`\`\`

无分页的写接口可省略 pagination。

### 错误响应

\`\`\`json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request fields are invalid.",
    "fields": { "title": ["Required"] },
    "requestId": "req_xxx"
  }
}
\`\`\`

不得向客户端暴露 Payload 错误堆栈、SQL、内部路径、认证 token 或敏感字段。

## 3. V1.0 端点清单

### 认证与会员

| 方法 | 路径 | 认证 | 说明 |
|---|---|---|---|
| POST | /auth/register | 否 | 邮箱注册，统一防枚举响应 |
| POST | /auth/verify-email | 否 | 一次性验证 token |
| POST | /auth/resend-verification | 否 | 限流重发 |
| POST | /auth/login | 否 | 邮箱密码登录 |
| POST | /auth/refresh | Access | 使用未过期 JWT 刷新访问令牌（Payload 3.94.2） |
| POST | /auth/logout | Access | 撤销当前设备会话 |

| POST | /auth/forgot-password | 否 | 忘记密码 |
| POST | /auth/reset-password | 否 | 重置密码 |
| GET | /me | Access | 当前会员资料 |
| PATCH | /me | Access | 更新本人资料 |
| GET | /users/{userId} | 可选 | 公开会员主页 |

### 首页、资讯与课程

| 方法 | 路径 | 认证 | 说明 |
|---|---|---|---|
| GET | /home | 可选 | 首页聚合：精选课程、行业资讯、工程实践 |
| GET | /news | 否 | 资讯列表，type=industry_news/engineering_practice |
| GET | /news/{slug} | 否 | 资讯详情 |
| GET | /articles/{slug} | 否 | 文章详情 |
| GET | /courses | 否 | 免费课程列表 |
| GET | /courses/{slug} | 否 | 课程详情及章节 |
| POST | /courses/{courseId}/enroll | Access | 免费加入学习 |
| GET | /learning/progress | Access | 当前用户学习进度 |
| PUT | /learning/lessons/{lessonId}/progress | Access | 幂等更新课时进度 |
| POST | /learning/lessons/{lessonId}/complete | Access | 完成课时 |

### 社区

| 方法 | 路径 | 认证 | 说明 |
|---|---|---|---|
| GET | /community/feed | 可选 | 推荐/关注/最新信息流 |
| POST | /community/posts | Access | 创建投稿，默认进入审核 |
| GET | /community/posts/{postId} | 可选 | 帖子详情 |
| PATCH | /community/posts/{postId} | Access | 编辑本人可编辑帖子 |
| DELETE | /community/posts/{postId} | Access | 软删除或进入审核处理 |
| GET | /community/posts/{postId}/comments | 可选 | 评论列表 |
| POST | /community/posts/{postId}/comments | Access | 发表评论 |
| DELETE | /comments/{commentId} | Access | 删除本人评论或管理员处理 |
| PUT/DELETE | /interactions/posts/{postId}/like | Access | 点赞/取消点赞 |
| PUT/DELETE | /interactions/posts/{postId}/bookmark | Access | 收藏/取消收藏 |
| PUT/DELETE | /users/{userId}/follow | Access | 关注/取消关注 |
| POST | /reports | Access | 举报帖子、评论或会员 |

### 工具、搜索与通知

| 方法 | 路径 | 认证 | 说明 |
|---|---|---|---|
| GET | /tools | 否 | 工具目录 |
| GET | /tools/{slug} | 否 | 工具详情 |
| GET | /scenarios | 否 | 工程场景目录 |
| GET | /scenarios/{slug} | 否 | 场景详情 |
| GET | /solutions | 否 | 解决方案列表 |
| GET | /solutions/{slug} | 否 | 解决方案详情 |
| GET | /search | 可选 | 全局搜索 |
| GET | /notifications | Access | 通知列表 |
| PATCH | /notifications/{id} | Access | 标记已读 |
| POST | /uploads/presign | Access | 获取短时上传凭证 |
| POST | /uploads/complete | Access | 完成上传并进入扫描/处理 |

## 4. 核心 DTO

### MemberSummary

\`\`\`json
{
  "id": "mem_xxx",
  "displayName": "工程师",
  "avatarUrl": "https://cdn.example/avatar.webp",
  "jobTitle": "Forward Deployed Engineer",
  "focusAreas": ["agent", "integration"]
}
\`\`\`

公开 DTO 不包含 email、账号风控字段、条款时间或内部审核信息。

### CourseCard

\`\`\`json
{
  "id": "course_xxx",
  "slug": "agent-engineering",
  "title": "Agent 工程实践",
  "summary": "课程简介",
  "coverUrl": "https://cdn.example/course.webp",
  "difficulty": "intermediate",
  "estimatedMinutes": 180,
  "free": true,
  "lessonCount": 12,
  "enrolled": false,
  "progressPercent": 0
}
\`\`\`

### Lesson

\`\`\`json
{
  "id": "lesson_xxx",
  "title": "第一课",
  "type": "video",
  "durationSeconds": 600,
  "isPreview": false,
  "content": {
    "playbackUrl": "https://signed.example/manifest.m3u8",
    "expiresAt": "2026-12-08T12:00:00Z"
  }
}
\`\`\`

content 根据 type 返回单一内容分支：video / rich_text / external_link，不返回其他分支字段。

### CommunityPostCard

\`\`\`json
{
  "id": "post_xxx",
  "postType": "practice",
  "title": "实践复盘",
  "summary": "摘要",
  "media": [],
  "author": { "id": "mem_xxx", "displayName": "工程师" },
  "publishedAt": "2026-12-08T08:00:00Z",
  "counts": { "likes": 0, "comments": 0 },
  "viewerState": { "liked": false, "bookmarked": false, "followingAuthor": false }
}
\`\`\`

viewerState 由服务端按当前身份计算；匿名访问时返回 false，不暴露其他用户隐私。

## 5. 认证适配要求

- 已在 Phase A 适配 Payload Members Auth：登录、邮箱验证、JWT refresh-token、当前 session logout；原生客户端仍须完成真机验证。
- 当前登录/刷新接口的返回 DTO 使用统一 `data/meta` 封装。
- 若 Payload 现有能力无法满足 refresh token 轮换、设备撤销与重放检测，则实现独立 DeviceSessions，不得自创未经验证的 JWT 逻辑。
- iOS 使用 Keychain；Android 使用 Keystore-backed encrypted storage；Web 使用 HttpOnly Secure SameSite Cookie。
- 当前 Payload 3.94.2 使用 7 天 JWT + Sessions；刷新要求当前 JWT 尚未过期。Payload 版本升级/独立会话轮换方案完成前，不宣称支持过期 refresh token 轮换。
- 请求头格式为 `Authorization: JWT <token>`。登出撤销当前 session。
- 邮箱验证前限制发帖、评论、关注等写操作。
- 登录、注册、验证、重置密码均限流；对外统一响应避免账号枚举。

## 6. 业务一致性

- 所有写操作必须先鉴权，再校验资源归属和状态。
- CommunityPost 创建成功后进入 in_review；只有审核人员能发布。
- 课程只有 published 且 free=true 才能加入学习。
- 学习进度以服务端验证的课时 ID 和用户 ID 为准，客户端总进度不可直接写入。
- 点赞/收藏/关注 PUT 为“确保存在”，DELETE 为“确保不存在”，重复请求结果一致。
- 帖子删除采用软删除，保留审计与评论上下文。
- 上传对象必须绑定当前用户和一次性上传凭证；不可直接信任客户端提交的 object key。

## 7. OpenAPI 维护

\`openapi.yaml\` 是三端代码生成与契约测试的唯一接口源。每次新增/修改 Route Handler 必须同一提交更新 OpenAPI，并通过 lint、schema validation 和 contract tests。Swift 使用 OpenAPI Generator 生成 DTO/客户端骨架后再封装 URLSession；Android 使用 Kotlin 生成客户端后封装 Retrofit/Ktor；PC 使用 TypeScript 类型生成。禁止三端各自手写互不一致的 DTO。
