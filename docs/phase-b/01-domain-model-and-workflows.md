# 01 领域模型、权限与业务流程

## 1. 领域模型

| 集合 | 职责 | 关键字段 |
|---|---|---|
| Courses | 课程主档 | title、slug、summary、description、coverImage、category、tags、level、durationMinutes、status、isFree、publishedAt |
| CourseSections | 课程章节 | course、title、description、sortOrder |
| Lessons | 课程课时 | course、section、lessonType、videoAsset、articleBody、externalUrl、durationSeconds、isPreview、status、sortOrder |
| CourseEnrollments | 用户加入课程记录 | member、course、status、enrolledAt、completedAt |
| LessonProgress | 单课时学习进度 | member、course、lesson、positionSeconds、durationSeconds、progressPercent、completedAt、lastViewedAt |

### 课时类型

- `video`：媒体库视频文件；支持 MP4、WebM、QuickTime。
- `article`：Lexical 富文本正文，适用于图文教程。
- `external`：外部课程 URL；客户端以安全外链方式打开。

### 状态

- Course：`draft → in_review → approved → published → offline`。审核人员/编辑/发布角色可管理审核与发布状态；只有 published 对公开 API 可见。
- Lesson：`draft / published / offline`。公开课程详情只返回 published 课时。
- Enrollment：`active / completed`。
- LessonProgress：百分比由服务端根据播放位置和课时总时长计算，客户端不能提交可信的百分比或完成标记。

## 2. 免费规则（V1.0 强制约束）

1. Courses 的 `isFree` 在 Collection hook 中始终强制为 `true`，客户端不能设置。
2. 加入接口只允许已发布且 `isFree === true` 的课程。
3. 加入操作必须由有效、已激活的 Members 会话发起。
4. 不存在订单、支付、收费、订阅解锁或付费课时接口。
5. 后续若产品要收费，必须另立版本与 ADR，不得在本 V1.0 中绕过此约束。

## 3. 权限边界

| 主体 | 课程与课时 | 加入记录 | 学习进度 |
|---|---|---|---|
| 未登录访客 | 仅公开已发布课程目录/详情及预览课时内容 | 不可 | 不可 |
| 已激活会员 | 同访客；加入后可读取全部已发布课时内容 | 仅本人读取、通过 API 加入 | 仅本人读取/写入 |
| 作者 | V1.0 暂不授予课程集合写权限；课程由编辑/审核/发布团队统一维护 | 后台只读 | 后台只读 |
| 编辑/审核/发布人员 | 后台审核、发布、下线 | 后台管理 | 后台管理 |
| 管理员 | 全部运营管理权限 | 全部 | 全部 |

所有涉及会员数据的 Local API 调用必须传入已认证的 `user` 并显式设置 `overrideAccess: false`。仅在先完成服务端身份、课程状态和归属校验后，读取公开内容或计算聚合结果时才可使用 `overrideAccess: true`。

## 4. 业务流程

### 课程运营流程

1. 编辑/课程运营人员在中文后台创建课程草稿。
2. 编排章节并添加视频、图文或外部链接课时。
3. 提交审核（in_review）。
4. 审核人员确认内容、媒体与链接安全后标记 approved。
5. 发布人员将课程状态改为 published；系统写入发布时间。
6. 课程下线后，公开目录与详情 API 不再返回课程；历史报名和学习进度保留用于个人学习记录与运营审计。

### 免费学习流程

1. 访客浏览公开课程目录与课程详情。
2. 点击加入时，服务端校验会员身份、课程状态及免费标记。
3. 创建唯一的 member + course 加入记录；重复请求返回已有记录，不重复创建。
4. 会员读取课时内容，客户端可从服务端读取已保存进度。
5. 播放过程中按合理间隔调用进度 PUT；服务端重新计算百分比。
6. 单课时达到 90% 标记完成；全部已发布课时达到阈值后，课程报名记录变为 completed。

### 跨设备恢复

进度以 `member + lesson` 唯一保存。iOS、Android、PC 使用相同接口读取与写入；客户端本地进度只作为临时缓存，服务端记录为跨设备恢复的最终来源。

## 5. 数据完整性

- `course_enrollments(member_id, course_id)` 唯一索引防止重复加入。
- `lesson_progress(member_id, lesson_id)` 唯一索引保证同一会员同一课时只有一条进度。
- 课程删除级联删除章节、课时、报名与进度；媒体删除采用 set null。
- 课程下线不删除课程数据和学习历史。
- 所有内容集合启用审计 hook。
