# ADR-001｜原生客户端、统一后端与产品范围

状态：Accepted｜日期：2026-12-08

## 决策
1. iOS 使用 Swift + SwiftUI 原生开发；Android 使用 Kotlin + Jetpack Compose 原生开发。禁止以 Flutter、React Native、KMP Compose Multiplatform 或 WebView 替代主应用。
2. PC 沿用 Next.js 16、React 19、TypeScript 和仓库现有 Material Web/品牌 CSS。
3. 后端沿用 Payload CMS 3、PostgreSQL、S3 兼容存储和现有 Docker/GitHub Actions 工程。
4. 三端共享 /api/v1、用户、课程、进度、社区、工具、收藏和专业档案数据。
5. 课程支持视频、图文、外部课程链接；V1.0 全部免费，无支付/订单/退款/分账。
6. 邮箱注册和验证为首期认证方式；第三方登录只预留扩展，不显示未实现入口。
7. 用户端一级导航为首页、社区、工具、我的；首页资讯包含行业资讯与工程实践。
8. 品牌使用现有 FDEhub 黑金设计源和日夜主题。

## 原因
尊重用户明确技术决策，保持三端数据一致，复用现有仓库资产，避免重复 CMS/数据库和跨平台运行时。

## 后果
需要维护两套原生 App 工程；通过 OpenAPI 契约、共享业务规则和自动化测试保证一致。原有旧文档中“仅响应式 Web/首版不做原生 App”等表述已不再适用，按本 ADR 与 V1.0 文档执行。
