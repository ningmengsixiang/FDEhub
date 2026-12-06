# 08｜核心数据模型

## 1. 建模原则

- 使用 UUID 主键；时间统一存 UTC，展示时转换时区。
- 内容主体与多语言翻译分离，避免未来双语时重复复制业务关系。
- 公开状态通过服务端查询条件控制，不依赖前端隐藏。
- 个人信息字段最小化，并配置保留期限和访问审计。

## 2. 核心实体

### \`users\`

\`id\`, \`email\`, \`display_name\`, \`avatar_url\`, \`status\`, \`created_at\`, \`updated_at\`, \`last_login_at\`。密码/凭证优先交由成熟认证服务管理，不自行存储明文密码。

### \`roles\` / \`user_roles\`

角色与用户多对多关系；角色示例 \`admin\`, \`editor\`, \`reviewer\`, \`publisher\`, \`author\`。

### \`authors\`

\`id\`, \`user_id nullable\`, \`display_name\`, \`bio\`, \`avatar_url\`, \`website_url\`, \`social_links_json\`, \`is_public\`, \`created_at\`, \`updated_at\`。

### \`content_items\`

\`id\`, \`content_type\`, \`slug\`, \`locale\`, \`title\`, \`excerpt\`, \`body\`, \`cover_asset_id nullable\`, \`status\`, \`author_id\`, \`seo_title\`, \`seo_description\`, \`canonical_url nullable\`, \`published_at nullable\`, \`updated_at\`, \`created_at\`, \`reading_minutes nullable\`, \`is_featured\`, \`archived_at nullable\`。

唯一约束建议：\`(locale, content_type, slug)\`。

### \`categories\`

\`id\`, \`parent_id nullable\`, \`slug\`, \`name\`, \`description\`, \`sort_order\`, \`is_active\`。

### \`content_categories\`

\`content_id\`, \`category_id\`，联合主键。

### \`tags\` / \`content_tags\`

标签主表与内容多对多关系。标签应受控维护，避免同义词重复。

### \`content_revisions\`

\`id\`, \`content_id\`, \`revision_no\`, \`snapshot_json\`, \`changed_by\`, \`change_summary\`, \`created_at\`。快照应限制体积并考虑对象存储归档。

### \`sources\`

\`id\`, \`content_id\`, \`source_type\`, \`title\`, \`url\`, \`publisher\`, \`published_at nullable\`, \`accessed_at\`, \`license_note\`, \`notes\`。

### \`assets\`

\`id\`, \`storage_key\`, \`original_filename\`, \`mime_type\`, \`size_bytes\`, \`alt_text\`, \`checksum\`, \`scan_status\`, \`uploaded_by\`, \`created_at\`。不要将公开对象存储路径当作权限控制。

### \`playbook_details\`

\`content_id\`, \`scope\`, \`prerequisites_json\`, \`steps_json\`, \`verification_json\`, \`risks_json\`, \`version_label\`, \`reviewed_at\`。

### \`case_details\`

\`content_id\`, \`case_kind\`, \`industry\`, \`problem\`, \`solution\`, \`implementation\`, \`outcomes_json\`, \`authorization_status\`, \`authorization_note\`, \`redaction_status\`, \`reviewed_at\`。不得保存不必要的客户机密。

### \`resource_details\`

\`content_id\`, \`resource_kind\`, \`source_url\`, \`download_asset_id nullable\`, \`version_label\`, \`license_name\`, \`license_url\`, \`maintenance_status\`, \`platforms_json\`, \`security_reviewed_at\`。

### \`inquiries\`

\`id\`, \`inquiry_no\`, \`service_type\`, \`description\`, \`contact_email nullable\`, \`contact_method nullable\`, \`display_name nullable\`, \`company nullable\`, \`industry nullable\`, \`status\`, \`assigned_to nullable\`, \`consent_at\`, \`created_at\`, \`updated_at\`, \`closed_at nullable\`。

内部备注放入独立 \`inquiry_notes\` 表并限制角色访问。上传附件使用独立资产表和更严格的访问策略。

### \`subscribers\`

\`id\`, \`email_normalized\`, \`status\`, \`confirmation_token_hash nullable\`, \`confirmed_at nullable\`, \`unsubscribed_at nullable\`, \`consent_text_version\`, \`created_at\`, \`updated_at\`。邮箱唯一性与响应文案要避免账号枚举风险。

### \`audit_logs\`

\`id\`, \`actor_user_id\`, \`action\`, \`entity_type\`, \`entity_id\`, \`request_id\`, \`metadata_redacted_json\`, \`created_at\`。禁止把秘密、令牌或完整敏感表单内容写入 metadata。

### \`redirects\`

\`id\`, \`source_path\`, \`destination_path\`, \`status_code\`, \`created_at\`；用于 slug 变更后的 301/308 跳转。

### \`analytics_events\`（可选）

建议优先使用外部分析服务；若自建，只存必要事件字段和匿名标识，设置保留期限。

## 3. 主要关系

\`\`\`text
users 1---0..1 authors
users *---* roles
authors 1---* content_items
content_items *---* categories
content_items *---* tags
content_items 1---* sources
content_items 1---* content_revisions
content_items 1---0..1 playbook_details
content_items 1---0..1 case_details
content_items 1---0..1 resource_details
users 1---* audit_logs
users 0..1---* inquiries (assignee)
\`\`\`

## 4. 索引建议

- \`content_items(status, published_at desc)\`。
- \`content_items(locale, content_type, slug)\` 唯一索引。
- \`content_items(is_featured, status, published_at desc)\`。
- \`content_categories(category_id, content_id)\`、\`content_tags(tag_id, content_id)\`。
- PostgreSQL 全文检索 GIN 索引（对标题、摘要、正文建立权重）。
- \`inquiries(status, created_at desc)\`、\`inquiries(assigned_to, status)\`。
- \`subscribers(email_normalized)\` 唯一索引（结合规范化和隐私策略）。
- \`audit_logs(entity_type, entity_id, created_at desc)\`。

## 5. 数据保留和隐私

咨询线索、订阅记录、附件、审计日志分别定义保留期；到期删除或匿名化。数据导出、删除、更正请求应有处理流程。保留期需结合业务和适用法律最终确认。

## 6. 状态枚举

内容：\`draft\`, \`in_review\`, \`revision_requested\`, \`approved\`, \`scheduled\`, \`published\`, \`archived\`。  
咨询：\`new\`, \`need_info\`, \`evaluating\`, \`contacted\`, \`closed\`, \`spam\`。  
订阅：\`pending\`, \`active\`, \`unsubscribed\`, \`bounced\`。  
资源维护：\`maintained\`, \`limited_support\`, \`deprecated\`, \`unverified\`。
