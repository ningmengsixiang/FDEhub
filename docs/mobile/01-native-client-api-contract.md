# FDEhub 原生移动端接入规范（V1.0）

- **适用范围：** 原生 iOS、原生 Android、HarmonyOS NEXT 客户端
- **产品版本：** V1.0
- **API 基线：** `/api/v1`
- **状态：** 三类原生工程均已进入开发分支；本规范用于统一 API 契约和联调，CI 构建不代表真机验收或商店交付。

## 1. 客户端交付边界

V1.0 客户端包含响应式 Web、原生 iOS、原生 Android 和 HarmonyOS NEXT。三端共用同一会员体系、课程/社区数据和版本化服务端 API；不得各自建立独立会员身份或复制业务数据库。

原生客户端仅调用服务端公开 API，不直接连接 PostgreSQL、Payload CMS 或对象存储私有凭证。所有权限和业务状态以服务端校验结果为准。

推荐平台实现基线：
- iOS：Swift + SwiftUI，网络访问使用系统 URLSession。
- Android：Kotlin + Jetpack Compose，使用平台兼容的 HTTPS 客户端。
- HarmonyOS NEXT：ArkTS + ArkUI Stage 模型，不使用 WebView 套壳。
- 具体 Xcode、Android Gradle Plugin、SDK 和依赖版本需在各自应用工程创建时锁定，并通过 CI 构建验证。

## 2. 身份认证与令牌

### 2.1 登录

请求：

```http
POST /api/v1/auth/login
Content-Type: application/json

{"email":"member@example.com","password":"<member password>"}
```

登录成功响应包含 `accessToken`、`tokenType: "JWT"`、`expiresAt` 和最小化会员资料。服务端同时可能设置 Web HttpOnly Cookie；原生客户端不得依赖 Cookie 作为唯一身份凭据。

后续需要会员身份的 API 使用：

```http
Authorization: JWT <accessToken>
```

当前服务端 `getMemberAuthorization` 优先读取 Authorization 头，其次才读取 Web Cookie。不要把会员令牌写入普通偏好设置、日志、崩溃报告、剪贴板或分析事件。

### 2.2 注册、邮箱验证与密码找回

- 注册：`POST /api/v1/members/register`，字段为 `email`、`password`、`displayName`、`acceptedTerms: true`。客户端须校验密码 12–128 位、显示名称 2–80 字、两次密码一致，并要求用户主动同意条款。
- 注册接口返回 202 仅代表受理，不代表账号已激活；客户端不得自动登录，必须完成邮件验证。
- 邮箱验证：`POST /api/v1/auth/verify-email`，提交邮件中的一次性令牌；验证成功后使用邮箱密码登录。
- 找回密码：`POST /api/v1/auth/forgot-password`，必须展示服务端统一响应，不得判断或泄露邮箱是否存在。
- 重置密码：`POST /api/v1/auth/reset-password`，提交一次性令牌和新密码；完成后按服务端策略重新登录。
- 邮箱验证邮件通过 `NEXT_PUBLIC_SITE_URL` 生成站点 HTTPS 链接 `/verify-email?token=...`；密码重置邮件生成 `/reset-password?token=...`。Web 页面会读取一次性令牌并调用对应 API，且在提交后清理地址栏中的 token。
- 原生客户端目前仍支持手动粘贴验证/重置令牌；iOS Universal Links、Android App Links、HarmonyOS App Linking 尚未配置正式域名关联文件与三端 URI 路由。未完成域名所有权验证和真机邮件点击验收前，不得把邮件链接改成自定义 scheme，也不得宣称邮件可自动唤起原生 App。

### 2.3 安全存储

- iOS：使用 Keychain 保存访问令牌；不得存入 UserDefaults。
- HarmonyOS NEXT：使用 Asset Store Kit 的安全资产存储保存令牌。
- Android：使用 Android Keystore 保护本地密钥材料，并将令牌存于受保护的应用私有存储；不得明文写入普通偏好或日志。
- 退出登录、账号停用、令牌失效或用户主动清除数据时，删除本地令牌。
- HTTPS 为强制要求；客户端不得允许明文 HTTP 作为生产 API 地址。
- 不在移动端内置服务端密钥、Payload Secret、Upstash 凭证、SMTP 或 S3 凭证。

### 2.4 刷新、退出和过期

- 刷新：`POST /api/v1/auth/refresh`，携带 `Authorization: JWT <accessToken>`；成功后以响应中的新令牌和到期时间替换旧令牌。
- 退出：`POST /api/v1/auth/logout`；完成后清除本地凭据，不保留可重用令牌。
- 收到 401 / `AUTH_SESSION_EXPIRED` 时尝试一次刷新；刷新失败则清除会话并引导重新登录，不能无限循环刷新。
- 收到 403 时视为业务权限或账号状态问题，不应简单按网络错误重试。
- 原生 API 请求通常不带浏览器 Origin / Fetch Metadata；服务端必须仍然校验 JWT、会员状态、请求体、权限和共享限流。

## 3. V1.0 主要 API 能力

以下为当前 Web API 路由树中已存在的接口分组；每项功能开发前仍应对照对应 route、OpenAPI 与测试确认完整字段及状态码。

| 业务域 | API 路径 | 移动端用途 |
|---|---|---|
| 健康检查 | `GET /api/v1/health`、`GET /api/v1/ready` | 存活检查与 PostgreSQL 就绪检查，不作为会员认证依据 |
| 会员 | `POST /api/v1/members/register` | 邮箱注册 |
| 会员 | `POST /api/v1/auth/verify-email` | 邮箱验证 |
| 会员 | `POST /api/v1/auth/login`、`logout`、`refresh` | 登录与会话 |
| 会员 | `POST /api/v1/auth/forgot-password`、`reset-password` | 密码找回与重置 |
| 会员 | `GET/PATCH /api/v1/members/me` | 个人资料 |
| 课程 | `GET /api/v1/courses`、`GET /api/v1/courses/{courseId}` | 课程目录与详情 |
| 课程 | `POST /api/v1/courses/{courseId}/enroll` | 免费报名 |
| 课程 | `GET /api/v1/me/courses` | 我的课程 |
| 学习 | `GET/PUT /api/v1/courses/{courseId}/lessons/{lessonId}/progress` | 查询与更新视频学习进度（PUT） |
| 学习 | `POST /api/v1/courses/{courseId}/lessons/{lessonId}/complete` | 标记课时完成 |
| 社区 | `GET/POST /api/v1/community/posts` | 动态列表、投稿 |
| 社区 | `GET /api/v1/community/posts/{postId}` | 按 ID 或 slug 读取帖子正文；仅公开已到发布时间的帖子，作者本人可读取自己的未发布投稿 |
| 社区 | `GET/POST/DELETE /api/v1/community/posts/{postId}/like` | 点赞状态 |
| 社区 | `GET/POST /api/v1/community/posts/{postId}/comments` | 评论与评论列表 |
| 社区 | `DELETE /api/v1/community/comments/{commentId}` | 撤回自己的待审核评论 |
| 社区 | `POST /api/v1/community/reports` | 举报公开内容 |
| 社区 | `GET/POST/DELETE /api/v1/community/members/{memberId}/follow` | 公开会员资料和关注关系 |
| 个人中心 | `GET/POST/DELETE /api/v1/me/bookmarks` | 查询、添加、取消收藏 |
| 个人中心 | `GET /api/v1/me/follows` | 当前会员关注关系列表 |
| 个人中心 | `GET/POST/DELETE /api/v1/me/recent-views` | 查询、记录、清理浏览记录 |
| 个人中心 | `GET /api/v1/me/community-posts`、`GET/PATCH /api/v1/me/community-posts/{postId}` | 我的投稿及可编辑草稿/退修投稿 |
| 内容 | `GET /api/v1/content`、`/api/v1/playbooks`、`/api/v1/cases`、`/api/v1/resources` | 工具与知识内容 |
| 咨询 | `POST /api/v1/inquiries`、`GET /api/v1/me/inquiries` | 咨询申请与个人申请状态 |
| 订阅 | `POST /api/v1/subscriptions` | 邮箱订阅 |

## 4. 课程产品规则

- V1.0 全部课程免费；客户端不显示购买、价格、支付、结账、订单或付费解锁入口。
- 支持视频、图文和外部课程链接三种课时类型。
- 会员报名后可跨设备同步课时进度和完成状态。
- 网络重试时，报名、进度与完成操作必须幂等，避免重复数据。
- 视频播放进度通过 `PUT /api/v1/courses/{courseId}/lessons/{lessonId}/progress` 节流上传；通过 GET 读取上次进度，在退出页面、切换课时和应用进入后台时提交最后有效进度。
- 外部课程链接须清晰提示即将离开 FDEhub，不得伪装为站内播放器。

## 5. 社区与内容安全规则

- 未登录用户只读取公开会员资料和已发布帖子、已审核评论。
- 推荐动态和关注动态均不得返回待审核/拒绝/已隐藏内容。
- 评论默认待审核；仅作者本人可以查看自己待审核评论。
- 会员只能撤回自己的待审核评论；不能通过客户端参数指定他人的会员 ID 作为操作者。
- 所有社区写入必须在服务端完成权限、来源/请求安全、输入校验和 Redis 共享限流；原生客户端不负责替代服务端安全控制。
- 举报记录不能向普通会员公开。
- 会员资料返回前应执行字段白名单，不得包含邮箱验证标记、密码信息、认证 token 或管理员备注。

## 6. API 响应与客户端网络层

- 统一使用 JSON；默认请求体 `Content-Type: application/json`。
- 标准成功结构：`{ data, meta: { requestId, ... } }`；标准错误结构：`{ error: { code, message, fields?, requestId } }`。
- 服务端通过 `X-Request-ID` 返回本次请求标识；客户端可传入安全字符集内的 `X-Request-ID`，用于联调和故障排查。不要将完整令牌、密码、咨询正文写入日志。
- 个别历史端点（例如订阅）目前存在独立响应 envelope；联调时必须以实际路由与 OpenAPI 为准，统一 API 层应兼容并逐步收敛；不能假定所有旧端点已完全统一。
- 客户端统一处理 HTTP 状态、业务错误码、超时、断网和重试策略。
- 429 遵循 `Retry-After`，指数退避并加入随机抖动；不可无条件自动重试所有 POST。
- 503 / `RATE_LIMIT_UNAVAILABLE` 必须向用户显示可恢复错误，不得绕过限流改用客户端本地计数。
- 客户端附带唯一 request/correlation ID（如 API 层支持），日志不得记录密码、完整令牌、完整邮箱或咨询正文。
- 列表使用服务端分页；客户端不得在本地将分页总数当作已知全量数据。

## 7. 版本、环境和联调

每个客户端至少配置 Development、Staging、Production 三套环境：
- API Base URL 通过构建配置注入，不硬编码开发机地址。
- Production 只连接 HTTPS 正式域名；staging 与 production 的数据、令牌和存储必须隔离。
- API 破坏性变更必须升级版本或保持向后兼容，不能要求已发布旧版本同步更新。
- OpenAPI 文档和集成测试应作为客户端联调基准；若代码实现、OpenAPI 和本规范不一致，以修正后的服务端契约为准，不能由客户端自行猜字段。

## 8. V1.0 移动端验收门禁

- iOS 在受支持的 iPhone 设备与系统版本构建、安装、启动、登录、退出和升级通过。
- Android 在受支持的设备/系统版本构建、安装、启动、登录、退出和升级通过。
- Keychain / Keystore 令牌安全存储、过期、刷新、登出清除和应用重启恢复均有自动化测试。
- 注册、邮箱验证、密码找回、课程免费报名、视频/图文/外链学习、进度同步、社区投稿、点赞、评论审核状态与举报完成端到端验收。
- 弱网、断网、重复提交、429、401、403、413、415、422、503 均有明确处理。
- 验证深色/浅色视觉、动态字体、VoiceOver / TalkBack、键盘/辅助操作、横竖屏和无障碍颜色对比。
- App Store / Google Play 隐私披露、隐私政策、用户条款、数据删除/更正路径与支持联系方式完成发布核验。
- CI 同时构建 iOS 与 Android，并执行单元测试、UI 冒烟测试、依赖安全审计和签名/发布配置检查。

## 9. 当前未完成事项

- iOS / Android / HarmonyOS NEXT 已有原生工程与首批业务页面，但仍需 staging API 联调和真机回归；CI 构建通过不代表可发布。
- 尚未锁定 Apple / Google 开发者账号、Bundle ID / Application ID、签名、证书、商店元数据和发行流水线。
- 尚未有完整设备矩阵、原生 UI 回归和无障碍测试报告；HarmonyOS HAP 编译与真机验收仍需 DevEco Studio 和目标设备。
- 生产 API 域名、SMTP、Redis、对象存储、监控和隐私披露仍需真实环境配置与验收。

在上述事项完成前，不能将 FDEhub V1.0 宣布为三端全部上线。


## 社区互动 API（iOS / Android / HarmonyOS 共用）

所有客户端必须复用 Web 服务端的会员身份与 `/api/v1`，不得在本地创建独立点赞、评论、举报或关注数据源。请求认证头使用 `Authorization: JWT <accessToken>`。

| 能力 | 方法与路径 | 请求 / 返回约定 |
|---|---|---|
| 推荐动态 | `GET /api/v1/community/posts?feed=recommended&page=1&pageSize=12` | 游客可访问；返回 `data.feed`、`data.items`、`data.pagination` |
| 关注动态 | `GET /api/v1/community/posts?feed=following&page=1&pageSize=12` | 必须登录；未登录返回 401；仅展示当前会员关注的活跃作者公开帖子 |
| 动态详情 | `GET /api/v1/community/posts/{postId}` | 返回 `data`，包含作者、正文、状态和发布时间 |
| 点赞状态 | `GET /api/v1/community/posts/{postId}/like` | 返回 `liked`、`likeCount`；游客可读取，`liked` 为 false |
| 点赞 / 取消 | `POST/DELETE /api/v1/community/posts/{postId}/like` | 登录；POST/DELETE；返回 `liked`、`likeCount` |
| 评论列表 | `GET /api/v1/community/posts/{postId}/comments?limit=50` | 返回已审核评论及本人待审核评论；游客仅能看已审核评论 |
| 发表评论 | `POST /api/v1/community/posts/{postId}/comments` | JSON `{ "body": "..." }`，2–2000 字；成功返回 pending 状态，不应立即作为公开评论展示 |
| 撤回待审评论 | `DELETE /api/v1/community/comments/{commentId}` | 仅作者本人可撤回 pending 评论 |
| 举报内容 | `POST /api/v1/community/reports` | JSON：`targetType`（post/comment）、字符串 `targetId`、`reason`（spam/harassment/privacy/copyright/misinformation/other）、可选 `description` |
| 关注 / 取消关注 | `POST/DELETE /api/v1/community/members/{memberId}/follow` | 登录；禁止关注自己；返回关注状态及计数 |

### 客户端交互规则

- 推荐流允许游客浏览；关注流、点赞、评论、举报和关注操作需要登录。收到 401 时引导登录，不得伪造本地成功状态。
- 点赞以服务端返回的 `liked` 和 `likeCount` 为准；请求失败必须回滚乐观更新。
- 评论提交成功后显示“评论已提交，审核通过后公开”，不把 pending 评论混入公开列表；本人 pending 评论可显示审核中状态并支持撤回。
- 举报成功后提示已收到，不展示举报内容或审核人员信息；同一会员重复举报由服务端幂等处理。
- 关注流必须请求 `feed=following`，不得在客户端下载全部帖子后自行筛选。
- 所有写操作处理 401、403、422、429、503；速率限制和服务端不可用时保留用户输入并展示可理解的中文错误。
- 公开动态详情、点赞状态、评论列表可游客读取；服务端仍负责发布状态、时间窗口、作者及评论可见性校验。
