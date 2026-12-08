# 08｜PC Web 与后端架构规范

## PC Web（沿用仓库）
Next.js 16 App Router、React 19、TypeScript、现有 @material/web 版本、现有品牌 CSS/Logo、Vitest、Playwright。保留现有 prototype 与生产基础；按新四大板块映射页面，不直接删除旧路由和 SEO 入口。

## 后端（沿用仓库）
Payload CMS 3、PostgreSQL + Payload PostgreSQL Adapter、Lexical Rich Text、S3 兼容存储 + Payload S3 Adapter。Docker 与 GitHub Actions 沿用现有工程。先审计 src/collections、src/app/api、payload.config.ts 和 migrations，再增量扩展。

## 逻辑架构
```text
PC Next.js / iOS SwiftUI / Android Kotlin Compose
                     |
               HTTPS /api/v1
                     |
      Auth + Application Services + Validation
                     |
              Payload CMS 3
                     |
     PostgreSQL ---- S3 ---- Email / Push Providers
```

三端共享同一 User、Content、Course、LearningProgress、Community、Tool、Profile 数据。客户端不得直连 PostgreSQL、Payload Admin API 或 S3 私钥。Payload Local API 仅服务端内部使用。

## 后端模块
Auth/Session、Users/Profile、News/Articles、Courses/Lessons、LearningProgress、Topics、CommunityPosts/Comments/Reactions/Follows、Tools/Scenarios/Solutions、Bookmarks、Notifications、Media、AuditLogs、Admin RBAC。

复杂业务状态变更放在服务层；Collection Access 负责权限边界。DTO 与 Payload Collection 解耦，OpenAPI 3.1 是客户端契约。公开内容 SSR/缓存；个人数据、学习进度和管理接口禁止公共缓存。

## 认证
邮箱注册、验证、登录、密码重置。目标方案为短时 access token + 可轮换 refresh token；需先验证现有 Payload Auth 能力是否满足原生客户端生命周期，不满足则在同一 User 实体上增加 Session 服务。Web 采用安全 HttpOnly Cookie 或明确的 Web 会话方案；禁止将 refresh token 放 localStorage。第三方 provider 字段预留，不实现。

## 媒体
后端签发短时上传凭证；校验文件大小、MIME、文件签名、归属和扫描状态后才可关联公开内容。视频播放 URL 短时授权；转码/HLS/字幕/封面需定义任务状态与失败重试。不得将长期 S3 凭证放入 App。

## 中文 CMS
Payload Admin 简体中文；字段标签、集合名称、状态、帮助文本中文。角色采用 RBAC；敏感内容发布、下架、权限变更写审计日志。数据库 schema 变化使用 Payload migration，不手工修改生产表。
