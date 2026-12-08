# Phase A｜后端基础适配实施记录

日期：2026-12-08
分支：\`feat/fdehub-phase-a-foundation\`
状态：第一批代码已提交；待 CI、预发布环境和原生端联调验证。

## 1. 本批次代码改动

| 文件 | 变更 |
|---|---|
| \`src/server/api-response.ts\` | 新增统一成功/失败响应、requestId 和响应头 |
| \`src/app/api/v1/auth/login/route.ts\` | 新增会员邮箱密码登录，显式执行 Members 登录访问控制 |
| \`src/app/api/v1/auth/verify-email/route.ts\` | 新增会员邮箱验证 |
| \`src/app/api/v1/auth/refresh/route.ts\` | 适配 Payload 原生 refresh-token REST 能力 |
| \`src/app/api/v1/auth/logout/route.ts\` | 适配 Payload 原生 logout REST 能力，撤销当前 session |
| \`src/app/api/v1/members/register/route.ts\` | 统一响应结构、错误码、requestId |
| \`src/app/api/v1/members/me/route.ts\` | 统一响应结构、严格字段校验、空 PATCH 拒绝 |
| \`tests/api-response.test.ts\` | requestId 安全格式与生成规则测试 |

## 2. 已确认的 Payload 版本约束

当前仓库依赖 \`payload@3.94.2\`。核对该版本的认证配置类型和官方文档后确认：

- Members 已启用 \`verify: true\`、\`useSessions: true\`，并设置 7 天 \`tokenExpiration\`。
- Payload 3.94.2 支持 Local API \`login\`、\`verifyEmail\`，REST API 提供 \`refresh-token\`、\`logout\`。
- **Payload 3.94.2 的认证配置类型尚无 \`refreshTokens\` 选项。** 新版 Payload 文档虽然提供轮换 refresh token，但不能把新版能力直接写进当前版本配置。
- 因此本批次的 \`/auth/refresh\` 是“有效 access token 刷新”，不是“过期后 refresh token 轮换”。用户必须在 access token 过期前刷新；过期后重新登录。
- \`useSessions: true\` 可使当前会话具备服务端撤销能力；\`/auth/logout\` 调用 Payload 原生 logout 以结束当前 session。

**重要限制：** 当前方案可作为 V1.0 认证适配第一步，但尚未达到“短时 access token + 可在过期后轮换 refresh token”的目标。不得在 iOS/Android 上把当前 7 天 JWT 当成最终生产认证方案。进入正式发布前必须二选一并形成 ADR：
1. 将 Payload 升级到经过兼容性验证、正式支持 \`auth.refreshTokens\` 的版本，启用轮换 refresh token；
2. 保持 Payload 版本并设计独立 DeviceSessions/refresh token 存储、轮换、重放检测和撤销机制。

优先评估方案 1；必须在隔离分支升级依赖、运行迁移和全量测试，不得直接在本分支盲目升级。

## 3. 客户端调用约定

- 登录：\`POST /api/v1/auth/login\`，返回 \`accessToken\`、\`tokenType=JWT\`、\`expiresAt\`、会员公开资料。
- 后续受保护请求：\`Authorization: JWT <accessToken>\`。
- 当前会员：\`GET/PATCH /api/v1/members/me\`。
- 邮箱验证：\`POST /api/v1/auth/verify-email\`，body 为 \`{ "token": "..." }\`。
- 续期：\`POST /api/v1/auth/refresh\`，携带尚未过期的 JWT。
- 退出：\`POST /api/v1/auth/logout\`，携带当前 JWT；服务端结束当前 Payload session。
- iOS Token 存储使用 Keychain；Android 使用 Android Keystore 保护的安全存储；Web 不应把 JWT 放入 localStorage。

## 4. 安全注意事项

- 登录失败统一返回认证失败，不向客户端暴露邮箱是否存在。
- 登录按 IP 和邮箱双维度限流；当前限流器是进程内 Map，仅适用于单实例开发/验证。生产多实例必须替换为 Redis/托管 KV 的原子限流。
- refresh/logout 代理仅转发到配置的站点 origin；生产环境必须设置 HTTPS 的 \`NEXT_PUBLIC_SITE_URL\`，避免从不可信 Host 构造内部请求目标。
- 不记录密码、JWT、验证 token；日志仅记录错误类型。
- 邮箱验证、登录和会员资料响应统一返回 requestId。
- 后台 Users 与社区 Members 仍是两个独立认证域。

## 5. 本批次尚未完成

- 未新增独立 DeviceSessions Collection。
- 未实现 refresh token 过期后续期和轮换。
- 未实现忘记密码/重置密码的 V1 统一包装接口。
- 未把内存限流替换为 Redis。
- 未执行 typecheck、lint、Vitest、Playwright 或生产部署验证。
- 未进行 iOS/Android 真机登录、续期、退出联调。

## 6. 合并门禁

本分支合并前至少需要：
1. CI 中 typecheck、lint、Vitest 全部通过。
2. Payload 3.94.2 实际环境验证 login、verifyEmail、refresh-token、logout 路径。
3. 验证未验证邮箱无法登录；暂停会员不能登录或刷新。
4. 验证 logout 后旧 JWT 不再通过 \`payload.auth\`。
5. 验证多设备 session 的单设备退出与全部退出行为。
6. 验证 \`NEXT_PUBLIC_SITE_URL\` 生产配置与代理目标限制。
7. 确认 API 响应字段与 OpenAPI 文档完全一致。
