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
| 原生视频播放器 | 待实现 | 待实现 |
| 社区推荐流 | API 接入 | API 接入 |
| 退出登录 | API 接入并清理本地凭据 | API 接入并清理本地凭据 |
| Token 单次刷新与 401 恢复 | 已接入一次刷新；失败清理会话 | 已接入一次刷新；失败清理会话 |
| 注册、验证、找回密码界面 | 待实现 | 待实现 |
| 课程详情、播放器与学习进度 | 待实现 | 待实现 |
| 社区详情、点赞、评论、举报 | 待实现 | 待实现 |
| 收藏、最近浏览、关注流 | 待实现 | 待实现 |
| 无障碍、离线、推送 | 待实现 | 待实现 |

## 3. API 与认证约束

- 登录：POST /api/v1/auth/login，请求字段为 email、password；响应 data 内包含 accessToken、tokenType、expiresAt、user。
- 会员 API 使用 Authorization: JWT <accessToken>；原生请求不依赖 Web HttpOnly Cookie。
- 401 处理最多尝试一次刷新；刷新失败后清除 Keychain/Keystore 凭据并回到登录页。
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

本次是可持续开发的客户端工程骨架，不代表完整 V1.0 应用已交付。完成商店上架前仍需逐项实现课程学习、社区互动、会员管理、隐私与数据删除、无障碍、设备回归、真实 API 联调、签名、商店资料及发布流水线。
