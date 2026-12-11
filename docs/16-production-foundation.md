# 16｜生产工程基础设施实施说明

- **版本：** 0.3.0
- **阶段：** Production Foundation
- **状态：** 前台页面、CMS Collections、会员/社区/咨询/订阅 API、初始 PostgreSQL migration、Docker 与 CI 已入库；CI 现会先应用数据库迁移再构建和运行浏览器测试。真实生产服务配置仍待完成。

## 1. 本阶段交付边界

本阶段将静态 HTML 原型之外的生产应用独立建立在仓库根目录：

- Next.js App Router + React + TypeScript：网站与 API。
- Payload CMS 3：内容后台、账号认证、角色权限和审核。
- PostgreSQL：持久化业务数据。
- S3 兼容对象存储：媒体与资源文件，按环境启用。
- SMTP：会员邮箱验证、咨询通知。
- Vitest + Playwright：单元与浏览器冒烟测试。
- Docker Compose：本地 PostgreSQL、Mailpit 和应用容器。
- GitHub Actions：lint、typecheck、unit、build、E2E。

生产前台页面已包括首页、FDE 学院、工程实践、交付中心、资源中心、社区、咨询合作、会员登录/注册、会员工作台及邮件订阅确认/退订页面。正式 Logo 与日/夜主题已从原型同步到生产页面。内容列表和详情通过 Payload 服务端查询已发布数据。HTML 设计原型仍位于 prototype/。构建/开发前通过 scripts/copy-prototype.mjs 将页面和静态资源复制到 public/prototype/，访问路径为 /prototype/index.html。原型浏览器本地存储数据不会自动导入生产数据库。

## 2. 模块与角色

### CMS Collections

| Collection | 用途 | 权限要点 |
|---|---|---|
| users | 内部后台账号 | 首位账号自动成为 super-admin |
| members | 社区会员 | 独立认证集合，启用邮箱验证 |
| content | 知识文章与新闻 | 版本草稿、编辑审核、发布 |
| playbooks | 工程实践指南 | 结构化步骤、验证与风险 |
| cases | 交付案例 | 真实案例必须授权且完成脱敏 |
| resources | 工具与资源 | 下载必须完成许可证与安全审核 |
| community-posts | 社区投稿 | 投稿默认进入审核，不直接公开 |
| categories / tags | 内容分类与标签 | 编辑人员维护 |
| media | 图片、PDF、附件 | 默认私有，扫描通过后方可设为公开 |
| inquiries | 咨询工单 | 仅管理员访问 |
| inquiry-notes | 工单内部备注 | 仅管理员访问，不向公开 API 返回 |
| subscribers | 邮件订阅 | 保存确认与退订状态、令牌哈希 |
| audit-logs | 审计事件 | 仅追加，不提供普通更新/删除接口 |

### 角色

- super-admin：系统最高权限。
- admin：内部账号、咨询工单和系统运营。
- editor：内容编辑与流程管理。
- reviewer：内容、授权、许可和安全审核。
- publisher：发布与撤稿。
- author：创建和修改自己的内容草稿。
- member：社区会员；不得继承任何内部 CMS 权限。

作者不能通过直接提交字段绕过审核状态。真实案例的授权/脱敏字段和资源的许可证/安全审核字段由审核角色管理。

## 3. API 已实现范围

统一 Base Path：/api/v1

| Endpoint | Method | 说明 |
|---|---|---|
| /health | GET | 进程存活检查，不代表数据库就绪 |\n| /ready | GET | PostgreSQL 连接与核心 Schema 就绪检查，失败返回 503 |
| /content | GET | 知识内容列表、关键词与分页 |
| /playbooks | GET | 工程实践列表 |
| /cases | GET | 公开案例列表，含授权/脱敏过滤 |
| /resources | GET | 公开资源列表 |
| /resources/:slug/download | GET | 授权、许可、安全检查后的资源下载 |
| /inquiries | POST | 咨询申请、同意记录、限流和通知 |
| /members/register | POST | 服务端校验后创建会员并触发邮箱验证 |
| /auth/forgot-password | POST | 发起密码重置邮件；响应不暴露邮箱是否注册 |
| /auth/reset-password | POST | 使用一次性令牌重置密码并创建新的会员会话 |
| /members/me | GET / PATCH | 当前会员个人资料 |
| /community/posts | GET / POST | 社区列表与认证投稿 |
| /admin/inquiries | GET | 管理员工单列表 |
| /admin/inquiries/:id | PATCH | 工单状态和负责人 |
| /admin/inquiries/:id/notes | POST | 新建内部工单备注 |
| /subscriptions | POST | 邮箱双重确认订阅 |
| /subscriptions/confirm | POST | 用户在确认页主动点击后验证令牌并启用订阅 |
| /subscriptions/unsubscribe | POST | 用户在退订页主动确认后执行退订 |

Payload 自带 REST API 另外提供认证端点，例如 /api/members/login、/api/members/logout、/api/members/verify/:token，后台账号使用 /api/users/*。会员找回密码通过自定义 /api/v1/auth/forgot-password 与 /api/v1/auth/reset-password 代理 Payload Local API，浏览器只持有 HttpOnly 会话 Cookie，不把 JWT 存入 localStorage。密码重置令牌 1 小时过期、每个账号 60 秒邮件冷却；请求 IP 另有 15 分钟共享限流。重置页使用 no-referrer 策略且在客户端水合后移除 URL 查询令牌，避免令牌进入后续 Referer 和浏览历史。重置成功后 Payload 结束旧会话，应用只向当前浏览器写入新的 HttpOnly Cookie。

## 4. 数据库迁移

初始 schema migration 已提交到 `src/migrations/`，文件由 `payload migrate:create` 从当前 Collection 配置生成，并在隔离 PostgreSQL 上执行验证。迁移目录通过 `payload.config.ts` 固定为 `src/migrations`。

- 本地首次初始化：启动 PostgreSQL 后执行 `npm run payload:migrate`
- 新增/修改 Collection 字段：本地开发环境验证完成后执行 `npm run payload:migrate:create`
- 将新生成的迁移文件（`.ts` 与配套 `.json`，以及 `index.ts`）一并提交
- CI 在构建前执行 `npm run payload:migrate`，确保 sitemap 内容查询和数据库 schema 使用同一版本
- 生产环境应在发布流水线的单独迁移步骤运行，不能让多个应用副本同时迁移

## 5. 本地启动

需要安装 Node.js 24 LTS 与 Docker Compose。

~~~bash
cp .env.example .env
docker compose up -d postgres mailpit
npm ci
npm run payload:migrate
npm run payload:types
npm run dev
~~~

访问：

- 网站：http://localhost:3000
- CMS：http://localhost:3000/admin
- HTML 原型：http://localhost:3000/prototype/index.html
- Mailpit：http://localhost:8025
- Liveness：http://localhost:3000/api/v1/health\n- Readiness：http://localhost:3000/api/v1/ready

首次访问 /admin 创建首个内部账号。该账号自动成为 super-admin。生产环境必须配置随机 PAYLOAD_SECRET，不能复用示例值。

## 6. Docker 启动与数据库迁移\n\n应用容器的 Docker Compose healthcheck 调用 `/api/v1/ready`，只有数据库查询成功后才标记为 healthy；`/api/v1/health` 仅用于判断进程是否存活。就绪检查执行 Payload 对 `users` 集合的轻量查询，确认 PostgreSQL 可连接且应用 Schema 已就绪。

当前 Compose 提供 PostgreSQL、Mailpit 和应用服务。首次部署前必须执行数据库迁移；生产迁移应作为单独、可审查的 release job 执行，不能在多个应用副本启动时并发执行。

本地首次运行建议先启动依赖服务并执行：

~~~bash
docker compose up -d postgres mailpit
npm ci
npm run payload:migrate
# Docker BuildKit 会通过 secret mount 在构建阶段临时提供 PAYLOAD_SECRET；Compose 同时将密钥注入运行容器。请先在 .env 中设置至少 32 字符的随机值。
# 生产模式还必须配置 Upstash Redis REST 变量，否则受限写接口会按 fail-closed 返回 503。
docker compose up --build app
~~~

Next.js 16 默认使用 Turbopack；当前 Payload config alias 由 `next.config.mjs` 的 Webpack alias 提供，因此项目脚本使用 `next dev --webpack` / `next build --webpack`。参考 [Next.js 16 升级文档](https://nextjs.org/docs/app/guides/upgrading/version-16)。

生产环境必须使用托管数据库或独立高可用 PostgreSQL，覆盖备份、恢复、TLS、访问控制和监控。Compose 中的密码仅用于本地演示。

## 7. 环境变量

| 变量 | 用途 | 必需条件 |
|---|---|---|
| PAYLOAD_SECRET | CMS 会话与认证加密 | 所有部署必需，至少 32 字符 |
| DATABASE_URL | PostgreSQL 连接 | 所有部署必需 |
| NEXT_PUBLIC_SITE_URL | 站点基准 URL | 所有部署必需 |
| PAYLOAD_CSRF_ORIGINS | Payload/CORS/CSRF 额外可信 Origin，逗号分隔 | 默认留空，仅在确有跨域前端时配置；不允许通配符 |
| SMTP_HOST / SMTP_PORT | 事务邮件 | 启用会员验证/邮件通知时必需 |
| EMAIL_FROM_ADDRESS | 发件地址 | 配置 SMTP 时必需 |
| INQUIRY_NOTIFICATION_EMAIL | 咨询通知接收人 | 需要邮件告警时配置 |
| S3_BUCKET / S3_ENDPOINT | 对象存储 | 云存储环境配置 |
| S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY | 对象存储凭证 | 使用私有 S3 时必需 |
| S3_PUBLIC_URL | 公开媒体域名 | 使用公开媒体域名时配置 |
| UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN | 多实例共享原子限流 | 生产环境必需；缺失或 Redis 故障时写接口返回 503 |

## 8. 安全边界与待补齐

当前已包含服务端 Zod 校验、公开内容状态过滤、会员/后台身份分离、角色权限、Upstash Redis 原子限流、fail-closed 降级、统一 Same-Origin/Fetch Metadata 写请求校验，以及 Payload 自带 REST/API 的 CSRF 与 CORS Origin 白名单（默认仅站点自身；额外域名必须通过 `PAYLOAD_CSRF_ORIGINS` 显式配置，不使用通配符）、蜜罐字段、敏感工单限制、审核门禁和脱敏审计日志。

上线前还必须补齐或验证：

1. 生产限流代码已接入 Upstash Redis REST 原子计数；上线前必须配置 `UPSTASH_REDIS_REST_URL` 和 `UPSTASH_REDIS_REST_TOKEN`，并验证 Redis 故障时接口按预期返回 503。开发/测试环境在未配置 Redis 时才使用进程内 Map。
2. 上传接入病毒扫描/内容安全服务；目前 scanStatus 是人工审核状态字段，不是自动杀毒程序。非审核角色只能读取 scanStatus=clean 的媒体，且公开媒体必须同时具备 clean 状态和安全审核时间；待扫描文件仅审核人员可读取。
3. 增加隐私政策、用户条款、投稿协议、版权许可与数据保留策略。
4. 对咨询附件实施独立私有存储、格式/MIME 校验和访问审计。
5. 完成邮件发送域名 SPF/DKIM/DMARC、退订令牌流程与投递告警。
6. 会员登录、退出、注册、密码找回和密码重置已有服务端及中文前台流程；上线前仍需增加验证码/反机器人策略，并对邮件送达、退订与账号恢复进行真实 SMTP 环境验收。
7. 完成迁移回滚/恢复演练、备份恢复测试、应用监控和安全扫描。
8. 内容详情已接入 SEO metadata；sitemap 使用动态运行时路由，CMS 路径查询通过 Next.js Data Cache 缓存 1 小时。发布内容按发布状态与发布时间过滤；生产环境需验证 `/sitemap.xml` 在数据库可用时包含 CMS 内容。
9. `package-lock.json` 已提交；CI 与 Docker 构建使用 `npm ci`。更新依赖时必须同步更新锁文件并通过依赖安全审计。
10. 部署前执行完整 Playwright 测试、移动端视觉回归和第三方依赖审计。
11. Newsletter 当前采用双重确认：确认令牌 24 小时过期，退订令牌最长有效 5 年且一次性使用；邮件链接仅打开确认页，用户主动点击按钮后才写入状态，避免邮件安全扫描器预取链接时误订阅/误退订。正式运营前仍需补齐隐私政策与订阅数据保留策略。

## 9. 验收门禁

- npm run lint、npm run typecheck、npm run test 和 npm run build 必须通过。
- npm run test:e2e 的首页、存活探针与就绪探针冒烟测试通过。\n- 部署后 `/api/v1/health` 返回 200；PostgreSQL 可用且迁移完成时 `/api/v1/ready` 返回 200，否则就绪探针返回 503，不能把不可用实例加入流量池。
- 普通会员不能访问任何后台、咨询工单或内部备注。
- 作者只能操作自己的草稿；不可自行发布或篡改审核字段。
- 公开内容必须通过发布状态过滤；草稿请求不能泄露存在性。
- 真实客户案例授权与脱敏未通过时不可被公开 API 查询。
- 资源文件必须满足许可、安全扫描与公开策略；未扫描媒体不得对普通作者、会员或匿名访客开放，公开媒体必须通过 clean 状态与安全审核时间门禁。
- 生产配置不得使用仓库中的本地密钥、数据库密码或 Mailpit。
