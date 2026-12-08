# 11｜AI Agent 开发规范与交付路线图

## Agent 开发前
必须阅读本目录 README、产品定义、PRD、页面架构、对应端规范、数据模型、API、品牌规范和现有代码/原型。与旧文档冲突以本目录为准；代码现状与规格不一致时先报告差异，不静默覆盖。

## 不可违反
- iOS 必须 Swift + SwiftUI 原生；Android 必须 Kotlin + Jetpack Compose 原生。
- PC 沿用 Next.js 16/React 19/TypeScript；后端沿用 Payload CMS 3/PostgreSQL/S3。
- 不得引入 Flutter、React Native、KMP Compose Multiplatform 作为客户端框架。
- 不得改变四大一级导航、品牌 Token、免费课程策略和邮箱注册决策。
- 不得新增支付/订单/退款/分账功能。
- 不得使用静态假数据冒充真实数据，不得伪造测试结果。
- 不得删除未理解的既有页面、原型、路由、集合或迁移。
- 不得让客户端直连数据库、Payload 管理接口或 S3 私钥。

## 单任务模板
每个任务必须包含 Task ID、Requirement ID、目标端、前置依赖、目标页面/API/数据模型、验收条件、测试命令、禁止事项和交付物。先锁定 API，再分别开发客户端。

## 标准循环
阅读规格 → 审计代码 → 实现计划 → 数据/API/迁移影响评估 → 小步开发 → 自动测试 → UI/无障碍验收 → 文档更新 → Code Review → 交付报告。报告列明变更文件、API/数据库变更、测试结果、截图/设备、已知问题和 PASS/BLOCKED/FAIL。

## 路线图
S0 现有工程/原型审计和 OpenAPI 定稿；S1 统一后端认证、Profile、内容、课程、社区、工具、媒体与中文 CMS；S2 PC Web 四板块；S3 SwiftUI iOS；S4 Kotlin Compose Android；S5 三端联调、推送、跨端同步、安全、性能、无障碍；S6 TestFlight/Play 内测和生产发布。后端 API 稳定后 iOS/Android 并行开发。

## 待锁定 ADR
最低 iOS 版本/Xcode；Android minSdk/targetSdk/AGP/Kotlin；认证 token 具体实现；视频存储/转码/播放服务；邮件、APNs、FCM 服务；Bundle ID/包名/商店账号；生产域名、部署、S3、备份 RPO/RTO。对应任务开始前必须锁定，不阻塞其他文档工作。
