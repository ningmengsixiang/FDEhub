# FDEhub Android 原生客户端

**技术栈：** Kotlin + Jetpack Compose + Android Keystore；共享 FDEhub `/api/v1` 服务与会员身份。

## 构建

要求 JDK 17、Android Gradle Plugin 9.5.0、Gradle 9.8.2、Android SDK Platform 37.2。

```bash
gradle :app:assembleDebug
```

Android Emulator Debug 默认访问 `http://10.0.2.2:3000`。其他环境通过 `-PfdehubApiBaseUrl=https://your-api-origin.example` 注入；Release 必须使用 HTTPS。

## 安全

- 访问令牌使用 Android Keystore 保护的 AES/GCM 加密存储。
- 请求使用 `Authorization: JWT`，不依赖 Web Cookie。
- 明文 HTTP 仅在 Debug manifest 中开放；Release 强制 HTTPS。
- 不嵌入 Payload、数据库、SMTP、Redis 或对象存储凭证。

## 当前功能

- 游客浏览首页、公开课程、课程详情、预览课时及公开社区推荐流。
- 邮箱注册、邮箱验证令牌提交、登录、忘记密码、重置密码；注册要求二次密码确认及主动同意条款。
- 免费课程报名、我的课程、章节/课时目录；视频使用系统 VideoView，支持服务端进度恢复、15 秒自动保存和退出补存；图文/外部课时可标记完成。
- 社区推荐/关注动态流、动态详情、点赞/取消点赞、评论提交、本人待审核评论撤回、举报帖子。
- 原生投稿支持实践分享、技术讨论、案例复盘、资源分享四种类型，提交后进入服务端审核队列。
- 所有会员、课程、社区状态均来自共享服务端，不建立本地第二套业务数据。

## 仍需完成

- 社区图片/附件上传、富文本编辑、投稿草稿修改与重新提交。
- 个人资料、关注成员、收藏、最近浏览管理页面。
- 评论举报、作者关注状态在详情页的完整交互。
- VoiceOver/TalkBack 等无障碍、离线与推送策略、真实设备回归、生产 API 联调、签名及商店发布。
- 当前 GitHub CI 的 APK assemble 不是设备安装/真机验收。
