# FDEhub 原生移动端工程基线

**阶段：** Native Foundation / 初始骨架  
**分支：** feat/fdehub-native-mobile-foundation  
**基线：** Phase C 服务端 API 分支  
**产品约束：** V1.0 中文优先；四个主入口为首页、社区、课程、我的；所有课程免费；邮箱注册与登录；三端共享会员身份、数据与 /api/v1 服务。

## 1. 工程结构

- apps/ios：Swift + SwiftUI 原生 iOS 工程定义，由 XcodeGen 生成 Xcode 项目。
- apps/android：Kotlin + Jetpack Compose 原生 Android 工程。
- 两端不连接 PostgreSQL、Payload CMS 或对象存储私有凭证，只调用服务端 /api/v1。
- Web、iOS 与 Android 共用同一会员数据和业务规则；不能在客户端复制权限判断。

## 2. 当前实现

| 能力 | iOS | Android |
|---|---|---|
| 原生工程与启动入口 | SwiftUI App | Kotlin Activity + Compose |
| 邮箱/密码登录 | 已搭建 | 已搭建 |
| Token 安全存储 | Keychain | Android Keystore + AES/GCM |
| API 鉴权 | Authorization: JWT | Authorization: JWT |
| 首页/社区/课程/我的导航 | 已搭建 | 已搭建 |
| 公开课程列表（访客可访问） | API 接入 | API 接入 |
| 课程详情、章节及课时目录 | 已接入 | 已接入 |
| 访客预览课时与锁定状态 | 已接入 | 已接入 |
| 免费加入课程 | 已接入登录后报名 | 已接入登录后报名 |
| 图文正文/外部 HTTPS 预览 | 已接入 | 已接入 |
| 原生视频播放器（HTTPS 媒体源） | AVPlayer 已接入 | Android VideoView 已接入 |
| 社区推荐流 | API 接入 | API 接入 |
| 退出登录 | API 接入并清理本地凭据 | API 接入并清理本地凭据 |
| Token 单次刷新与 401 恢复 | 已接入一次刷新；失败清理会话 | 已接入一次刷新；失败清理会话 |
| 邮箱注册（密码确认、条款同意） | 已接入共享 API | 已接入共享 API |
| 邮箱验证令牌提交 | 已接入共享 API | 已接入共享 API |
| 忘记密码邮件申请 | 已接入共享 API | 已接入共享 API |
| 重置密码令牌提交与二次确认 | 已接入共享 API | 已接入共享 API |
| 我的课程列表与课程完成度 | 已接入 /api/v1/me/courses | 已接入 /api/v1/me/courses |
| 视频进度读取、断点续播和自动保存 | 已接入（15 秒自动保存） | 已接入（15 秒自动保存） |
| 图文/外部课时完成状态 | 已接入 | 已接入 |
| 课程完成后同步学习记录 | 已接入 | 已接入 |
| 社区详情、点赞、评论、举报 | 已接入 | 已接入（本轮） |
| 关注流 | 已接入 | 已接入（本轮） |
| 社区文字投稿 | 待接入 | 已接入（本轮四种类型） |
| 个人学习中心与课程进度 | 已接入 | 已接入（我的课程基础页） |
| 无障碍、离线、推送 | 待实现 | 待实现 |

## 3. API 与认证约束

- 注册：POST /api/v1/members/register，字段 email、password、displayName、acceptedTerms=true；客户端要求密码 12–128 位、显示名称 2–80 字、二次确认一致并主动同意条款。注册仅返回受理状态，不视为已激活。
- 邮箱验证：POST /api/v1/auth/verify-email，提交邮件令牌；成功后使用邮箱密码登录。
- 登录：POST /api/v1/auth/login，请求字段为 email、password；响应 data 内包含 accessToken、tokenType、expiresAt、user。
- 找回密码：POST /api/v1/auth/forgot-password，客户端只显示服务端统一模糊响应，不推断邮箱是否存在。
- 重置密码：POST /api/v1/auth/reset-password，提交重置令牌与新密码；完成后返回登录流程，按服务端策略重新登录。
- 会员 API 使用 Authorization: JWT <accessToken>；原生请求不依赖 Web HttpOnly Cookie。
- 401 处理最多尝试一次刷新；刷新失败后清除 Keychain/Keystore 凭据并回到登录页。
- 视频进度使用 PUT /api/v1/courses/{courseId}/lessons/{lessonId}/progress；课时完成使用 POST /api/v1/courses/{courseId}/lessons/{lessonId}/complete；我的课程使用 GET /api/v1/me/courses。
- 视频课时每 15 秒保存一次播放位置，并在退出播放器时补存；只对已报名会员保存进度。公开预览内容不写入会员学习记录。
- 文章与外部链接课时必须由会员主动点击“标记为已完成”，后端再次校验报名关系。
- 429 按 Retry-After 退避；503 不得绕过服务端共享限流。
- Release API Base URL 必须为 HTTPS；本地 HTTP 仅限 Debug 模拟器/模拟设备。
- 禁止将令牌、密码、完整邮箱及私密咨询正文写入日志或分析事件。

## 4. 工程运行

Android 固定使用稳定版本 AGP 9.5.0、Gradle 9.8.2 与 Android SDK 37.2；使用 AGP 9 内置 Kotlin 支持（由 Compose compiler plugin 2.4.10 对齐 KGP），不再应用 org.jetbrains.kotlin.android；CI 不依赖预览版 SDK/插件。

### iOS

    cd apps/ios
    xcodegen generate
    xcodebuild -project FDEhub.xcodeproj -scheme FDEhub -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build

通过 Scheme Run 环境变量设置 FDEHUB_API_BASE_URL。iOS Simulator Debug 默认访问 http://localhost:3000。

### Android

    cd apps/android
    gradle :app:assembleDebug

Android Emulator Debug 默认访问 http://10.0.2.2:3000。发布构建必须显式传入 HTTPS -PfdehubApiBaseUrl=。

## 5. 不代表已经交付

本次已具备访客课程发现、免费报名、我的课程、原生课时播放/完成、学习进度同步，以及邮箱注册/验证/找回密码基础流程。但不代表完整 V1.0 应用已交付。商店上架前仍需实现并验证社区互动、会员资料、隐私与数据删除、无障碍、离线与推送策略、真实设备回归、生产环境联调、签名、商店资料及发布流水线。


## 社区互动客户端进度（2026-12-12）

### iOS
- 社区页支持推荐 / 我的关注切换；关注流要求登录并直接请求服务端 `feed=following`。
- 新增动态详情页：详情正文、点赞状态与计数、评论列表、评论提交、本人待审评论撤回、举报、作者关注操作。
- 评论提交后显示待审核提示；评论列表由服务端返回，不将 pending 评论作为公开评论处理。
- 交互通过统一 APIClient 和 AppModel 调用服务端接口；登录态失效沿用统一会话刷新逻辑。

### Android
- ApiClient 已增加推荐 / 关注动态请求、动态详情、点赞状态与切换、评论读取与提交、待审评论撤回、内容举报、关注 / 取消关注接口。
- Android 社区列表与详情 UI 的完整接入仍在开发中；不得将“API 客户端方法已实现”描述为“Android 社区交互已验收”。

### 跨端约束
- 点赞、评论、举报、关注的最终状态均以服务端响应为准。
- 游客只能浏览公开推荐流、已发布详情和已审核评论；会员写操作需有效 JWT。
- 评论默认为 pending；客户端提示审核后公开，且仅显示当前会员本人待审评论。
- 本轮自动化构建仅覆盖 iOS Simulator build 与 Android Debug APK assemble；不等同于真机、staging API 或商店发布验收。


## 社区与个人中心增量（2026-12-12）

### iOS
- 社区推荐/关注流、动态详情、点赞/取消点赞、评论提交、本人待审核评论撤回、举报、作者关注已接入统一 API。
- “我的”页面展示会员身份、已加入课程数、完成课时数、逐课程进度、刷新学习数据与退出登录。
- 个人资料编辑、收藏与最近浏览页面仍待接入。

### Android
- 社区页面已接入推荐/关注动态流、动态详情、点赞/取消点赞、评论提交、本人待审核评论撤回、帖子举报。
- 原生投稿支持实践分享、技术讨论、案例复盘、资源分享；投稿提交后显示服务端审核状态。
- 个人中心当前仍为学习概览基础页，个人资料、关注成员、收藏和最近浏览管理待接入。
- Android API 层与 UI 层均以共享服务端状态为准，不使用本地模拟成功状态。

### HarmonyOS
- HarmonyOS 分支已具备推荐/关注流、详情互动、文字投稿、个人资料、关注成员、收藏与最近浏览等原生页面/接口接入。
- CI 静态契约校验通过不代表 DevEco Studio HAP 构建、模拟器/真机或 AppGallery 验收完成。

### 本轮未完成
- 图片/附件上传、富文本编辑与投稿草稿修改/重新提交。
- iOS/Android 个人资料、关注列表、收藏和最近浏览功能。
- 评论举报、端到端 Staging API 联调、弱网/无障碍/真机回归与商店发布。


## 个人中心与收藏历史增量（2026-12-12）

### iOS
- `GET/PATCH /api/v1/members/me`：会员资料读取与编辑，字段包括 displayName、jobTitle、bio、focusAreas。
- `GET/POST/DELETE /api/v1/me/bookmarks`：收藏列表、添加/取消收藏；课程详情与社区动态详情支持收藏。
- `GET/POST/DELETE /api/v1/me/recent-views`：最近浏览列表、打开课程/动态时自动记录、清空浏览历史。
- `GET /api/v1/me/follows?type=following&limit=100`：关注列表；支持取消关注。
- 个人中心包含学习、收藏、浏览、关注四个视图与资料编辑表单。

### Android
- 同步接入以上四组个人中心 API；支持资料读取/编辑、收藏查询/取消、课程/动态收藏、最近浏览记录/清空、关注成员查询/取消关注。
- 课程详情与社区动态详情可直接收藏；打开课程或动态自动记录最近浏览。
- Android 个人中心将学习概览、资料、收藏、浏览、关注整合为原生页面。

### 联调约束
- 收藏与最近浏览目标类型必须使用服务端枚举：`content`、`playbooks`、`cases`、`resources`、`community-posts`、`courses`。
- 目标 ID 使用 Payload 资源 ID 字符串；服务端只允许仍然公开的资源被收藏或记录。
- 最近浏览服务端最多保留 30 条；收藏最多 200 条。
- 个人资料 focusAreas 仅允许：`agent`、`integration`、`rag`、`production`、`career`，最多 5 项。
- 不要在客户端缓存邮箱、令牌以外的敏感资料到非加密存储；资料和列表必须按会员会话读取。
