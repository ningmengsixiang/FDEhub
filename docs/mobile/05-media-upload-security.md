# FDEhub 原生端媒体上传安全契约（V1.0）

> 状态：设计基线 / 尚未开放会员上传。本文定义后端先行的安全边界；iOS、Android、HarmonyOS 不得绕过统一 API 直接上传到 Payload Media collection 或公开静态目录。

## 1. 当前仓库事实与上线阻断项

- `src/collections/Media.ts` 当前只允许内容工作人员创建媒体记录（`canAuthorContent`）；普通会员不是该权限集合成员。
- Media 记录默认 `scanStatus=pending`、`isPublic=false`，扫描状态和公开开关仅内容审核人员可写。
- 当前仓库尚无面向会员的安全媒体上传 API，也没有可供三端调用的隔离存储/扫描服务契约。
- 因此原生端媒体上传必须保持关闭；不得把文件转成 Base64 塞入投稿 JSON，不得让客户端自行设置 `isPublic`、`scanStatus`、`uploadedBy` 或文件 URL。

## 2. 推荐服务端流程

1. 已验证且 active 的 member 请求上传授权；服务端按账号、IP、日配额及并发数限流。
2. 服务端生成随机 uploadId 和短时上传凭证；凭证绑定 memberId、文件用途、最大字节数、允许 MIME、过期时间和一次性 nonce。
3. 客户端将文件传至私有 quarantine 存储；对象 key 由服务端生成，不能接受客户端路径。
4. 服务端校验扩展名、声明 MIME、文件 magic bytes、实际大小；图片解码重编码并剥离 EXIF/GPS；拒绝 SVG、HTML、脚本、可执行文件和压缩包。
5. 隔离区执行恶意软件扫描；扫描超时、失败、未知结果一律保持 pending，不可发布。
6. 扫描 clean 后才创建 Media 记录并由服务端设置 `uploadedBy`、`scanStatus=clean`；公开可见性仍需独立审核/发布动作。
7. 未引用的临时文件按 TTL 清理；撤销、拒绝、过期文件按保留策略删除并写审计日志。

## 3. API 契约（建议）

### POST /api/v1/me/media/upload-intents

请求 JSON：
- `purpose`: `community-image`（V1.0 唯一允许用途）
- `filename`: 仅展示用原始文件名，不作为存储 key
- `contentType`: 白名单 MIME
- `sizeBytes`: 客户端声明值，仅用于预检，不代替服务端实测

成功响应：
- `uploadId`
- `uploadUrl` 或服务端受控上传地址
- `uploadMethod`
- `requiredHeaders`
- `expiresAt`
- `maxBytes`

### POST /api/v1/me/media/{uploadId}/complete

服务端重新读取对象元数据并验证签名、大小、MIME、magic bytes、所有权和 nonce；返回：
- `mediaId`
- `status`: `pending_scan` | `clean` | `rejected`
- `message`

### GET /api/v1/me/media/{mediaId}

只返回上传者本人可访问的处理状态和安全元数据；不暴露 quarantine 对象地址。

## 4. V1.0 文件策略

| 类别 | 规则 |
|---|---|
| 图片 | JPEG、PNG、WebP；建议单文件 ≤ 8 MiB |
| PDF | V1.0 原生投稿暂不开放 |
| SVG / GIF / 视频 / 压缩包 | 拒绝 |
| 图片数量 | 每篇投稿最多 9 张 |
| 图片尺寸 | 解码后最大边长 8,000 px；像素总量上限由服务端配置 |
| 文件名 | 只作显示，服务端生成 UUID 对象 key |
| EXIF | 清除 GPS、设备标识等元数据 |
| 扫描状态 | pending/rejected 不可被公开内容读取 |
| 访问控制 | 先鉴权再取文件；不允许猜测 ID 或直接访问 quarantine |

具体上限应通过部署环境压测后配置，不应由客户端决定。

## 5. 安全验收门禁

- 未登录、非 active 会员：401。
- 上传意图过期、重复 complete、nonce 重放：拒绝。
- 超限、MIME 与 magic bytes 不一致、伪装扩展名：拒绝。
- SVG、脚本、可执行文件、压缩炸弹、畸形图片：拒绝或隔离。
- 上传者 A 不能读取、完成、删除上传者 B 的对象。
- pending/rejected 文件不能经公开 URL、媒体 API、社区详情接口访问。
- 扫描服务不可用时 fail closed，不得自动标记 clean。
- 公开状态只能由审核人员服务端变更。
- 每次授权、上传完成、扫描、拒绝、删除均记录审计事件。
- 删除投稿或取消上传时，按引用关系清理孤儿文件；禁止误删其他投稿引用的媒体。

## 6. 三端实现要求

三端仅实现：系统图片选择器、上传进度/取消、重试、处理中状态、失败原因、已上传图片预览和删除（仅本人未引用对象）。签名、鉴权、文件校验、存储路径、扫描、发布状态全部由服务端控制。

未完成第 2–5 节的后端能力与自动化安全测试前，iOS、Android、HarmonyOS 均不得显示可用的图片上传入口。

## 7. 后续实施顺序

1. 后端存储适配器与 quarantine bucket。
2. 上传意图、complete、状态查询 API 和会员所有权测试。
3. MIME/magic bytes、图像重编码、扫描集成与 fail-closed 测试。
4. 媒体安全读取代理与社区引用校验。
5. 三端图片选择器与上传状态 UI。
6. Staging 安全测试与真实设备验收。

## 8. 2026-12-13 仓库实现审计

已核对 `src/collections/Media.ts`、`src/access/media-access.ts`、`payload.config.ts`、`package.json` 与媒体访问测试：

- 当前 `Media.access.create` 使用 `canAuthorContent`，只允许内容工作人员创建媒体记录；`members` 集合的 active/suspended 会员均不具备该权限。新增 `tests/media-member-upload-disabled.test.ts` 固化匿名、active 会员、suspended 会员拒绝创建的回归门禁。
- 媒体读取权限会按 clean 状态、公开状态、课程发布状态和会员报名关系过滤；数据库/课程访问异常时按公开且 clean 的最小范围 fail closed。
- S3 插件仅在同时配置 `S3_BUCKET` 与 `S3_ENDPOINT` 时启用，当前配置使用同一 `media` prefix 和 `signedDownloads: true`。仓库没有独立 quarantine bucket/prefix、上传意图表、一次性 nonce、恶意文件扫描适配器或扫描回调 API。
- 未配置 S3 时，Payload 使用 `MEDIA_DIRECTORY`（默认 `media`）作为本地上传目录。当前仓库没有足够证据证明所有部署环境的本地文件路径、反向代理和 CDN 均无法绕过 Payload read access；上线前必须对真实部署拓扑做直接 URL / origin / CDN 绕过测试。
- `signedDownloads` 只说明存储插件启用了签名下载能力，不等于对象已进入隔离区，也不代表文件已完成恶意软件扫描、图片重编码或审核发布。

**审计结论：会员上传继续保持关闭。** 下一步先建设独立 quarantine 存储和扫描契约，再实现 upload-intent / complete / status API；不得直接把现有 `Media` collection 的 create 权限放开给会员。
