# 社区互动与内容治理契约

## 帖子点赞
GET /api/v1/community/posts/{postId}/like：公开读取已发布帖子点赞数；登录会员额外返回自己的 liked 状态。
POST 同路径：需要有效会员会话；相同会员重复点赞幂等。
DELETE 同路径：仅删除当前会员自己的点赞关系；重复取消幂等。

## 评论
GET /api/v1/community/posts/{postId}/comments：公开读取已审核通过的评论；登录会员额外看到自己待审核评论的状态。默认 30 条，最大 50 条。
POST 同路径：需要有效会员会话、同源 JSON 请求。正文 2–2000 字符。服务端确认帖子已发布后创建，状态固定为 pending；创建成功不代表公开。
DELETE /api/v1/community/comments/{commentId}：只允许评论作者撤回自己仍处于 pending 状态的评论。

评论状态：
| 状态 | 含义 | 公开列表 |
|---|---|---|
| pending | 待审核 | 不公开，作者本人可见 |
| approved | 已通过 | 公开 |
| rejected | 未通过 | 不公开 |
| hidden | 已隐藏 | 不公开 |

## 举报
POST /api/v1/community/reports：需要有效会员会话、同源 JSON 请求。目标类型为 post 或 comment，目标必须是公开帖子或已审核评论。每位会员对同一目标只能提交一条举报。举报内容仅审核人员可见。

举报原因：spam、harassment、privacy、copyright、misinformation、other。
处理状态：new、reviewing、resolved、dismissed。

## 限流与数据边界
- 点赞：每位会员每小时最多 120 次写操作。
- 评论：每位会员每小时最多 20 次提交。
- 举报：每位会员每小时最多 5 次提交。
- 评论正文最大 2000 字符；举报补充说明最大 1000 字符。
- 会员身份始终从会话推导。
- Collection 后台字段权限与业务 API 权限分离，客户端不能绕过审核直接写入点赞/评论/举报记录。
- 生产环境通过 Upstash Redis REST 执行原子 INCR + PEXPIRE 固定窗口计数；所有应用实例共享同一限流桶。
- 生产部署必须配置 `UPSTASH_REDIS_REST_URL` 与 `UPSTASH_REDIS_REST_TOKEN`。缺失配置或 Redis 不可用时，写操作限流检查失败关闭并返回 503，不回退到进程内计数。
- 本地开发和自动化测试在未配置 Redis 时使用进程内 Map；该模式不适用于多实例生产环境。
- 关注：每位会员每小时最多 60 次关注写操作。

## 作者关注关系

### GET /api/v1/community/members/{memberId}/follow

公开读取活跃会员的公开资料（显示名称、岗位、简介）、粉丝数和关注人数。登录会员额外获得是否已关注目标会员及是否为本人。

### POST /api/v1/community/members/{memberId}/follow

需要有效会员会话和同源请求。只能关注活跃会员，不能关注自己。对已有关系重复关注幂等。会员身份由会话推导。

### DELETE /api/v1/community/members/{memberId}/follow

需要有效会员会话和同源请求。只删除当前会员建立的关注关系。已被关注人停用时仍允许取消关注。

### GET /api/v1/me/follows?type=following|followers

需要有效会员会话。仅返回当前会员关注或粉丝中的活跃会员公开资料，默认 50 条，最大 100 条；不返回邮箱等私密字段。

关系由 `member-follows` 唯一约束，数据库同时通过 CHECK 约束禁止自我关注。普通会员不能直接通过 Payload Collection API 创建或修改关注记录。


## 公开会员主页

`/community/members/{memberId}` 是公开会员主页，仅允许查看活跃会员的显示名称、岗位、个人简介、关注方向、关注数及已发布社区投稿。公开投稿最多展示 20 篇；草稿、审核中、要求修改和未通过的投稿不会进入主页。

社区动态中的作者入口、帖子详情作者信息和个人关注/粉丝名单均可跳转到该主页。会员邮箱、认证信息及私密资料不会公开。


## 关注动态流

`GET /api/v1/community/posts?feed=following` 需要有效会员会话。服务端根据当前会员的关注关系，先筛选仍然活跃的被关注会员，再读取这些作者的已发布帖子；支持分页与关键词搜索。没有关注关系时返回空列表。未登录用户请求关注流返回 401；推荐流保持公开可读。

## 请求来源与 CSRF 安全

- 所有基于会员会话的状态变更接口，在读取会话和执行写操作前调用 `isSameOriginMutation`。
- 浏览器请求出现 `Sec-Fetch-Site: cross-site` 时一律拒绝；存在 `Origin` 时，必须与当前请求 origin 或 `NEXT_PUBLIC_SITE_URL` 配置的 origin 完全一致（包含协议、主机和端口）。
- 缺少 `Origin` 的非浏览器 API 客户端仍可使用现有认证机制；浏览器端写请求必须正常发送来源头。带 JSON 请求体的接口必须使用 `Content-Type: application/json`。
- 上述检查已用于社区投稿、评论、评论撤回、点赞、关注、举报、本人投稿编辑、会员资料、免费课程报名、课程完成/进度、收藏和最近浏览等写接口；也已用于登录、退出、令牌刷新、邮箱验证、会员注册、企业咨询、邮件订阅申请/确认/取消等公开或认证写接口。
- 管理后台线索状态修改和内部备注新增同样执行来源校验，并强制 JSON Content-Type。管理接口仍需通过 Payload 管理员身份与角色校验；来源校验不替代权限校验。
- Payload 自带的 `/api/*` REST/认证 API 也启用 `csrf` 与 `cors` 白名单；默认只允许 `NEXT_PUBLIC_SITE_URL`，需要独立前端域名时，必须通过 `PAYLOAD_CSRF_ORIGINS` 逐个列出绝对 HTTP(S) Origin。跨站浏览器请求只有在 Origin 被显式列入可信列表时才允许，不配置通配符。
