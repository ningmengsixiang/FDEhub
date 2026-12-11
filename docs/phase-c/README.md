# FDEhub Phase C — 社区互动与治理

本阶段补齐社区点赞、审核评论和内容举报，并接入社区帖子详情页。

## 本期范围
- 帖子点赞：按会员和帖子形成唯一关系，重复点赞幂等。
- 评论：会员发表评论后进入待审核，审核通过后才公开。
- 评论管理：作者可撤回本人待审核评论；审核人员在中文 Payload 后台处理。
- 内容举报：只允许举报当前公开帖子或已审核评论；举报队列仅运营审核角色可见。
- 作者关注：支持关注/取消关注、关注数、粉丝数以及个人关注/粉丝名单。
- 公开会员主页：展示公开职业资料和已发布投稿，并提供关注入口。
- 详情页互动区：点赞、评论、举报，适配日夜主题与移动端。

## 接口
- GET/POST/DELETE /api/v1/community/posts/{postId}/like
- GET/POST /api/v1/community/posts/{postId}/comments
- DELETE /api/v1/community/comments/{commentId}
- POST /api/v1/community/reports

## 安全原则
1. 互动目标必须是已发布帖子或已审核评论。
2. 待审、拒绝、隐藏评论不出现在匿名公共列表。
3. 会员只可撤回本人待审核评论。
4. 举报记录仅审核人员可读；目标按提交时的公开状态验证。
5. 点赞和举报均通过数据库唯一索引防止重复记录。
6. 写操作从会员会话推导身份，不信任客户端传入的 memberId。
7. 评论正文和举报描述均有长度限制，写接口有频率限制和同源校验。

## 验收
通过数据库迁移、Lint、TypeScript、Vitest、Next.js build 和 Playwright 后，才可进入代码审查。Phase C 不自动并入 Phase B。