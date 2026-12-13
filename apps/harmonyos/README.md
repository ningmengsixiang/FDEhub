# FDEhub HarmonyOS 原生客户端

FDEhub 原生 HarmonyOS NEXT 客户端采用 ArkTS、ArkUI 与 Stage 模型。主界面不是 WebView，不单独维护会员、课程或学习记录数据库。

## 开发环境

- DevEco Studio 6.0 或更新版本（Hvigor `modelVersion` 固定为 `6.0.0`；开发环境版本不得低于此基线）。
- HarmonyOS SDK 6.0.0（API 20）或更新版本。
- Hvigor / OHPM 使用工程匹配版本。
- HarmonyOS 模拟器或真机用于媒体、令牌安全和生命周期验证。

## 配置 API

编辑 entry/src/main/ets/config/ApiConfig.ets，将 FDEHUB_API_BASE_URL 替换为实际部署的 FDEhub HTTPS API origin。仓库目前没有记录生产 API 域名，因此使用显式占位地址；未配置时应用会拒绝发起请求。

## 在 DevEco Studio 中构建

1. 使用 DevEco Studio 打开 apps/harmonyos。
2. 首次打开时检查 `hvigor/hvigor-config.json5` 的 `modelVersion` 与工程级 `oh-package.json5` 一致，并等待 OHPM / Hvigor 依赖同步完成。
3. 选择 entry 模块与 default 产品。
4. 先运行 Debug 构建，再使用模拟器和真机验证。
5. 发布前配置开发者证书、Profile 与正式签名，不要将个人签名文件提交到仓库。

命令行构建示例（需在安装了匹配 HarmonyOS SDK 的环境中运行）：

    hvigorw clean
    hvigorw assembleHap --mode module -p module=entry@default -p product=default

工程级 `hvigor/hvigor-config.json5` 声明必需的 modelVersion 和 dependencies；工程级 `oh-package.json5` 的 modelVersion 与其保持一致，`@ohos/hvigor-ohos-plugin` 只在工程级依赖中声明。

GitHub 托管 Runner 当前不预装 DevEco Studio / HarmonyOS SDK，因此仓库 CI 仅执行结构与 API 契约静态检查。静态检查通过不代表 HAP 已编译；真实 HAP 构建必须在配置了 HarmonyOS SDK 的开发机或专用 Runner 上执行。

## 当前包含

- ArkUI 原生首页、课程中心、社区动态、个人中心与课程学习页面。
- 访客浏览公开课程、课程详情、预览课时和已发布社区动态。
- 原生账户流程：邮箱注册、邮箱验证、登录、忘记密码和重置密码；访问令牌通过 Asset Store Kit 安全存储。验证/重置邮件令牌当前需手动粘贴，邮件链接自动唤起 App 的深链待接入。
- 社区原生互动：推荐/关注动态流、作者关注/取消关注、公开帖子详情、点赞/取消点赞、评论（待审核）、撤回本人待审评论、举报帖子/评论，以及发布实践、讨论、案例、资源文字投稿；支持会员草稿保存、读取编辑和重新提交审核，服务端负责内容可见性、限流和审核。
- 投稿编辑器第一版支持段落、H2、引用、无序列表、代码块五种单内容块类型，并按共享 Lexical V1 结构序列化；当前新建或修改正文仍仅支持单块编辑。读取旧稿时同时保留原始 Lexical JSON：若用户只修改标题、话题或摘要而未修改正文，重新提交会原样保留旧稿的多块结构、链接和行内格式；若正文发生修改，则回退到单块序列化，结构化多块编辑仍待交付。
- 个人中心：编辑会员资料和关注方向、管理关注成员、查看本人投稿审核状态、收藏课程/社区内容、查看和清除最近浏览。
- 通过共享 /api/v1 API 读取课程、社区、我的课程与学习进度。
- 加入免费课程，不包含支付、订单或结账流程。
- 服务端控制发布内容、报名状态和非预览课时访问。
- 原生 Video 组件播放课程视频；按 15 秒间隔和页面离开时尝试保存进度，重新打开后恢复到服务器保存位置。
- 图文课和外部课程通过统一 complete endpoint 标记完成。
- 401 时刷新令牌一次，刷新失败后清除本地凭证。
- 黑金深色视觉，与 iOS / Android 客户端保持同一品牌基调。

## 共享 API

- POST /api/v1/auth/login
- POST /api/v1/auth/refresh
- POST /api/v1/auth/logout
- GET /api/v1/courses
- GET /api/v1/courses/{courseId}
- POST /api/v1/courses/{courseId}/enroll
- GET /api/v1/me/courses
- GET /api/v1/courses/{courseId}/lessons/{lessonId}/progress
- PUT /api/v1/courses/{courseId}/lessons/{lessonId}/progress
- POST /api/v1/courses/{courseId}/lessons/{lessonId}/complete
- GET /api/v1/community/posts?page=1&pageSize=12
- GET /api/v1/community/posts/{postId}
- GET /api/v1/community/posts/{postId}/like
- POST /api/v1/community/posts/{postId}/like
- DELETE /api/v1/community/posts/{postId}/like
- GET /api/v1/community/posts/{postId}/comments
- POST /api/v1/community/posts/{postId}/comments
- DELETE /api/v1/community/comments/{commentId}
- POST /api/v1/community/reports
- POST /api/v1/community/posts（提交社区投稿审核）
- GET /api/v1/members/me；PATCH /api/v1/members/me
- GET /api/v1/me/bookmarks；POST /api/v1/me/bookmarks；DELETE /api/v1/me/bookmarks
- GET /api/v1/me/recent-views；POST /api/v1/me/recent-views；DELETE /api/v1/me/recent-views
- GET /api/v1/me/community-posts
- POST /api/v1/me/community-posts（保存本人草稿）
- GET /api/v1/me/community-posts/{postId}（读取本人可编辑草稿）
- PATCH /api/v1/me/community-posts/{postId}（重新提交审核）
- GET /api/v1/community/posts?feed=following
- GET /api/v1/community/members/{memberId}/follow；POST /api/v1/community/members/{memberId}/follow；DELETE /api/v1/community/members/{memberId}/follow
- GET /api/v1/me/follows?type=following

## 上线前待完成

社区图片/附件上传、正文修改时的结构化多块原生富文本编辑、跨端 fixture round-trip 自动化测试（当前已增加未修改正文时的原始 Lexical JSON 保留保护）、邮件验证/重置链接自动深链、验证邮件重新发送、正式用户协议和隐私政策正文/链接及同意记录审计、离线缓存、推送通知、无障碍和大屏适配、正式签名、AppGallery 提审，以及目标版本模拟器和真机回归仍需继续完成。密码重置后客户端要求用户重新登录。
