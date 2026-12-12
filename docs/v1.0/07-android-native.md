# 07｜Android 原生客户端开发规范

## 技术栈
Kotlin、Jetpack Compose、Compose Material 3、Coroutines/Flow、ViewModel、Navigation Compose、Room、DataStore、AndroidX Media3 ExoPlayer、WorkManager、Keystore、FCM。网络层 Retrofit/OkHttp 或 Ktor Client 需在技术 Spike 后二选一并锁定；序列化使用 kotlinx.serialization。依赖通过 Gradle Version Catalog 固定。不得使用 Flutter、React Native、Compose Multiplatform 或 WebView 作为主应用框架。

## 工程结构
```text
app/
├── core/
│   ├── design-system/ navigation/ network/ database/
│   ├── datastore/ model/ common/ testing/
├── feature/
│   ├── home/ community/ tools/ profile/
│   ├── learning/ authentication/ notifications/
└── data/
    ├── repository/ mapper/ upload/
```

采用单 Activity + Compose；UI 通过 ViewModel 暴露 StateFlow，不直接调用网络或数据库。Repository 是数据访问入口；Domain UseCase 只在业务复杂时引入。依赖注入可选 Hilt，版本统一锁定。

## 导航与主题
底部四栏：首页、社区、工具、我的；支持深链和认证后恢复路由。Compose Material 3 仅作官方原生控件基础，使用 FDEhub ColorScheme/Typography/Shapes 覆盖默认主题。支持系统/浅色/深色。

## 会话与安全
邮箱认证调用统一 API。refresh token 使用 Android Keystore 保护的加密存储，禁止明文写入 DataStore/SharedPreferences。退出时撤销会话、清理私有缓存和推送绑定。禁止敏感日志。

## 学习与媒体
视频使用 Media3 ExoPlayer，处理音频焦点、耳机拔出、生命周期和播放错误；进度定期同步并在暂停/退出时补偿。图文支持系统字体缩放；外链通过 Custom Tabs/浏览器打开，记录 opened_external_link，不推断完成。图片上传使用短时签名 URL。

## 测试与发布
JUnit、coroutines-test、Compose UI Test、API/Room 集成测试；覆盖四 Tab、认证、课程、社区、工具、我的、主题、字体缩放、TalkBack。发布需签名密钥安全管理、R8、Data Safety、Play Console 内测轨道、崩溃与性能监控。minSdk/targetSdk、AGP/Kotlin 版本在初始化 ADR 中锁定。
