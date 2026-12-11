# 09｜API 契约（MVP）

## 1. 通用约定

- Base path：\`/api/v1\`。
- JSON 请求/响应；UTF-8；时间使用 ISO 8601 UTC。
- 列表分页：\`page\`、\`pageSize\`；服务端设置最大 pageSize（建议 50）。
- 错误格式统一：\`{ "error": { "code": "VALIDATION_ERROR", "message": "...", "requestId": "...", "fields": {} } }\`。
- 公开端点只返回 \`published\`、未归档、当前 locale 可见的数据。
- 管理端端点要求认证、RBAC 和审计。
- 对可重复提交的 POST 使用幂等键或重复提交检测。

## 2. Public API

### \`GET /content\`

查询参数：\`type\`, \`category\`, \`tag\`, \`q\`, \`sort=latest|relevance\`, \`page\`, \`pageSize\`, \`locale\`。

响应：

\`\`\`json
{
  "data": [
    {
      "id": "uuid",
      "type": "article",
      "slug": "fde-delivery-basics",
      "title": "FDE 项目交付基础",
      "excerpt": "从业务发现到生产交付的基本方法。",
      "category": {"name": "FDE Fundamentals", "slug": "fde-fundamentals"},
      "author": {"displayName": "编辑部"},
      "publishedAt": "2026-12-01T08:00:00Z",
      "updatedAt": "2026-12-03T08:00:00Z"
    }
  ],
  "pagination": {"page": 1, "pageSize": 12, "total": 1, "totalPages": 1}
}
\`\`\`

### \`GET /content/{type}/{slug}\`

返回内容详情、正文、来源、标签、作者、相关文章和 SEO 信息。若非公开或不存在，统一返回 404，避免泄露草稿存在性。

### \`GET /categories\`

返回公开内容正在使用的分类树。

### \`GET /search?q=...\`

返回统一搜索结果。空 query 返回 400；对 query 长度、特殊字符和请求频率进行限制。

### \`GET /resources/{slug}/download\`

校验资源已公开且可下载，记录资源访问事件，再返回短时签名 URL 或安全重定向。不能直接公开私有对象存储密钥。

## 3. Inquiry API

### \`POST /inquiries\`

请求示例：

\`\`\`json
{
  "serviceType": "ai_deployment",
  "description": "希望评估企业内部知识库 Agent 的部署架构……",
  "contactEmail": "contact@example.com",
  "displayName": "Alex",
  "industry": "专业服务",
  "consent": true
}
\`\`\`

成功响应：\`201 Created\`

\`\`\`json
{
  "data": {
    "inquiryNo": "FDE-2026-000123",
    "status": "new",
    "message": "申请已提交。请留意你提供的联系方式。"
  }
}
\`\`\`

服务端校验：服务类型枚举、描述长度、邮箱格式、至少一个联系方式、同意状态、附件类型/大小、速率限制、垃圾信息检测。返回中不得暴露内部负责人和内部备注。

## 4. Subscription API

- \`POST /subscriptions\`：提交邮箱并发送双重确认邮件。
- \`GET /subscriptions/confirm?token=...\`：验证一次性令牌的哈希匹配和有效期。
- \`POST /subscriptions/unsubscribe\`：通过一次性退订令牌执行退订。

令牌只存哈希；确认和退订接口防止被第三方页面滥用；订阅成功页面不得泄露其他用户状态。

## 5. Membership Authentication API

### `POST /auth/forgot-password`

请求体：

```json
{ "email": "member@example.com" }
```

服务端仅接受同源或显式可信来源的 JSON 请求，按 IP 使用共享限流。为避免账号枚举，无论邮箱是否存在或是否符合重置条件，都会返回相同的 `202 Accepted` 提示。只有已存在且符合条件的会员才会收到邮件。SMTP 未配置或共享限流不可用时返回服务不可用，不执行账号查询。

### `POST /auth/reset-password`

请求体：

```json
{ "token": "<one-time-reset-token>", "password": "<new-password-at-least-12-characters>" }
```

令牌有效期为 1 小时且只能使用一次；密码最少 12 位。成功后服务端通过 HttpOnly、SameSite=Lax Cookie 建立新的会员会话，JWT 不写入响应 JSON 或浏览器 localStorage。Payload 负责令牌校验和旧会话失效；无效、过期或已使用的令牌返回统一错误。

## 6. CMS API（受保护）

- \`GET /admin/content\`：筛选内容和状态。
- \`POST /admin/content\`：创建草稿。
- \`PATCH /admin/content/{id}\`：更新草稿或执行有权限的状态迁移。
- \`POST /admin/content/{id}/review\`：提交审核/通过/退修。
- \`POST /admin/content/{id}/publish\`：发布或定时发布。
- \`POST /admin/assets\`：安全上传并扫描。
- \`GET/PATCH /admin/inquiries/{id}\`：查看并更新咨询状态。
- \`GET /admin/audit-logs\`：管理员审计查询。

所有管理端 API 必须校验用户角色、对象权限和 CSRF 策略，并记录关键操作。

## 7. 状态码

- 200：成功读取/更新。
- 201：资源创建成功。
- 202：异步任务已接受（如邮件任务）。
- 400：请求格式错误。
- 401：未认证。
- 403：无权限。
- 404：资源不存在或不可公开。
- 409：状态冲突/重复请求。
- 422：字段校验失败。
- 429：请求过于频繁。
- 500：服务端错误，返回 requestId，不暴露堆栈。

## 8. API 验收

- 未认证用户无法访问任一管理端写接口。
- 普通编辑不能执行仅发布者/管理员可执行的发布操作。
- 所有列表有上限分页，不允许无界查询。
- 草稿和未授权案例不能通过公开端点获取。
- 所有表单由服务端再次校验，不能依赖前端校验。
- 错误响应不包含堆栈、SQL、密钥和个人敏感信息。
