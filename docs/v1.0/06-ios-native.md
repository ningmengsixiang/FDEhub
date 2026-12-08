# 06｜iOS 原生客户端开发规范

## 技术栈
Swift、SwiftUI、Swift Concurrency、URLSession、Codable、Keychain、AVKit/AVPlayer、APNs、XCTest/XCUITest。不得使用 Flutter、React Native、KMP UI 或 WebView 作为主应用框架。

## 工程分层
```text
FDEhub/
├── App/                 # App 入口、环境与依赖装配
├── DesignSystem/        # FDEhub Token、主题、原生样式
├── Navigation/          # 四个 Tab 与 NavigationStack
├── Features/
│   ├── Home/ Community/ Tools/ Profile/
│   ├── Learning/ Authentication/ Notifications/
├── Domain/              # 领域模型、UseCase、Repository 协议
├── Data/                # APIClient、DTO、Mapper、Repository、缓存、上传
└── Shared/              # 错误、日志、格式化、可访问性
```

View 不直接访问 URLSession；通过 ViewModel/状态对象、UseCase（复杂场景）和 Repository 访问数据。DTO 与 Domain Model 分离。异步采用 async/await，避免阻塞主线程。

## 导航
四个 Tab：首页、社区、工具、我的；每个 Tab 独立 NavigationStack 和返回状态。支持资讯、课程、帖子、工具、用户主页深链。认证完成后恢复待执行目标。主题跟随系统/浅色/深色。

## 会话与安全
邮箱认证走统一 API。若采用 access/refresh token，refresh token 存 Keychain，access token 短时且尽量内存持有；服务端轮换和撤销。不得在日志记录令牌、密码、邮箱全文。退出时撤销设备会话并清理私有缓存。

## 学习
视频使用 AVPlayer 播放短时授权 URL；暂停、退出、进入后台时同步进度。图文支持系统动态字体、图片查看和完成标记。外链使用系统浏览器/SFSafariViewController，打开不等于完成。V1.0 不承诺离线下载。

## 上传与推送
图片经后端 presigned upload API；客户端不持有 S3 密钥。支持进度、取消、重试。APNs 只携带必要路由 ID，点击后服务端再次鉴权。

## 测试与发布
Unit：UseCase/Mapper/进度合并；Integration：认证/API/缓存/上传；UI：四 Tab、注册、发布、课程播放、进度同步、主题、动态字体；Accessibility：VoiceOver、对比度、触控区域。发布需 Bundle ID、签名、隐私清单、权限用途说明、TestFlight、符号文件和崩溃监控。最低 iOS 版本在初始化 ADR 中锁定。
