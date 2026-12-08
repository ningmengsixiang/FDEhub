# FDEhub Phase B：课程与学习系统

**状态：实现中 / 待 CI 与数据库迁移验证**  
**基线分支：** `feat/fdehub-phase-a-foundation`  
**本分支：** `feat/fdehub-phase-b-learning`

## 目标

交付可供 iOS（SwiftUI）、Android（Kotlin + Jetpack Compose）和 PC Web 共用的课程领域模型与 API。Phase B 先稳定服务端数据、权限、迁移和契约，客户端页面另行实施。

## 本阶段范围

- 五个业务集合：Courses、CourseSections、Lessons、CourseEnrollments、LessonProgress。
- 视频、图文、外部课程链接三类课时。
- 免费加入课程、我的课程、课时进度跨设备保存与恢复。
- 中文 Payload 运营后台，提供课程/章节/课时的创建、排序、审核、发布和下线能力。
- 统一 JSON API，统一 requestId 与错误响应。
- 不建设支付、订单、优惠券、付费会员或收费课程能力。

## 文档

- [01 领域模型、权限与业务流程](./01-domain-model-and-workflows.md)
- [02 API 契约](./02-api-contract.md)
- [03 迁移、运营与验收](./03-migration-operations-acceptance.md)
- [OpenAPI 3.1 契约](./openapi.yaml)

## 实施边界与验收状态

代码已提交到本分支。数据库迁移文件已按当前 Payload/Postgres migration 结构编写，但只有 GitHub Actions 实际执行迁移并通过后，才能标记为验证通过。CI 通过也不等于生产数据迁移已在生产环境执行。
