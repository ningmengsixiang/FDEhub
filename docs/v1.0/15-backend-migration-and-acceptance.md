# 15｜后端迁移实施顺序、质量门禁与验收

## 1. 实施分期

### Phase A：基础适配（P0）
- 梳理 Members Auth 当前运行方式，完成原生端登录/验证/退出技术验证。
- 建立统一 API Response、错误码、requestId、分页与 Zod Schema。
- 将现有 Content、CommunityPosts、Members API 的响应映射为稳定 DTO。
- 建立 service 层，逐步从 Route Handler 中抽离业务规则。
- 统一 OpenAPI 与接口契约测试。

验收：三端均可完成邮箱验证、登录、获取当前用户、退出；无一端直接依赖 Payload Collection 字段。

### Phase B：课程学习闭环（P0）
- 新增 Courses、CourseSections、Lessons。
- 新增 Enrollments、LearningProgress。
- 增加视频资产模型和签名播放能力；图文与外链课时可先上线。
- 完成课程免费规则校验。

验收：课程列表→详情→免费加入→课时学习→进度保存→跨设备恢复；断网恢复后不能覆盖较新的服务端进度。

### Phase C：社区互动闭环（P0）
- 扩展 CommunityPosts 媒体字段。
- 新增 Comments、Reactions、Bookmarks、Follows、Reports。
- 建立审核工作台和通知事件。

验收：发布→审核→公开→评论→点赞/取消→收藏/取消→关注/取消→举报；所有操作可重复提交且数据不重复。

### Phase D：工具目录与内容聚合（P1）
- 明确 Tools 与 Resources 的边界，EngineeringScenarios 与 Solutions 的关系。
- 实现工具筛选、场景详情、方案详情和关联内容。
- 首页聚合行业资讯、工程实践资讯、课程精选、社区内容。

验收：四板块首页、社区、工具、我的均使用统一 API；运营后台可以完成内容录入、审核、发布、下线。

### Phase E：上线准备（P1）
- 生产 S3、视频转码/播放、病毒扫描、CDN。
- 数据库备份、恢复演练、迁移回滚。
- 限流、监控、告警、日志脱敏。
- 安全测试与隐私合规检查。

## 2. 数据迁移要求

- 所有 Collection 变更通过 Payload migration；禁止直接在生产数据库手工改表。
- 每个 migration 有唯一名称、up、down；提交 migration 生成文件和 index.ts。
- 执行前备份；在预生产恢复备份并演练。
- 大表变更使用 expand-migrate-contract：先加字段/索引，再双写或回填，最后切换读取，最后才删除旧字段。
- 迁移失败必须停止发布；不得在生产自动执行不可逆 down。
- 复合唯一索引建立前先检查重复数据并输出冲突清单。

## 3. 自动化测试矩阵

| 测试层 | 必测内容 |
|---|---|
| Unit | 状态机、免费规则、课时类型互斥、权限判断、进度合并 |
| Collection Access | 匿名/会员/作者/审核员/管理员读写权限 |
| API Integration | 参数校验、DTO 脱敏、错误码、分页、限流、幂等 |
| DB Integration | 唯一约束、并发点赞、并发加入课程、进度冲突 |
| Contract | OpenAPI Schema 与实际响应一致 |
| E2E | 注册验证、登录、课程学习、社区互动、工具浏览、个人资料 |
| Security | 越权访问、IDOR、Origin/CSRF、XSS、上传伪造、速率限制 |
| Recovery | 备份恢复、迁移失败恢复、会话撤销 |

## 4. 关键验收用例

1. 未验证邮箱会员不能发帖、评论、关注。
2. 会员 A 不能读取会员 B 的私有草稿或修改会员 B 的资料。
3. 普通会员不能把投稿状态从 in_review 改为 published。
4. 审核备注仅作者本人和审核人员可见。
5. 未发布、已归档或未来发布时间的内容不能通过公开 API 读取。
6. V1.0 任意课程都不能产生支付、订单或付费墙。
7. 外链课时拒绝非 HTTPS URL。
8. 视频资源在未扫描/转码成功前不能对外播放。
9. 同一用户对同一对象连续点赞 20 次，数据库仍只有一条 Reaction。
10. 两台设备同时更新学习进度，旧 revision 不得覆盖新 revision。
11. 用户登出后 refresh token 失效；已撤销设备不能继续访问。
12. 公开接口不返回 email、refresh token、审核内部备注和数据库异常详情。
13. 举报只能由已登录用户提交，重复举报按规则合并/拒绝。
14. 后台用户与社区会员权限域隔离。

## 5. 发布门禁

必须全部满足：
- TypeScript typecheck、ESLint、Vitest、Playwright 通过。
- Payload migration 在干净数据库与预生产备份数据库均成功。
- OpenAPI 校验通过，三端契约测试通过。
- P0 安全问题为 0；高危越权、IDOR、认证绕过为 0。
- 关键用户旅程 E2E 通过率 100%。
- 备份恢复演练通过。
- 监控、告警、日志脱敏、隐私政策和用户协议就绪。

## 6. 不得虚报

本文件是目标实施和验收标准，不代表上述功能已经编码、迁移或测试。每项完成状态必须附 commit、CI run、测试报告或可复现证据。
