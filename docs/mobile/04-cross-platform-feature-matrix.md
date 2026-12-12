# FDEhub V1.0 三端并行开发与验收矩阵

**更新日期：** 2026-12-12  
**覆盖端：** Web、原生 iOS、原生 Android、原生 HarmonyOS NEXT  
**统一原则：** 一套产品规则、一套会员身份、一套 `/api/v1` 数据源；客户端分别采用平台原生 UI 与系统能力。

## 1. 统一产品边界

- 四个一级入口： 首页、社区、课程、我的。
- V1.0 所有课程免费，不得实现支付、订单、购买、结账或付费解锁。
- 邮箱注册、邮箱验证、登录、忘记密码和重置密码；第三方登录仅预留。
- 课程课时支持视频、图文、外部 HTTPS 链接。
- 游客可浏览公开内容与预览课时；会员操作由服务端 JWT 与资源权限校验。
- 预览课时不写入会员学习进度；已加入课程的进度由服务端跨端同步。
- 社区评论默认待审核；未审核内容不得被公开流展示。
- 客户端不连接 PostgreSQL / Payload，不复制会员、课程、关注、收藏或学习记录数据。

## 2. 端能力矩阵

| 能力 | Web | iOS | Android | HarmonyOS |
|---|---|---|---|---|
| 原生/正式应用入口 | Next.js | SwiftUI | Kotlin + Compose | ArkTS + ArkUI |
| 统一会员认证 | 已实现 | 已接入 | 已接入 | 已接入 |
| 注册/验证/密码恢复 | 已实现 | 已接入 | 已接入 | 已接入 |
| 免费课程目录/详情/报名 | 已实现 | 已接入 | 已接入 | 已接入 |
| 视频/图文/外链学习 | Web | AVPlayer | VideoView | ArkUI Video |
| 进度恢复/自动保存 | 服务端 | 已接入 | 已接入 | 已接入 |
| 社区推荐/关注流 | 已实现 | 已接入 | 本轮接入 | 已接入 |
| 动态详情/点赞 | 已实现 | 已接入 | 本轮接入 | 已接入 |
| 评论/待审状态/撤回 | 已实现 | 已接入 | 本轮接入 | 已接入 |
| 举报 | 已实现 | 已接入 | 本轮接入 | 已接入 |
| 作者关注 | 已实现 | 已接入 | 已接入 | 已接入 |
| 社区文字投稿 | 已实现 | 已接入 | 已接入 | 已接入 |
| 会员草稿保存/编辑/重新提交 | Web API | 已接入 | 已接入 | 已接入 |
| 个人资料编辑 | 中文 CMS/会员 | 已接入 | 已接入 | 已接入 |
| 收藏/最近浏览 | Web API | 已接入 | 已接入 | 已接入 |
| 图片/附件投稿 | 未开放 | 未开放 | 未开放 | 未开放 |
| 原生富文本编辑 | Web Lexical | 待实现 | 待实现 | 待实现 |
| 无障碍/真实设备验收 | 待完成 | 待完成 | 待完成 | 待完成 |

说明：表格中的“已接入”表示代码路径已实现，不代表生产 API 联调、真实设备验收或商店发布已完成。具体 CI 结果必须以对应 PR 最新 head SHA 的 Actions 为准。

## 3. 原生端技术与安全基线

### iOS
- Swift / SwiftUI；网络使用 URLSession；视频使用 AVPlayer。
- Token 存储在 Keychain，WhenUnlockedThisDeviceOnly。
- 生产 API 强制 HTTPS；401 最多尝试一次刷新，失败清理本地会话。

### Android
- Kotlin / Jetpack Compose；视频使用系统 VideoView。
- Token 使用 Android Keystore 保护的 AES/GCM 加密存储。
- Debug 模拟器允许指定本地调试地址；Release 强制 HTTPS。

### HarmonyOS NEXT
- ArkTS / ArkUI / Stage / UIAbility；网络使用 Network Kit。
- Token 使用 Asset Store Kit SECRET 安全保存。
- 不使用 WebView 套壳；API origin 强制 HTTPS。

## 4. 本轮并行任务边界

| 工作包 | 负责人角色 | 文件边界 | 交付验收 |
|---|---|---|---|
| Android 社区体验 | Android UI | `CommunityViews.kt`、`MainActivity.kt` | 推荐/关注流、详情、点赞、评论、撤回、举报、文字投稿 |
| iOS 个人学习中心 | iOS UI | `MainTabView.swift` | 课程数量、完成课时、逐课程进度、退出、刷新 |
| HarmonyOS 端一致性 | HarmonyOS | `Index.ets`、HarmonyOS README / QA 脚本 | 与共享 API 状态一致，登出清理会员数据 |
| 服务端契约与权限 | Backend/API | `src/app/api/v1/**`、OpenAPI、测试 | 不新增客户端私有数据源；权限/状态由服务端控制 |
| 集成与质量 | QA/Coordinator | GitHub Actions、跨端文档 | 按最新 SHA 运行 CI，记录真实设备与 Staging 结果 |

同一轮任务应避免多个工作包并行修改同一文件。API DTO / 路由发生变化时，先更新契约，再由客户端同步适配。

## 5. 仍需完成的共同工作

1. 社区投稿图片/附件上传与原生富文本编辑仍未交付。当前仓库没有会员专用媒体上传 API；Media Collection 的上传创建权限目前只允许后台 author/editorial 角色，不能让普通会员直接上传。已新增 `docs/mobile/05-media-upload-security.md` 安全契约与 `docs/mobile/06-native-rich-text-editor.md` 富文本规范。下一步必须先实现会员媒体所有权、文件大小/MIME/真实文件签名校验、隔离存储与安全扫描状态流，再开放上传接口。
2. 社区投稿本人编辑接口已在 Web 后端实现：GET/PATCH /api/v1/me/community-posts/{postId}，仅允许本人 draft 或 revision_requested 状态；PATCH 后转入 in_review。iOS、Android、HarmonyOS 尚未接入投稿编辑 UI，且新投稿接口当前直接进入审核队列，尚无会员草稿创建 API。
3. 服务端已补齐会员投稿草稿创建 API（POST /api/v1/me/community-posts）、本人草稿/修改请求编辑 API（GET/PATCH /api/v1/me/community-posts/{postId}）和本人投稿状态列表；编辑读取返回完整 Lexical JSON，PATCH 后转入 in_review。iOS、Android、HarmonyOS 均已接入草稿保存、编辑读取和重新提交审核。注意：当前原生编辑器仅构造单段 Lexical paragraph，不等于支持完整富文本工具栏。
4. 会员协议与隐私政策正文、同意版本/时间服务端审计、隐私数据导出/删除流程。
5. 会员验证邮件已使用 FDEhub 中文品牌模板，并通过 NEXT_PUBLIC_SITE_URL 生成 Web HTTPS 验证链接；密码重置邮件也使用站点 HTTPS 路径。三端原生深链尚未配置。验证邮件重发 API 尚未实现；需先确认 Payload 3.94.2 的原生验证邮件发送能力和令牌更新语义，再设计防账户枚举、会员/IP 双维度限流。
6. API 错误态、429 Retry-After、弱网恢复、离线缓存、推送通知策略。
7. 动态字体、屏幕阅读器、颜色对比、键盘导航、平板/大屏布局。
8. iOS 真机、Android 真机、HarmonyOS 模拟器/真机测试；视频后台/前台生命周期、弱网和会话过期回归。
9. Bundle ID / Application ID、签名证书、隐私披露、商店截图/元数据、崩溃监控和发布流水线。
10. 生产环境 SMTP、对象存储、Redis 限流、文件安全扫描、备份恢复与安全审计。

## 6. PR 与合并顺序

当前分支依赖顺序：

`main → Phase A → Phase B → Phase C → Native iOS/Android → Native HarmonyOS`

- PR 保持 Draft，直到最新 head SHA 的 CI 全绿、代码审查完成。
- CI 通过不等于 Staging API 联调或真机验收。
- HarmonyOS 静态契约检查不等于 DevEco Studio HAP 编译。
- 不越级合并依赖分支，不直接将下游 PR 合并到 main。
- 不以“代码已提交”宣称“已上线”；商店发布必须另有签名、设备和隐私验收记录。

## 7. 多智能体协作约定

将任务拆为 iOS、Android、HarmonyOS、Backend/API、QA 五个工作包。每个 Agent 只能在分配文件边界内修改；Coordinator 统一管理 DTO、接口契约、冲突解决、代码审查和跨端验收。若当前执行环境没有独立 Agent 调度能力，应如实标记为“按角色工作包并行编排”，不得声称已启动不存在的独立 Agent。


## 会员中心跨端实现与验证边界（2026-12-12）

| 能力 | iOS | Android | HarmonyOS NEXT |
|---|---|---|---|
| 个人资料读取 / 编辑 | 已接入 | 已接入 | 已接入 |
| 我的课程与学习进度 | 已接入 | 已接入 | 已接入 |
| 收藏列表 / 取消收藏 | 已接入 | 已接入 | 已接入 |
| 最近浏览 / 清空 | 已接入 | 已接入 | 已接入 |
| 关注成员 / 取消关注 | 已接入 | 已接入 | 已接入 |
| 课程 / 社区详情收藏 | 已接入 | 已接入 | 已接入 |
| 课程 / 社区详情最近浏览记录 | 已接入 | 已接入 | 已接入 |

### 自动化验证边界
- iOS Simulator Build 与 Android Debug APK Assemble 由 Native Mobile CI 执行。
- HarmonyOS CI 执行工程文件结构、配置和 API 契约静态校验；GitHub Runner 未配置 DevEco Studio / HarmonyOS SDK，不把静态检查标记为 HAP 编译通过。
- 三端均仍需 Staging API 联调、真实设备安装、弱网/异常状态、无障碍与发布签名验收。
- Web TypeScript 检查排除 HarmonyOS Hvigor 工程配置目录；HarmonyOS 使用独立静态检查，避免将 DevEco 专属插件错误纳入 Next.js 编译范围。


## 本轮服务端能力核验补充（2026-12-12）

- 已核验会员验证邮件模板、站点 URL 生成逻辑与 Web 验证页面；邮件令牌仍由 Payload 一次性 verifyEmail 流程处理。
- 已核验密码重置邮件有效期为 1 小时，并使用相同站点 URL 生成 Web 回退链接。
- 不将原生自定义 URL Scheme 直接写入邮件：当前生产域名尚未提供关联域名资产，Universal Links / Android App Links / HarmonyOS App Linking 需待正式域名与域名关联文件就绪后再验收。
- 媒体上传不得绕过现有 Media Collection 权限；会员上传前必须补齐 member owner 关系、隔离访问和扫描/审核流程。


### 会员投稿草稿 API（2026-12-12）

- `POST /api/v1/me/community-posts`：从已验证会员会话获取作者身份；忽略客户端作者/审核状态，不接受非草稿状态，限流后保存为 `draft`。
- `GET /api/v1/me/community-posts/{postId}`：仅返回本人 `draft` 或 `revision_requested` 记录，并返回完整 Lexical JSON 与审核意见。
- `PATCH /api/v1/me/community-posts/{postId}`：仅允许本人可编辑状态，成功后转入 `in_review` 并清空旧审核意见。
- `GET /api/v1/me/community-posts`：列出本人投稿状态。
- 现有 `POST /api/v1/community/posts` 继续保留直接提交审核的兼容行为。
- 普通会员媒体上传仍关闭；在文件签名校验、大小限制、所有权、隔离存储和安全扫描未实现前，不开放 Media Collection。
