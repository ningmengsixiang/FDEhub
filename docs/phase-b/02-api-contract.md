# 02 统一 API 契约

Base URL：`/api/v1`  
认证：`Authorization: JWT <Payload JWT>`  
成功响应：`{ "data": ..., "meta": { "requestId": "..." } }`  
错误响应：`{ "error": { "code": "...", "message": "...", "requestId": "..." } }`

## 1. 课程目录

### GET /courses

公开接口。

查询参数：
- `page`：页码，默认 1。
- `limit`：每页条数，默认 20，最大 50。
- `q`：标题/简介关键词，最多 100 字符。
- `level`：beginner、intermediate、advanced。

仅返回 `status=published` 的课程。响应含课程摘要、封面、分类、标签、讲师、难度、时长、免费标记和分页信息。

## 2. 课程详情

### GET /courses/{courseId}

公开接口。只允许读取已发布课程。返回课程详情、章节列表、已发布课时目录和 `enrolled` 状态。

- 未加入会员与访客：只返回明确设置 `isPreview=true` 的课时正文/媒体/外链。
- 已加入会员：返回全部已发布课时内容。
- 草稿、审核中、已下线课程均返回 RESOURCE_NOT_FOUND。

## 3. 加入免费课程

### POST /courses/{courseId}/enroll

需要有效会员 JWT。

服务端校验：
- 会员属于 Members 集合且 status=active；
- 课程存在且 status=published；
- 课程 isFree=true。

重复加入幂等，返回已有 enrollment。成功首次创建返回 HTTP 201。

## 4. 我的课程

### GET /me/courses

需要有效会员 JWT；PC Web 也可通过登录时设置的 HttpOnly Cookie 建立同一会员会话。仅返回当前会员自己的、仍处于已发布状态的免费课程，并聚合已发布课时总数、已完成课时数、完成百分比和最近学习时间。封面图片仅在媒体公开且安全审核状态为 clean 时返回。

### GET /me/community-posts

需要有效会员 JWT 或 PC Web HttpOnly Cookie。严格按当前会员 ID 查询本人投稿，返回草稿、审核中、需要修改、已发布和未通过记录，以及本人可见的审核意见；接口不会返回其他会员的投稿。

### GET /me/community-posts/{postId}

需要有效会员 JWT 或 PC Web HttpOnly Cookie。仅可读取当前会员自己的草稿或“需要修改”的投稿，返回原始正文文本和本人可见的审核意见。已发布、审核中或其他会员的投稿均返回 RESOURCE_NOT_FOUND。

### PATCH /me/community-posts/{postId}

仅允许当前会员修改本人草稿或“需要修改”的投稿。请求字段为 `postType`、`title`、`topic`、`summary` 和 Lexical `body`。服务端原子性地限定会员 ID 与可编辑状态，保存后将状态改为 `in_review` 并清除旧审核意见；会员不能自行更改作者、审核状态或审核意见。

## 5. 课时进度

### GET /courses/{courseId}/lessons/{lessonId}/progress

需要有效会员 JWT，且必须已加入该课程。未保存过进度时返回 0。

### PUT /courses/{courseId}/lessons/{lessonId}/progress

请求：

```json
{
  "positionSeconds": 125
}
```

服务端校验课时属于指定课程且已发布，校验加入记录，并从课时主数据读取总时长（客户端不能伪造时长）。播放位置由服务端限制在课时总时长内，百分比按 `positionSeconds / durationSeconds * 100` 计算，最多 100。达到 90% 时标记课时完成；全部已发布课时完成后，课程 enrollment 自动完成。

### POST /courses/{courseId}/lessons/{lessonId}/complete

用于图文与外部链接课时的显式完成操作，需要有效会员 JWT 和课程报名记录。服务端校验课程/课时均已发布、课时属于指定课程且课时类型不是 video；完成时间和 100% 状态由服务端生成。视频课必须使用上方 PUT 进度接口，不允许通过该端点伪造完成。

## 6. 我的收藏与最近浏览

### GET /me/bookmarks

需要有效会员 JWT 或 PC Web HttpOnly Cookie。默认返回当前会员最近保存的收藏；可使用 `targetType` 与 `targetId` 查询某一项是否已收藏。返回前服务端会重新校验目标内容仍处于公开发布状态。

### POST /me/bookmarks

请求体：`{ "targetType": "content", "targetId": "12" }`。目标类型支持 content、playbooks、cases、resources、community-posts、courses。服务端从会话推导会员身份，只允许收藏当前已公开的内容；重复收藏幂等，每位会员最多保存 200 条。

### DELETE /me/bookmarks

使用相同请求体删除当前会员自己的收藏。服务端强制附加当前会员 ID，不允许删除其他会员记录。

### GET /me/recent-views

需要有效会员 JWT 或 PC Web HttpOnly Cookie。返回当前会员最近 30 条浏览记录，读取时重新校验目标仍处于公开发布状态。

### POST /me/recent-views

使用相同目标格式记录最近浏览。相同会员和目标只保留一条记录，重复访问更新浏览时间；超出 30 条的旧记录自动清理。

### DELETE /me/recent-views

清空当前会员自己的最近浏览记录，不影响其他会员的记录或收藏。

收藏和浏览仅保存目标 ID 与展示快照，不复制文章正文、课程视频或资源文件。已下线内容、草稿、未授权真实案例不会通过会员个人列表再次暴露。

### GET /me/inquiries

需要有效会员 JWT 或 PC Web HttpOnly Cookie。只返回通过登录会员会话创建并关联到当前会员 ID 的咨询申请，包含咨询编号、类型、需求描述、会员自己提供的联系方式、状态和提交时间。匿名提交的历史申请不会仅凭邮箱自动关联。接口不返回负责人、内部跟进记录、运营备注或风控字段。

## 8. 安全与兼容

- iOS、Android 使用 `Authorization: JWT <token>`；PC Web 使用 HttpOnly Cookie，由服务端解析为相同 Payload JWT 会话。所有客户端使用同一 API 和相同字段语义。
- 客户端不得传 memberId、progressPercent、completedAt、isFree 作为可信数据。
- API 从 JWT 推导会员身份；所有会员数据查询都附加 member 条件。PC Web 使用 HttpOnly Cookie 建立同一会话，客户端不能伪造 memberId。
- 统一返回 requestId，服务端日志不得记录 JWT、密码或完整敏感请求体。
- 当前 Payload 3.94.2 的 JWT 续期限制沿用 Phase A 文档：过期 token 仍需重新登录，本 Phase 不改变认证协议。
