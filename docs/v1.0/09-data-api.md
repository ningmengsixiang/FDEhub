# 09｜数据模型与统一 API 契约

## 1. 核心数据实体
| 实体 | 关键字段/职责 |
|---|---|
| User | email、认证字段、emailVerified、status |
| UserProfile | userId、username、displayName、avatar、bio、visibility |
| ProfessionalProfile | specialties、interests、selfReportedSkills、links |
| AuthIdentity | userId、provider、providerSubject（第三方登录预留） |
| DeviceSession | userId、refreshTokenHash、deviceId、expiresAt、revokedAt |
| Content | type、slug、title、summary、body、status、authorId、sourceId、publishedAt |
| ContentSource | sourceName、sourceUrl、originalPublishedAt、license、attribution |
| Article | contentId、articleType(industry_news/engineering_practice/editorial)、editorNote、caseDisclosure |
| Course | contentId、providerType、providerName、learningObjectives、difficulty、free=true |
| CourseSection | courseId、title、sortOrder |
| Lesson | sectionId、type(video/rich_text/external_link)、videoAssetId/richText/externalUrl |
| LearningEnrollment | userId、courseId、enrolledAt、status |
| LearningProgress | userId、lessonId、positionSeconds、progressPercent、completedAt、revision |
| Topic/TopicItem | 专题元数据与有序关联内容 |
| CommunityPost/PostMedia | authorId、body、postType、status、media |
| Comment | targetType、targetId、authorId、parentId、body、status |
| Reaction | userId、targetType、targetId、type |
| Follow | followerId、followedUserId |
| Bookmark | userId、targetType、targetId |
| Tool | slug、name、websiteUrl、description、license、status |
| EngineeringScenario | slug、name、description |
| Solution/ToolSolution | 问题、前提、步骤、验证、风险及工具关联 |
| Notification | userId、type、target、readAt |
| GrowthEvent | userId、eventType、sourceEntity/sourceId、evidenceLevel |
| Creator/Organization | 后期归属预留；V1.0 不开放自助入驻 |
| AuditLog | actorId、action、target、reason、createdAt |

## 2. 关键约束
- LearningProgress 对 userId + lessonId 唯一。
- Reaction 对 userId + targetType + targetId + type 唯一。
- Bookmark 对 userId + targetType + targetId 唯一。
- Follow 对 followerId + followedUserId 唯一，禁止自关注。
- AuthIdentity 对 provider + providerSubject 唯一。
- video 课时才允许 videoAssetId；rich_text 才允许 richText；external_link 才允许 HTTPS externalUrl。
- V1.0 Course.free 必须为 true；服务端拒绝收费状态。
- 内容公开状态、审核状态分离建模；私有数据不进入公开搜索。

## 3. API 规范
Base path：/api/v1；JSON UTF-8；UTC ISO 8601；分页默认 20、最大 50。统一成功结构 {data, meta:{requestId,pagination}}；失败结构 {error:{code,message,fields,requestId}}。OpenAPI 3.1 需在实现阶段生成 docs/v1.0/openapi.yaml，并作为三端契约测试源。

## 4. 端点目录
| 方法 | 路径 | 说明 |
|---|---|---|
| POST | /auth/register | 邮箱注册 |
| POST | /auth/verify-email | 邮箱验证 |
| POST | /auth/resend-verification | 重发验证 |
| POST | /auth/login | 登录 |
| POST | /auth/refresh | 刷新会话 |
| POST | /auth/logout | 退出/撤销会话 |
| POST | /auth/forgot-password | 忘记密码 |
| POST | /auth/reset-password | 重置密码 |
| GET/PATCH | /me | 当前用户资料 |
| GET | /home | 首页聚合内容 |
| GET | /news、/news/{slug} | 资讯列表/详情 |
| GET | /articles/{slug} | 文章详情 |
| GET | /courses、/courses/{slug} | 免费课程列表/详情 |
| POST | /courses/{id}/enroll | 加入学习 |
| GET | /learning/progress | 学习进度 |
| PUT | /learning/lessons/{id}/progress | 更新课时进度 |
| POST | /learning/lessons/{id}/complete | 完成课时 |
| GET | /topics/{slug} | 专题详情 |
| GET | /community/feed | 社区信息流 |
| POST | /community/posts | 发布动态 |
| GET/PATCH/DELETE | /community/posts/{id} | 查看/编辑/删除 |
| GET/POST | /community/posts/{id}/comments | 评论列表/发布 |
| PUT/DELETE | /interactions/{type}/{id}/like | 点赞/取消 |
| PUT/DELETE | /interactions/{type}/{id}/bookmark | 收藏/取消 |
| PUT/DELETE | /users/{id}/follow | 关注/取消 |
| GET | /tools、/tools/{slug} | 工具列表/详情 |
| GET | /scenarios/{slug}、/solutions/{slug} | 场景/方案 |
| GET | /search | 全局搜索 |
| GET | /notifications | 通知 |
| PATCH | /notifications/{id} | 已读 |
| POST | /uploads/presign | 申请短时上传凭证 |
| POST | /reports | 举报 |

## 5. 进度与幂等
客户端传 lessonId、positionSeconds、progressPercent、completed、clientUpdatedAt、revision。服务端校验课时类型；使用 revision/updatedAt 防止旧设备覆盖；完成状态不可回退。点赞/收藏/关注采用唯一约束和幂等 PUT/DELETE。

## 6. 认证安全
目标采用短时 access token + 可轮换 refresh token；refresh token 服务端存哈希并可按设备撤销。iOS Keychain、Android Keystore 加密存储；Web 使用 HttpOnly 安全 Cookie。具体实现先做 Payload Auth 适配验证，再锁定技术方案。忘记密码响应不得泄露邮箱是否存在。

## 7. 上传和视频
先申请上传凭证，再上传限定对象，再确认上传；后端检查归属、MIME、大小、文件签名和扫描状态。视频播放使用短时签名 URL/播放清单。客户端不持有 S3 长期密钥。

## 8. 错误码
AUTH_INVALID_CREDENTIALS、AUTH_EMAIL_NOT_VERIFIED、AUTH_SESSION_EXPIRED、AUTH_RATE_LIMITED、VALIDATION_ERROR、RESOURCE_NOT_FOUND、FORBIDDEN、CONTENT_UNAVAILABLE、DUPLICATE_ACTION、UPLOAD_REJECTED、PROGRESS_CONFLICT、RATE_LIMITED、INTERNAL_ERROR。不得返回堆栈、SQL 或密钥。
